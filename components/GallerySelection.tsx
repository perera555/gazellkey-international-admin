"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { GalleryCard } from "@/components/GalleryManager";
import { apiRequest } from "@/lib/api-client";
import { GALLERY_COUNTRIES, placesFor, tripYears } from "@/lib/gallery-places";
import { GalleryPhoto } from "@/lib/types";

// A folder's photos by year, with tick boxes: select some (or all) and
// remove, hide, publish or edit them together.
export default function GallerySelection({ groups }: { groups: [string, GalleryPhoto[]][] }) {
  const router = useRouter();
  const all = groups.flatMap(([, list]) => list);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const toggle = (id: string) => setSelected((current) => (current.includes(id) ? current.filter((each) => each != id) : [...current, id]));
  const selectList = (list: GalleryPhoto[]) => {
    const ids = list.map((photo) => photo.id);
    const everyChosen = ids.every((id) => selected.includes(id));
    setSelected((current) => (everyChosen ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]));
  };

  // one request per photo, with progress
  async function forEach(action: string, run: (id: string) => Promise<{ ok: boolean; data: { message?: string } }>) {
    let done = 0;
    for (const id of selected) {
      setBusy(`${action} ${done + 1} of ${selected.length}...`);
      const result = await run(id);
      if (!result.ok) {
        toast.error(result.data.message ?? `Could not finish - ${done} done.`);
        break;
      }
      done++;
    }
    setBusy(null);
    if (done > 0) {
      toast.success(`${done} photo${done == 1 ? "" : "s"} done.`);
      setSelected([]);
      setEditing(false);
      setConfirmRemove(false);
      router.refresh();
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const changes: Record<string, unknown> = {};
    if (text("country")) changes.country = text("country");
    if (text("place")) changes.place = text("place");
    if (text("title")) changes.title = text("title");
    if (text("year") == "none") {
      changes.takenAt = null;
      changes.takenYearOnly = false;
    } else if (text("year")) {
      changes.takenAt = `${text("year")}-01-01`;
      changes.takenYearOnly = true;
    }
    if (Object.keys(changes).length == 0) {
      toast.error("Fill in at least one box - empty boxes keep what each photo has.");
      return;
    }
    await forEach("Saving", (id) => apiRequest("PUT", `/api/gallery/${id}`, changes));
  }

  const firstCountry = all.find((photo) => selected.includes(photo.id))?.country ?? "";

  return (
    <div>
      <div className="sticky top-2 z-20 mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-white/95 p-3 shadow-[0_12px_30px_-18px_rgba(6,11,26,0.5)] ring-1 ring-slate-200 backdrop-blur">
        <button type="button" onClick={() => selectList(all)} className="btn-outline btn-sm" disabled={busy != null}>
          {all.every((photo) => selected.includes(photo.id)) ? "Unselect all" : `Select all (${all.length})`}
        </button>
        <span className="text-sm font-semibold text-navy-900">{selected.length} selected</span>
        {selected.length > 0 ? (
          <>
            <button type="button" onClick={() => setEditing((current) => !current)} className="btn-navy btn-sm" disabled={busy != null}>
              ✏️ Edit selected
            </button>
            <button type="button" onClick={() => forEach("Publishing", (id) => apiRequest("PUT", `/api/gallery/${id}`, { status: "PUBLISHED" }))} className="btn-gold btn-sm" disabled={busy != null}>
              Publish
            </button>
            <button type="button" onClick={() => forEach("Hiding", (id) => apiRequest("PUT", `/api/gallery/${id}`, { status: "DRAFT" }))} className="btn-outline btn-sm" disabled={busy != null}>
              Hide
            </button>
            {confirmRemove ? (
              <span className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-1.5 text-sm text-red-800">
                Remove {selected.length} for good?
                <button type="button" onClick={() => forEach("Removing", (id) => apiRequest("DELETE", `/api/gallery/${id}`))} className="btn-danger-solid btn-sm" disabled={busy != null}>
                  Yes, remove
                </button>
                <button type="button" onClick={() => setConfirmRemove(false)} className="btn-outline btn-sm">No</button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmRemove(true)} className="btn-danger btn-sm" disabled={busy != null}>
                🗑 Remove
              </button>
            )}
            <button type="button" onClick={() => setSelected([])} className="text-sm text-slate-500 underline" disabled={busy != null}>
              Clear
            </button>
          </>
        ) : (
          <span className="text-sm text-slate-500">Tick photos to remove, hide, publish or edit them together.</span>
        )}
        {busy ? <span className="text-sm font-semibold text-navy-800">{busy}</span> : null}
      </div>

      {editing && selected.length > 0 ? (
        <form onSubmit={saveEdit} className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_10rem_1fr_auto] lg:items-end">
          <p className="text-sm font-semibold text-navy-900 sm:col-span-2 lg:col-span-5">Edit {selected.length} photos - empty boxes keep what each photo has</p>
          <label className="block text-sm">
            <span className="label">Country</span>
            <input name="country" list="bulk-country-list" maxLength={100} className="input" placeholder="Keep" />
            <datalist id="bulk-country-list">
              {GALLERY_COUNTRIES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm">
            <span className="label">Place</span>
            <input name="place" list="bulk-place-list" maxLength={120} className="input" placeholder="Keep" />
            <datalist id="bulk-place-list">
              {placesFor(firstCountry).map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm">
            <span className="label">Year</span>
            <select name="year" defaultValue="" className="input">
              <option value="">Keep</option>
              <option value="none">No year</option>
              {tripYears().map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="label">Title</span>
            <input name="title" maxLength={120} className="input" placeholder="Keep" />
          </label>
          <button type="submit" className="btn-gold" disabled={busy != null}>
            Save
          </button>
        </form>
      ) : null}

      {groups.map(([yearName, list]) => (
        <div key={yearName} className="mb-8">
          <h3 className="mb-3 flex flex-wrap items-center gap-3 text-base font-semibold text-navy-900">
            📅 {yearName} <span className="text-sm font-normal text-slate-500">· {list.length} photo{list.length == 1 ? "" : "s"}</span>
            <button type="button" onClick={() => selectList(list)} className="text-xs font-medium text-navy-700 underline" disabled={busy != null}>
              {list.every((photo) => selected.includes(photo.id)) ? "unselect this year" : "select this year"}
            </button>
          </h3>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {list.map((photo) => (
              <GalleryCard key={photo.id} photo={photo} selected={selected.includes(photo.id)} onToggle={() => toggle(photo.id)} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
