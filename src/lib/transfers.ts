const TRANSFER_PRIMARY_CATEGORIES = new Set(["LOAN_PAYMENTS", "TRANSFER_OUT", "TRANSFER_IN"]);

/**
 * Money moving between the user's own accounts (credit card payments, loan
 * payments, investment transfers) shouldn't count toward income/expense
 * totals — the underlying spend is already itemized elsewhere (e.g. on the
 * credit card account). Defaults from the transaction's Plaid category,
 * overridable per transaction.
 */
export function resolveIsTransfer(
  isTransferOverride: boolean | null | undefined,
  categoryPlaidPrimary: string | null | undefined
): boolean {
  if (isTransferOverride != null) return isTransferOverride;
  return categoryPlaidPrimary != null && TRANSFER_PRIMARY_CATEGORIES.has(categoryPlaidPrimary);
}
