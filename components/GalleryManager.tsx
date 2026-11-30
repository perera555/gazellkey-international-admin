"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ConfirmAction from "@/components/ConfirmAction";
import StatusBadge from "@/components/StatusBadge";
import { apiRequest } from "@/lib/api-client";
import { GALLERY_ALBUMS, GALLERY_COUNTRIES, placesFor, tripYears } from "@/lib/gallery-places";
import { GalleryPhoto } from "@/lib/types";

const STATUSES = ["PUBLISHED", "DRAFT", "ARCHIVED"] as const;

function ErrorText({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
      {text}
    </p>
  ) : null;
}

// A whole folder at once: change the country (moves every photo to that
// folder) and / or give every photo the same title
export function FolderEdit({ folder, photoIds }: { folder: string; photoIds: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const country = String(form.get("country") ?? "").trim();
    const title = String(form.get("title") ?? "").trim();
    const changes: Record<string, string> = {};
    if (country && country != folder) changes.country = country;
    if (title) changes.title = title;
    if (Object.keys(changes).length == 0) {
      setError("Type a new country or a title first.");
      return;
    }
    let done = 0;
    for (const id of photoIds) {
      setBusy(`Updating ${done + 1} of ${photoIds.length}...`);
      const result = await apiRequest("PUT", `/api/gallery/${id}`, changes);
      if (!result.ok) {
        setError(result.data.message ?? "Could not update every photo.");
        break;
      }
      done++;
    }
    setBusy(null);
    if (done > 0) {
      toast.success(`${done} photo${done == 1 ? "" : "s"} updated.`);
      router.push(changes.country ? `/gallery?folder=${encodeURIComponent(changes.country)}` : `/gallery?folder=${encodeURIComponent(folder)}`);
      router.refresh();
    }
  }

  return (
    <details className="card mb-6 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-navy-900">✏️ Correct the whole folder ({photoIds.length} photos)</summary>
      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="block text-sm">
          <span className="label">Country for all photos</span>
          <input name="country" list="gallery-country-list" maxLength={100} defaultValue={folder} className="input" />
          <datalist id="gallery-country-list">
            {GALLERY_COUNTRIES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm">
          <span className="label">Title for all photos (optional)</span>
          <input name="title" maxLength={120} className="input" placeholder="Leave empty to keep each title" />
        </label>
        <button type="submit" disabled={busy != null} className="btn-gold">
          {busy ?? `Update all ${photoIds.length}`}
        </button>
        <div className="sm:col-span-3">
          <ErrorText text={error} />
        </div>
      </form>
    </details>
  );
}

// One photo card: inline edit, publish / hide, delete. With onToggle it has
// a tick box for choosing several photos (GallerySelection).
export function GalleryCard({ photo, selected = false, onToggle }: { photo: GalleryPhoto; selected?: boolean; onToggle?: () => void }) {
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
      album: form.get("album"),
      videoUrl: text("videoUrl"),
    });
    if (ok) setEditing(false);
  }

  const taken = photo.takenAt
    ? photo.takenYearOnly
      ? photo.takenAt.slice(0, 4)
      : new Date(photo.takenAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";

  return (
    <li className={`card rise overflow-hidden ${selected ? "ring-4 ring-gold-500" : ""}`}>
      <div className="relative aspect-[4/3] bg-navy-900">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt={photo.title} className={`h-full w-full object-cover ${photo.status == "PUBLISHED" ? "" : "opacity-50 grayscale"}`} />
        <span className="absolute top-3 left-3 flex items-center gap-2">
          {onToggle ? (
            <label className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg bg-white/90 shadow" title="Select this photo">
              <input type="checkbox" checked={selected} onChange={onToggle} className="h-5 w-5 accent-navy-900" aria-label={`Select ${photo.title}`} />
            </label>
          ) : null}
          <StatusBadge value={photo.status} />
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-navy-950/70 px-2 py-0.5 text-xs text-white">#{photo.sortOrder}</span>
      </div>

      {editing ? (
        <form onSubmit={onSubmit} className="space-y-3 p-4">
          <p className="text-sm font-semibold text-navy-900">Correct this photo</p>
          <label className="block text-sm">
            <span className="label">Title</span>
            <input name="title" required minLength={2} maxLength={120} defaultValue={photo.title} className="input" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">
              <span className="label">Country</span>
              <input name="country" list="gallery-country-list" maxLength={100} defaultValue={photo.country ?? ""} className="input" placeholder="Pick or type" />
            </label>
            <label className="block text-sm">
              <span className="label">Place</span>
              <input name="place" list={`gallery-places-${photo.id}`} maxLength={120} defaultValue={photo.place ?? ""} className="input" placeholder="Pick or type" />
            </label>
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
            <label className="block text-sm">
              <span className="label">Year</span>
              <select name="tripYear" defaultValue={photo.takenAt && photo.takenYearOnly ? photo.takenAt.slice(0, 4) : ""} className="input">
                <option value="">No year</option>
                {tripYears().map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="label">or full date</span>
              <input name="tripDate" type="date" defaultValue={photo.takenAt && !photo.takenYearOnly ? photo.takenAt.slice(0, 10) : ""} className="input" />
            </label>
          </div>
          <label className="block text-sm">
            <span className="label">Album</span>
            <select name="album" defaultValue={photo.album ?? "TRIPS"} className="input">
              {GALLERY_ALBUMS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="label">Video link (optional)</span>
            <input name="videoUrl" type="url" maxLength={500} defaultValue={photo.videoUrl ?? ""} className="input" placeholder="YouTube or Facebook link" />
          </label>
          <label className="block text-sm">
            <span className="label">Caption</span>
            <textarea name="caption" rows={2} maxLength={500} defaultValue={photo.caption ?? ""} className="input" placeholder="Optional" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">
              <span className="label">Order</span>
              <input name="sortOrder" type="number" min={0} defaultValue={photo.sortOrder} className="input" />
            </label>
            <label className="block text-sm">
              <span className="label">Status</span>
              <select name="status" defaultValue={photo.status} className="input">
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </label>
          </div>
          <ErrorText text={error} />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="btn-navy btn-sm">{busy ? "Updating..." : "Update"}</button>
            <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="space-y-3 p-4">
          <dl className="grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-0.5 text-sm">
            <dt className="text-slate-500">Title</dt>
            <dd className="font-semibold text-navy-900">{photo.title}</dd>
            <dt className="text-slate-500">Country</dt>
            <dd className="text-navy-900">{photo.country || <span className="text-amber-700">not set</span>}</dd>
            <dt className="text-slate-500">Place</dt>
            <dd className="text-navy-900">{photo.place || "-"}</dd>
            {photo.album && photo.album != "TRIPS" ? (
              <>
                <dt className="text-slate-500">Album</dt>
                <dd className="font-medium text-gold-700">{photo.album == "STAFF_TRIP" ? "Staff trip abroad" : "Company visit"}</dd>
              </>
            ) : null}
            {photo.videoUrl ? (
              <>
                <dt className="text-slate-500">Video</dt>
                <dd className="truncate"><a href={photo.videoUrl} target="_blank" rel="noopener noreferrer" className="text-navy-900 underline">▶ link</a></dd>
              </>
            ) : null}
            {taken ? (
              <>
                <dt className="text-slate-500">Date</dt>
                <dd className="text-navy-900">{taken}</dd>
              </>
            ) : null}
          </dl>
          {photo.caption ? <p className="line-clamp-2 text-sm text-slate-600">{photo.caption}</p> : null}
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
