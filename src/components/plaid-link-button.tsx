"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink, PlaidLinkOnSuccessMetadata } from "react-plaid-link";
import { Button } from "@/components/ui/button";
import { Landmark, Loader2 } from "lucide-react";

interface Props {
  onSuccess: (accounts: unknown[]) => void;
}

export function PlaidLinkButton({ onSuccess }: Props) {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetch("/api/plaid/link-token", { method: "POST" })
      .then((r) => r.json())
      .then((d) => setLinkToken(d.link_token))
      .catch(console.error);
  }, []);

  const handleSuccess = useCallback(
    async (public_token: string, metadata: PlaidLinkOnSuccessMetadata) => {
      setSyncing(true);
      try {
        // Exchange token and create accounts
        const exchangeRes = await fetch("/api/plaid/exchange-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            public_token,
            institution_name: metadata.institution?.name ?? null,
            institution_id: metadata.institution?.institution_id ?? null,
          }),
        });
        const { accounts } = await exchangeRes.json();

        // Immediately sync transactions
        await fetch("/api/plaid/sync", { method: "POST" });

        onSuccess(accounts);
      } finally {
        setSyncing(false);
      }
    },
    [onSuccess]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken ?? "",
    onSuccess: handleSuccess,
  });

  if (syncing) {
    return (
      <Button disabled className="w-full gap-2">
        <Loader2 size={16} className="animate-spin" />
        Syncing transactions…
      </Button>
    );
  }

  return (
    <Button
      className="w-full gap-2 bg-[#00c8a0] hover:bg-[#00b090] text-black font-semibold"
      onClick={() => open()}
      disabled={!ready || !linkToken}
    >
      <Landmark size={16} />
      {!linkToken ? "Loading…" : "Connect a bank account"}
    </Button>
  );
}
