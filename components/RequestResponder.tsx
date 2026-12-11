"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

const STATUSES = [
  { value: "OPEN", label: "New" },
  { value: "IN_REVIEW", label: "Being reviewed" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Not approved" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

// Ready-made openings for common answers (staff edit them before sending)
const TEMPLATES: Record<string, string[]> = {
  CANCELLATION: [
    "We have cancelled your booking. Under the supplier's conditions the cancellation charge is ... and the amount to be refunded is ... . We will pay it within 14 working days of receiving it from the supplier.",
    "Your fare / rate is non-refundable under the airline's / hotel's conditions, so we cannot refund it. We can offer ... instead.",
  ],
  REFUND: [
    "Your refund of ... has been approved. It will be paid to your original payment method within 14 working days.",
    "We have claimed the refund from the airline / supplier. Airline refunds can take several weeks; we will tell you as soon as it is paid.",
  ],
  SUPPORT: ["Thank you for your question. "],
  COMPLAINT: [
    "Thank you for telling us. We are sorry about your experience. We are looking into it with the supplier and will send you a full answer within 14 working days.",
  ],
};

export default function RequestResponder({
  id,
  status,
  response,
  type,
  canEdit,
}: {
  id: string;
  status: string;
  response: string;
  type: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [newStatus, setNewStatus] = useState(status == "OPEN" ? "IN_REVIEW" : status);
  const [text, setText] = useState(response);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const result = await apiRequest("PATCH", `/api/customer-requests/${id}`, {
      status: newStatus,
      staffResponse: text.trim() || undefined,
      notifyCustomer: notify,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Could not save.");
      return;
    }
    toast.success(notify ? "Saved - the customer has been told." : "Saved.");
    router.refresh();
  }

  if (!canEdit) {
    return (
      <section className="card p-6 text-sm text-slate-600">
        <h2 className="heading-display text-lg">Our reply</h2>
        <p className="mt-2 whitespace-pre-line">{response || "Not answered yet."}</p>
        <p className="mt-3 text-xs">You need the “orders:edit” privilege to answer requests.</p>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6">
      <h2 className="heading-display text-lg">Answer the customer</h2>
      <label className="block text-sm">
        <span className="label">Status</span>
        <select className="input" value={newStatus} onChange={(event) => setNewStatus(event.target.value)}>
          {STATUSES.map((each) => (
            <option key={each.value} value={each.value}>{each.label}</option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        {(TEMPLATES[type] ?? []).map((template, index) => (
          <button key={index} type="button" className="btn-outline btn-sm" onClick={() => setText(template)}>
            Use template {index + 1}
          </button>
        ))}
      </div>
      <label className="block text-sm">
        <span className="label">Reply (the customer sees it in My account and by email / SMS)</span>
        <textarea className="input" rows={7} maxLength={5000} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p className="text-xs text-slate-500">
        Never promise a refund the airline&apos;s or supplier&apos;s conditions do not allow. Check the fare / rate conditions first.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={notify} onChange={(event) => setNotify(event.target.checked)} />
        Tell the customer (email / SMS)
      </label>
      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <button type="submit" disabled={busy} className="btn-gold">{busy ? "Saving..." : "Save"}</button>
    </form>
  );
}
