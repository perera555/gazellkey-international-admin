"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import PhotoInput from "@/components/PhotoInput";
import { apiRequest } from "@/lib/api-client";
import { Review } from "@/lib/types";

export const REVIEW_SOURCES = ["Facebook", "Google", "WhatsApp", "Instagram", "TripAdvisor", "Email / letter", "Previous website (gazellekey.com)"];

// Staff add a review a customer gave elsewhere (Facebook, Google, WhatsApp ...),
// or correct one they added. A customer's own review cannot be changed.
export default function ReviewAddForm({ review, canUpload }: { review?: Review; canUpload: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(review?.authorName ?? "");
  const [body, setBody] = useState(review?.body ?? "");
  const [rating, setRating] = useState(review?.rating ?? 5);
  const [source, setSource] = useState(review?.source ?? "Facebook");
  const [photo, setPhoto] = useState(review?.authorPhoto ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editing = review != null;

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = { authorName: name.trim(), body: body.trim(), rating: rating, source: source.trim(), authorPhoto: photo.trim() || (editing ? null : undefined) };
    const result = editing ? await apiRequest("PUT", `/api/reviews/${review.id}`, data) : await apiRequest("POST", "/api/reviews", data);
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Could not save the review.");
      return;
    }
    dialog.current?.close();
    if (!editing) {
      setName("");
      setBody("");
      setRating(5);
      setPhoto("");
    }
    toast.success(editing ? "Review updated." : "Review added - it shows on the website now.");
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={editing ? "btn-outline btn-sm" : "btn-gold"}>
        {editing ? "Correct" : "+ Add a review"}
      </button>
      <dialog ref={dialog} className="modal" aria-labelledby={`review-form-${review?.id ?? "new"}`}>
        <form onSubmit={save} className="card max-h-[90vh] space-y-4 overflow-y-auto p-6">
          <h2 id={`review-form-${review?.id ?? "new"}`} className="heading-display text-xl">
            {editing ? "Correct this review" : "Add a review from a customer"}
          </h2>
          {!editing ? (
            <p className="text-sm text-slate-600">
              For praise a customer gave on Facebook, Google, WhatsApp or in a letter. Type their words exactly as they wrote them.
              It shows on the website at once in &quot;What our customers say&quot;, with where it came from.
            </p>
          ) : null}
          <div>
            <label htmlFor={`review-name-${review?.id ?? "new"}`} className="label">Customer name *</label>
            <input id={`review-name-${review?.id ?? "new"}`} required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="input" placeholder="Nimal Perera" />
          </div>
          <div>
            <label htmlFor={`review-body-${review?.id ?? "new"}`} className="label">What they said *</label>
            <textarea id={`review-body-${review?.id ?? "new"}`} required minLength={2} maxLength={3000} rows={5} value={body} onChange={(event) => setBody(event.target.value)} className="input" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="label">Stars *</span>
              <div className="flex gap-1" role="radiogroup" aria-label="Stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button key={value} type="button" role="radio" aria-checked={rating == value} onClick={() => setRating(value)} className={`text-3xl ${value <= rating ? "text-gold-500" : "text-slate-300"}`} aria-label={`${value} star${value == 1 ? "" : "s"}`}>
                    ★
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-500">Use the stars they gave (Google, Facebook). If they gave none, choose what their words say.</p>
            </div>
            <div>
              <label htmlFor={`review-source-${review?.id ?? "new"}`} className="label">Where they said it *</label>
              <input id={`review-source-${review?.id ?? "new"}`} required minLength={2} maxLength={120} list="review-sources" value={source} onChange={(event) => setSource(event.target.value)} className="input" />
              <datalist id="review-sources">
                {REVIEW_SOURCES.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
          </div>
          {canUpload ? (
            <PhotoInput id={`review-photo-${review?.id ?? "new"}`} label="Customer photo (optional)" value={photo} onChange={setPhoto} uploadTo="/api/team/photos" help="Only with the customer's permission. Without a photo the website shows their initials." />
          ) : (
            <div>
              <label htmlFor={`review-photo-${review?.id ?? "new"}`} className="label">Customer photo link (optional)</label>
              <input id={`review-photo-${review?.id ?? "new"}`} maxLength={1000} value={photo} onChange={(event) => setPhoto(event.target.value)} className="input" placeholder="https://..." />
            </div>
          )}
          {error ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="btn-outline">Cancel</button>
            <button type="submit" disabled={busy} className="btn-navy">{busy ? "Saving..." : editing ? "Update" : "Add review"}</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
