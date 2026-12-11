// Customer requests (Sales > Cancellations, refunds & complaints)
export type CustomerRequestRow = {
  id: string;
  reference: string;
  type: "CANCELLATION" | "REFUND" | "SUPPORT" | "COMPLAINT";
  status: string;
  subject: string;
  message: string;
  amount: string | null;
  staffResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  customer: { id: string; firstName: string; lastName: string | null; email: string; phone: string | null };
  order: { id: string; reference: string; status: string; currency: string; total: string; amountPaid: string } | null;
  handledBy: { firstName: string; lastName: string } | null;
};

export const REQUEST_TYPES: Record<string, string> = {
  CANCELLATION: "Cancellation",
  REFUND: "Refund",
  SUPPORT: "Support",
  COMPLAINT: "Complaint",
};
