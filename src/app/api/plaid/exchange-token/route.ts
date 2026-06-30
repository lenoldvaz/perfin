import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { AccountSource, AccountType } from "@prisma/client";

const PLAID_TYPE_MAP: Record<string, AccountType> = {
  depository: AccountType.CHEQUING,
  credit: AccountType.CREDIT_CARD,
  investment: AccountType.INVESTMENT,
  loan: AccountType.CHEQUING,
  other: AccountType.CHEQUING,
};

const PLAID_SUBTYPE_MAP: Record<string, AccountType> = {
  checking: AccountType.CHEQUING,
  savings: AccountType.SAVINGS,
  "credit card": AccountType.CREDIT_CARD,
  investment: AccountType.INVESTMENT,
  "401k": AccountType.INVESTMENT,
  ira: AccountType.INVESTMENT,
  brokerage: AccountType.INVESTMENT,
};

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { public_token, institution_name, institution_id } = await request.json();

  // Exchange public token for access token
  const exchangeRes = await plaidClient.itemPublicTokenExchange({ public_token });
  const accessToken = exchangeRes.data.access_token;
  const itemId = exchangeRes.data.item_id;

  // Fetch accounts from Plaid
  const accountsRes = await plaidClient.accountsGet({ access_token: accessToken });
  const plaidAccounts = accountsRes.data.accounts;

  const created = [];

  for (const pa of plaidAccounts) {
    const type = PLAID_SUBTYPE_MAP[pa.subtype ?? ""] ??
      PLAID_TYPE_MAP[pa.type] ??
      AccountType.CHEQUING;

    const currency = pa.balances.iso_currency_code ?? "CAD";

    // Check if already exists (re-link scenario)
    const existing = await prisma.account.findFirst({
      where: { externalId: pa.account_id, userId: user.id },
    });

    if (existing) {
      await prisma.account.update({
        where: { id: existing.id },
        data: { accessToken, isActive: true },
      });
      created.push(existing);
      continue;
    }

    const account = await prisma.account.create({
      data: {
        userId: user.id,
        name: pa.name,
        institution: institution_name ?? "Unknown",
        type,
        source: AccountSource.PLAID,
        currency,
        externalId: pa.account_id,
        accessToken,
        isActive: true,
      },
    });
    created.push(account);
  }

  return NextResponse.json({ accounts: created, item_id: itemId });
}
