import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { AccountSource } from "@prisma/client";

async function getOrFetchFxRates(): Promise<Record<string, number>> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const cached = await prisma.fxRate.findFirst({
    where: { base: "CAD", date: { gte: today } },
  });
  if (cached) return cached.rates as Record<string, number>;

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/CAD");
    const data = await res.json();
    if (data.result === "success") {
      await prisma.fxRate.upsert({
        where: { base_date: { base: "CAD", date: today } },
        update: { rates: data.rates },
        create: { base: "CAD", date: today, rates: data.rates },
      });
      return data.rates as Record<string, number>;
    }
  } catch {}
  return {};
}

function toCad(amount: number, currency: string, rates: Record<string, number>): number | null {
  if (currency === "CAD") return amount;
  const rate = rates[currency];
  if (!rate) return null;
  return amount / rate;
}

export async function POST(request: NextRequest) {
  // Support both: authenticated user request OR Vercel cron (with secret)
  const authHeader = request.headers.get("authorization");
  const isCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;

  let userId: string | null = null;
  if (!isCron) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    userId = user.id;
  }

  const body = await request.json().catch(() => ({}));
  const accountId = body.accountId as string | undefined;

  // Fetch accounts to sync
  const accounts = await prisma.account.findMany({
    where: {
      source: AccountSource.PLAID,
      isActive: true,
      accessToken: { not: null },
      ...(userId ? { userId } : {}),
      ...(accountId ? { id: accountId } : {}),
    },
  });

  if (!accounts.length) {
    return NextResponse.json({ message: "No Plaid accounts to sync", synced: 0 });
  }

  const fxRates = await getOrFetchFxRates();

  // Group accounts by access token (one Item = one access token = multiple accounts)
  const byToken = new Map<string, typeof accounts>();
  for (const acc of accounts) {
    if (!acc.accessToken) continue;
    const list = byToken.get(acc.accessToken) ?? [];
    list.push(acc);
    byToken.set(acc.accessToken, list);
  }

  let totalInserted = 0;
  let totalUpdated = 0;
  const errors: string[] = [];

  for (const [accessToken, tokenAccounts] of byToken) {
    try {
      // Use transactionsSync for incremental updates
      let cursor: string | undefined;
      let hasMore = true;
      const added: Awaited<ReturnType<typeof plaidClient.transactionsSync>>["data"]["added"] = [];
      const modified: typeof added = [];
      const removed: Awaited<ReturnType<typeof plaidClient.transactionsSync>>["data"]["removed"] = [];

      while (hasMore) {
        const res = await plaidClient.transactionsSync({
          access_token: accessToken,
          cursor,
          options: { days_requested: 730 }, // 2 years
        });
        added.push(...res.data.added);
        modified.push(...res.data.modified);
        removed.push(...res.data.removed);
        hasMore = res.data.has_more;
        cursor = res.data.next_cursor;
      }

      // Build a map of external_id → our account id
      const accountMap = new Map(tokenAccounts.map((a) => [a.externalId, a.id]));

      // Process added transactions
      for (const tx of added) {
        const ourAccountId = accountMap.get(tx.account_id);
        if (!ourAccountId) continue;

        const currency = tx.iso_currency_code ?? tx.unofficial_currency_code ?? "CAD";
        const amount = Math.abs(tx.amount); // Plaid: positive = money leaving account
        const cadEquivalent = toCad(amount, currency, fxRates);

        const existing = await prisma.transaction.findFirst({
          where: { accountId: ourAccountId, externalId: tx.transaction_id },
        });
        if (existing) continue;

        await prisma.transaction.create({
          data: {
            accountId: ourAccountId,
            externalId: tx.transaction_id,
            date: new Date(tx.date),
            amount,
            currency,
            cadEquivalent,
            description: tx.name,
            merchantName: tx.merchant_name ?? null,
            merchantLogoUrl: tx.logo_url ?? null,
            rawCategory: tx.personal_finance_category?.primary ?? null,
            status: tx.pending ? "PENDING" : "POSTED",
            isPending: tx.pending,
          },
        });
        totalInserted++;
      }

      // Process modified transactions
      for (const tx of modified) {
        const ourAccountId = accountMap.get(tx.account_id);
        if (!ourAccountId) continue;

        const currency = tx.iso_currency_code ?? tx.unofficial_currency_code ?? "CAD";
        const amount = Math.abs(tx.amount);
        const cadEquivalent = toCad(amount, currency, fxRates);

        await prisma.transaction.updateMany({
          where: { accountId: ourAccountId, externalId: tx.transaction_id },
          data: {
            amount,
            currency,
            cadEquivalent,
            description: tx.name,
            merchantName: tx.merchant_name ?? null,
            merchantLogoUrl: tx.logo_url ?? null,
            status: tx.pending ? "PENDING" : "POSTED",
            isPending: tx.pending,
          },
        });
        totalUpdated++;
      }

      // Remove deleted transactions
      for (const tx of removed) {
        await prisma.transaction.deleteMany({
          where: { externalId: tx.transaction_id },
        });
      }

      // Update rewards/points from account balances
      const balancesRes = await plaidClient.accountsGet({ access_token: accessToken });
      for (const pa of balancesRes.data.accounts) {
        const ourAccountId = accountMap.get(pa.account_id);
        if (!ourAccountId) continue;

        // Unofficial currency code = points for some cards
        if (pa.balances.unofficial_currency_code) {
          const points = pa.balances.available ?? pa.balances.current ?? 0;
          const program = pa.balances.unofficial_currency_code;
          await prisma.account.update({
            where: { id: ourAccountId },
            data: {
              rewardsBalance: Math.round(points),
              rewardsProgram: program,
              rewardsUpdatedAt: new Date(),
            },
          });
          await prisma.rewardsHistory.create({
            data: {
              accountId: ourAccountId,
              date: new Date(),
              pointsBalance: Math.round(points),
            },
          });
        }
      }

      // Log successful sync for each account
      for (const acc of tokenAccounts) {
        await prisma.syncLog.create({
          data: { accountId: acc.id, status: "success" },
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(msg);
      for (const acc of tokenAccounts) {
        await prisma.syncLog.create({
          data: { accountId: acc.id, status: "error", error: msg },
        });
      }
    }
  }

  return NextResponse.json({
    inserted: totalInserted,
    updated: totalUpdated,
    errors,
    accounts: accounts.length,
  });
}
