"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

// Approve / reject a bank transfer (POST /api/bank-transfers/{id}/review)
export default function TransferReview({
  id,
  slipDocumentId,
  total,
  bankReference,
}: {
  id: string;
  slipDocumentId: string | null;
  total: string;
  bankReference: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [checked, setChecked] = useState(false);
  const [reference, setReference] = useState(bankReference);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function open(next: "APPROVE" | "REJECT") {
    setMode(next);
    setChecked(false);
    setError("");
    dialog.current?.showModal();
  }

  async function confirm() {
    setBusy(true);
    setError("");
    const result = await apiRequest(
      "POST",
      `/api/bank-transfers/${id}/review`,
      mode == "APPROVE"
        ? { decision: mode, slipDocumentId: slipDocumentId, bankChecked: checked, bankReference: reference.trim() || undefined }
        : { decision: mode, slipDocumentId: slipDocumentId, reason: reason.trim() },
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Something went wrong.");
      return;
    }
    dialog.current?.close();
    toast.success(result.data.message ?? "Saved.");
    router.refresh();
  }

  return (
    <>
      {!slipDocumentId && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          No slip yet. Approve only if you can already see this payment in the bank account.
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => open("APPROVE")} className="btn-gold">✓ Approve payment</button>
        <button type="button" onClick={() => open("REJECT")} className="btn-danger">✕ Reject payment</button>
      </div>
      <dialog ref={dialog} className="modal" aria-labelledby="review-title">
        <div className="card p-6">
          <h2 id="review-title" className="heading-display text-xl">{mode == "APPROVE" ? `Approve ${total}?` : "Reject this payment?"}</h2>
          <p className="mt-2 text-sm text-slate-600">
            {mode == "APPROVE"
              ? "The order is released to the customer at once, with a receipt and an email. This cannot be undone here."
              : "The order stays locked. The customer sees your reason and can send a new slip."}
          </p>
          {mode == "APPROVE" ? (
            <>
              <label className="mt-4 flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm">
                <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-gold-500" />
                <span>I checked our bank account and <b>{total}</b> has arrived.</span>
              </label>
              <label className="mt-4 block">
                <span className="label">Bank transaction number (optional)</span>
                <input className="input" maxLength={200} value={reference} onChange={(event) => setReference(event.target.value)} />
              </label>
            </>
          ) : (
            <label className="mt-4 block">
              <span className="label">Reason (the customer sees this)</span>
              <textarea className="input" rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. The amount on the slip does not match the order." />
            </label>
          )}
          {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="btn-outline">Back</button>
            <button
              type="button"
              onClick={confirm}
              disabled={busy || (mode == "APPROVE" ? !checked : reason.trim().length < 3)}
              className={mode == "APPROVE" ? "btn-gold" : "btn-danger-solid"}
            >
              {busy ? "Working..." : mode == "APPROVE" ? "Approve payment" : "Reject payment"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
