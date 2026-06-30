import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { plaidClient } from "@/lib/plaid";

// Plaid sends webhooks when new transactions are available
// We just trigger a sync for the affected Item
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { webhook_type, webhook_code, item_id } = body;

  if (webhook_type === "TRANSACTIONS" && (
    webhook_code === "SYNC_UPDATES_AVAILABLE" ||
    webhook_code === "INITIAL_UPDATE" ||
    webhook_code === "HISTORICAL_UPDATE"
  )) {
    // Find accounts linked to this item_id
    const itemInfo = await plaidClient.itemGet({ access_token: "" }).catch(() => null);
    // We identify the item by finding an account whose access token belongs to this item
    // Since we store access_token per account, we need to find it
    const accounts = await prisma.account.findMany({
      where: { source: "PLAID", isActive: true, accessToken: { not: null } },
      select: { id: true, accessToken: true },
    });

    // Find the access token for this item_id
    for (const acc of accounts) {
      try {
        const res = await plaidClient.itemGet({ access_token: acc.accessToken! });
        if (res.data.item.item_id === item_id) {
          // Trigger sync via internal fetch
          await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/plaid/sync`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accountId: acc.id }),
          });
          break;
        }
      } catch {}
    }
  }

  return NextResponse.json({ received: true });
}
