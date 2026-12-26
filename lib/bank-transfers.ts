// What a bank transfer waits for (PENDING means two things)
export function transferStatusLabel(payment: { status: string; slipDocumentId: string | null }) {
  if (payment.status == "PENDING") {
    return payment.slipDocumentId ? "Awaiting approval" : "No slip yet";
  }
  return payment.status == "PAID" ? "Approved / Paid" : undefined;
}

export const HISTORY_LABELS: Record<string, string> = {
  "payment.requested": "Payment requested",
  "payment.slip_submitted": "Slip sent by the customer",
  "payment.confirmed": "Approved",
  "payment.rejected": "Rejected",
  "payment.refunded": "Refunded",
};
