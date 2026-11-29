"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ConfirmAction from "@/components/ConfirmAction";
import StatusBadge from "@/components/StatusBadge";
import { apiRequest } from "@/lib/api-client";
import { GALLERY_COUNTRIES, placesFor, tripYears } from "@/lib/gallery-places";
import { GalleryPhoto } from "@/lib/types";

const STATUSES = ["PUBLISHED", "DRAFT", "ARCHIVED"] as const;

function ErrorText({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
      {text}
    </p>
  ) : null;
}

// One photo card: inline edit, publish / hide, delete
export function GalleryCard({ photo }: { photo: GalleryPhoto }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(changes: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const result = await apiRequest("PUT", `/api/gallery/${photo.id}`, changes);
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Could not save.");
      return false;
    }
    toast.success("Photo updated.");
    router.refresh();
    return true;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value == "" ? null : value;
    };
    // trip date: a full date wins; otherwise a year (1 January, shown as the year)
    const tripDate = text("tripDate");
    const tripYear = text("tripYear");
    const ok = await save({
      title: text("title"),
      caption: text("caption"),
      place: text("place"),
      country: text("country"),
      takenAt: tripDate ?? (tripYear ? `${tripYear}-01-01` : null),
      takenYearOnly: !tripDate && Boolean(tripYear),
      sortOrder: Number(form.get("sortOrder") ?? 0),
      status: form.get("status"),
    });
    if (ok) setEditing(false);
  }

  const taken = photo.takenAt
    ? photo.takenYearOnly
      ? photo.takenAt.slice(0, 4)
      : new Date(photo.takenAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";
  const place = [photo.place, photo.country, taken].filter(Boolean).join(", ");

  return (
    <li className="card rise overflow-hidden">
      <div className="relative aspect-[4/3] bg-navy-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={photo.title} className={`h-full w-full object-cover ${photo.status == "PUBLISHED" ? "" : "opacity-50 grayscale"}`} />
        <span className="absolute top-3 left-3">
          <StatusBadge value={photo.status} />
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-navy-950/70 px-2 py-0.5 text-xs text-white">#{photo.sortOrder}</span>
      </div>

      {editing ? (
        <form onSubmit={onSubmit} className="space-y-3 p-4">
          <input name="title" required minLength={2} maxLength={120} defaultValue={photo.title} className="input" aria-label="Title" />
          <div className="grid grid-cols-2 gap-2">
            <input name="country" list="gallery-country-list" maxLength={100} defaultValue={photo.country ?? ""} className="input" placeholder="Country" aria-label="Country" />
            <input name="place" list={`gallery-places-${photo.id}`} maxLength={120} defaultValue={photo.place ?? ""} className="input" placeholder="Place" aria-label="Place" />
            <datalist id="gallery-country-list">
              {GALLERY_COUNTRIES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <datalist id={`gallery-places-${photo.id}`}>
              {placesFor(photo.country ?? "").map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select name="tripYear" defaultValue={photo.takenAt && photo.takenYearOnly ? photo.takenAt.slice(0, 4) : ""} className="input" aria-label="Trip year">
              <option value="">Year (optional)</option>
              {tripYears().map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <input name="tripDate" type="date" defaultValue={photo.takenAt && !photo.takenYearOnly ? photo.takenAt.slice(0, 10) : ""} className="input" aria-label="Trip date (optional)" />
          </div>
          <textarea name="caption" rows={2} maxLength={500} defaultValue={photo.caption ?? ""} className="input" placeholder="Caption" aria-label="Caption" />
          <div className="grid grid-cols-2 gap-2">
            <input name="sortOrder" type="number" min={0} defaultValue={photo.sortOrder} className="input" aria-label="Order" />
            <select name="status" defaultValue={photo.status} className="input" aria-label="Status">
              {STATUSES.map((status) => (
                <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </div>
          <ErrorText text={error} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-navy btn-sm">{busy ? "Updating..." : "Update"}</button>
            <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="space-y-3 p-4">
          <div>
            <p className="font-semibold text-navy-900">{photo.title}</p>
            {place ? <p className="text-xs text-slate-500">{place}</p> : null}
            {photo.caption ? <p className="mt-1 line-clamp-2 text-sm text-slate-600">{photo.caption}</p> : null}
          </div>
          <ErrorText text={error} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(true)} className="btn-navy btn-sm">✏️ Edit / correct</button>
            {photo.status == "PUBLISHED" ? (
              <button type="button" disabled={busy} onClick={() => save({ status: "DRAFT" })} className="btn-outline btn-sm">Hide</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => save({ status: "PUBLISHED" })} className="btn-gold btn-sm">Publish</button>
            )}
            <ConfirmAction
              small
              label="Delete"
              title={`Delete "${photo.title}"?`}
              message="The photo is removed from the website for good. Use Hide instead if you may want it back."
              method="DELETE"
              path={`/api/gallery/${photo.id}`}
            />
          </div>
        </div>
      )}
    </li>
  );
}
