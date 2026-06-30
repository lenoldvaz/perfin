import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { plaidClient } from "@/lib/plaid";
import { CountryCode, Products } from "plaid";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
    const webhookUrl = appUrl.startsWith("https://")
      ? `${appUrl}/api/plaid/webhook`
      : undefined;

    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: user.id },
      client_name: "Finance Dashboard",
      products: [Products.Transactions],
      country_codes: [CountryCode.Ca, CountryCode.Us],
      language: "en",
      ...(webhookUrl ? { webhook: webhookUrl } : {}),
    });

    return NextResponse.json({ link_token: response.data.link_token });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[plaid/link-token]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
