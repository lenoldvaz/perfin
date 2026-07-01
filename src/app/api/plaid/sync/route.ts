import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { AccountSource } from "@prisma/client";

async function getOrFetchFxRates(): Promise<Record<string, number>> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cached = await prisma.fxRate.findFirst({ where: { base: "CAD", date: { gte: today } } });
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
  return rate ? amount / rate : null;
}

function toDateStr(date: Date): string {
  return date.toISOString().split("T")[0];
}

// Cache category lookups for the lifetime of a sync request.
const categoryCache = new Map<string, string | null>();

async function findCategoryId(primary: string | null, detailed: string | null): Promise<string | null> {
  if (!primary) return null;
  const cacheKey = `${primary}::${detailed ?? ""}`;
  if (categoryCache.has(cacheKey)) return categoryCache.get(cacheKey)!;

  let category = detailed
    ? await prisma.category.findFirst({ where: { plaidDetailed: detailed } })
    : null;
  if (!category) {
    // Fall back to the primary-level (parent) category if no detailed match exists.
    category = await prisma.category.findFirst({ where: { plaidPrimary: primary, plaidDetailed: null } });
  }
  const id = category?.id ?? null;
  categoryCache.set(cacheKey, id);
  return id;
}

async function upsertTransactionSplit(transactionId: string, amount: number, categoryId: string | null) {
  if (!categoryId) return;
  const existingSplit = await prisma.transactionSplit.findFirst({ where: { transactionId } });
  if (existingSplit) {
    if (existingSplit.categoryId !== categoryId) {
      await prisma.transactionSplit.update({ where: { id: existingSplit.id }, data: { categoryId, amount } });
    }
    return;
  }
  await prisma.transactionSplit.create({ data: { transactionId, categoryId, amount } });
}

async function upsertTransaction(
  data: {
    accountId: string;
    externalId: string;
    date: Date;
    amount: number;
    currency: string;
    cadEquivalent: number | null;
    description: string;
    merchantName: string | null;
    merchantLogoUrl: string | null;
    rawCategory: string | null;
    plaidDetailedCategory: string | null;
    isPending: boolean;
  }
) {
  const categoryId = await findCategoryId(data.rawCategory, data.plaidDetailedCategory);

  const existing = await prisma.transaction.findFirst({
    where: { externalId: data.externalId },
  });
  if (existing) {
    await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        amount: data.amount,
        cadEquivalent: data.cadEquivalent,
        merchantName: data.merchantName,
        merchantLogoUrl: data.merchantLogoUrl,
        status: data.isPending ? "PENDING" : "POSTED",
        isPending: data.isPending,
      },
    });
    await upsertTransactionSplit(existing.id, data.amount, categoryId);
    return "updated";
  }
  const created = await prisma.transaction.create({
    data: {
      accountId: data.accountId,
      externalId: data.externalId,
      date: data.date,
      amount: data.amount,
      currency: data.currency,
      cadEquivalent: data.cadEquivalent,
      description: data.description,
      merchantName: data.merchantName,
      merchantLogoUrl: data.merchantLogoUrl,
      rawCategory: data.rawCategory,
      status: data.isPending ? "PENDING" : "POSTED",
      isPending: data.isPending,
    },
  });
  await upsertTransactionSplit(created.id, data.amount, categoryId);
  return "inserted";
}

export async function POST(request: NextRequest) {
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

  // Group by access token (one Plaid Item = one token = multiple accounts)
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
      const accountMap = new Map(tokenAccounts.map((a) => [a.externalId, a.id]));
      // Use the cursor stored on any account in this group (they share a token)
      const storedCursor = tokenAccounts[0].plaidCursor ?? undefined;

      if (!storedCursor) {
        // ── INITIAL SYNC: use transactionsGet to pull 6 months ──
        const startDate = toDateStr(new Date(Date.now() - 180 * 24 * 60 * 60 * 1000));
        const endDate = toDateStr(new Date());
        let offset = 0;
        const count = 500;
        let totalTx = Infinity;

        while (offset < totalTx) {
          const res = await plaidClient.transactionsGet({
            access_token: accessToken,
            start_date: startDate,
            end_date: endDate,
            options: { count, offset },
          });

          totalTx = res.data.total_transactions;

          for (const tx of res.data.transactions) {
            const ourAccountId = accountMap.get(tx.account_id);
            if (!ourAccountId) continue;
            const currency = tx.iso_currency_code ?? tx.unofficial_currency_code ?? "CAD";
            // Plaid: positive = debit/expense, negative = credit/income. Preserve sign.
            const amount = tx.amount;
            const result = await upsertTransaction({
              accountId: ourAccountId,
              externalId: tx.transaction_id,
              date: new Date(tx.date),
              amount,
              currency,
              cadEquivalent: toCad(amount, currency, fxRates),
              description: tx.name,
              merchantName: tx.merchant_name ?? null,
              merchantLogoUrl: tx.logo_url ?? null,
              rawCategory: tx.personal_finance_category?.primary ?? null,
              plaidDetailedCategory: tx.personal_finance_category?.detailed ?? null,
              isPending: tx.pending ?? false,
            });
            if (result === "inserted") totalInserted++;
            else totalUpdated++;
          }

          offset += res.data.transactions.length;
          if (res.data.transactions.length < count) break;
        }

        // Now prime the cursor so future syncs are incremental
        let cursor: string | undefined;
        let hasMore = true;
        while (hasMore) {
          const res = await plaidClient.transactionsSync({
            access_token: accessToken,
            cursor,
          });
          hasMore = res.data.has_more;
          cursor = res.data.next_cursor;
        }

        // Store cursor on all accounts sharing this token
        if (cursor) {
          await prisma.account.updateMany({
            where: { accessToken, source: AccountSource.PLAID },
            data: { plaidCursor: cursor },
          });
        }
      } else {
        // ── INCREMENTAL SYNC: use transactionsSync with stored cursor ──
        let cursor: string = storedCursor;
        let hasMore = true;

        while (hasMore) {
          const res = await plaidClient.transactionsSync({
            access_token: accessToken,
            cursor,
          });

          for (const tx of res.data.added) {
            const ourAccountId = accountMap.get(tx.account_id);
            if (!ourAccountId) continue;
            const currency = tx.iso_currency_code ?? tx.unofficial_currency_code ?? "CAD";
            // Plaid: positive = debit/expense, negative = credit/income. Preserve sign.
            const amount = tx.amount;
            const result = await upsertTransaction({
              accountId: ourAccountId,
              externalId: tx.transaction_id,
              date: new Date(tx.date),
              amount,
              currency,
              cadEquivalent: toCad(amount, currency, fxRates),
              description: tx.name,
              merchantName: tx.merchant_name ?? null,
              merchantLogoUrl: tx.logo_url ?? null,
              rawCategory: tx.personal_finance_category?.primary ?? null,
              plaidDetailedCategory: tx.personal_finance_category?.detailed ?? null,
              isPending: tx.pending ?? false,
            });
            if (result === "inserted") totalInserted++;
            else totalUpdated++;
          }

          for (const tx of res.data.modified) {
            const ourAccountId = accountMap.get(tx.account_id);
            if (!ourAccountId) continue;
            const currency = tx.iso_currency_code ?? tx.unofficial_currency_code ?? "CAD";
            const amount = tx.amount; // positive = expense, negative = income
            await upsertTransaction({
              accountId: ourAccountId,
              externalId: tx.transaction_id,
              date: new Date(tx.date),
              amount,
              currency,
              cadEquivalent: toCad(amount, currency, fxRates),
              description: tx.name,
              merchantName: tx.merchant_name ?? null,
              merchantLogoUrl: tx.logo_url ?? null,
              rawCategory: tx.personal_finance_category?.primary ?? null,
              plaidDetailedCategory: tx.personal_finance_category?.detailed ?? null,
              isPending: tx.pending ?? false,
            });
            totalUpdated++;
          }

          for (const tx of res.data.removed) {
            await prisma.transaction.deleteMany({ where: { externalId: tx.transaction_id } });
          }

          hasMore = res.data.has_more;
          cursor = res.data.next_cursor;
        }

        // Persist updated cursor
        await prisma.account.updateMany({
          where: { accessToken, source: AccountSource.PLAID },
          data: { plaidCursor: cursor },
        });
      }

      // Update rewards points
      const balancesRes = await plaidClient.accountsGet({ access_token: accessToken });
      for (const pa of balancesRes.data.accounts) {
        const ourAccountId = accountMap.get(pa.account_id);
        if (!ourAccountId || !pa.balances.unofficial_currency_code) continue;
        const points = Math.round(pa.balances.available ?? pa.balances.current ?? 0);
        await prisma.account.update({
          where: { id: ourAccountId },
          data: {
            rewardsBalance: points,
            rewardsProgram: pa.balances.unofficial_currency_code,
            rewardsUpdatedAt: new Date(),
          },
        });
        await prisma.rewardsHistory.create({
          data: { accountId: ourAccountId, date: new Date(), pointsBalance: points },
        });
      }

      for (const acc of tokenAccounts) {
        await prisma.syncLog.create({ data: { accountId: acc.id, status: "success" } });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[plaid/sync]", msg);
      errors.push(msg);
      for (const acc of tokenAccounts) {
        await prisma.syncLog.create({ data: { accountId: acc.id, status: "error", error: msg } });
      }
    }
  }

  return NextResponse.json({ inserted: totalInserted, updated: totalUpdated, errors, accounts: accounts.length });
}
