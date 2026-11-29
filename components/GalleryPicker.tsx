"use client";

import { useRef, useState } from "react";
import { GalleryPhoto } from "@/lib/types";

const NO_COUNTRY = "No country";

// "Choose from gallery" for photo lists (hotels, tours, events ...): opens the
// Travel gallery by country folder; tick photos and add them to the list.
export default function GalleryPicker({ onPick }: { onPick: (urls: string[]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[] | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function open() {
    setChosen([]);
    setError("");
    dialog.current?.showModal();
    if (photos == null) {
      try {
        const response = await fetch("/api/gallery?division=TRAVEL&all=true&pageSize=100");
        const body = await response.json();
        if (!response.ok) throw new Error(body.message ?? "Could not load the gallery.");
        const list = body.data as GalleryPhoto[];
        setPhotos(list);
        setFolder(list[0]?.country?.trim() || (list.length ? NO_COUNTRY : null));
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : "Could not load the gallery.");
      }
    }
  }

  const folders = new Map<string, GalleryPhoto[]>();
  for (const photo of photos ?? []) {
    const name = photo.country?.trim() || NO_COUNTRY;
    folders.set(name, [...(folders.get(name) ?? []), photo]);
  }
  const shown = folder ? folders.get(folder) ?? [] : [];

  function toggle(src: string) {
    setChosen((current) => (current.includes(src) ? current.filter((each) => each != src) : [...current, src]));
  }

  return (
    <>
      <button type="button" onClick={open} className="btn-outline btn-sm mt-2">
        🖼️ Choose from gallery
      </button>
      <dialog ref={dialog} className="modal w-full max-w-4xl" aria-label="Choose photos from the gallery">
        <div className="card flex max-h-[85vh] flex-col p-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <h2 className="heading-display text-lg">Choose from the gallery</h2>
            <button type="button" onClick={() => dialog.current?.close()} className="btn-outline btn-sm">Close</button>
          </div>
          {error ? <p className="m-5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
          {photos == null && !error ? <p className="p-8 text-center text-sm text-slate-500">Loading the gallery...</p> : null}
          {photos != null && photos.length == 0 ? <p className="p-8 text-center text-sm text-slate-500">The gallery is empty. Add photos under Website → Travel gallery.</p> : null}
          {photos != null && photos.length > 0 ? (
            <>
              <div className="flex gap-2 overflow-x-auto border-b border-slate-100 px-5 py-3">
                {[...folders.entries()].map(([name, list]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setFolder(name)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${folder == name ? "bg-navy-900 text-gold-400" : "bg-navy-50 text-navy-900 hover:bg-navy-100"}`}
                  >
                    📁 {name} <span className="opacity-60">{list.length}</span>
                  </button>
                ))}
              </div>
              <ul className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-3 md:grid-cols-4">
                {shown.map((photo) => {
                  const picked = chosen.includes(photo.src);
                  return (
                    <li key={photo.id}>
                      <button
                        type="button"
                        onClick={() => toggle(photo.src)}
                        className={`relative block w-full overflow-hidden rounded-xl ring-4 transition ${picked ? "ring-gold-500" : "ring-transparent hover:ring-navy-100"}`}
                        aria-pressed={picked}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photo.src} alt={photo.title} className="aspect-4/3 w-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 truncate bg-navy-950/70 px-2 py-1 text-left text-xs text-white">
                          {photo.place || photo.title}
                        </span>
                        {picked ? (
                          <span className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-gold-500 text-xs font-bold text-navy-950">
                            {chosen.indexOf(photo.src) + 1}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
                <p className="text-sm text-slate-600">{chosen.length} chosen - the first one becomes the cover if the list is empty.</p>
                <button
                  type="button"
                  disabled={chosen.length == 0}
                  onClick={() => {
                    onPick(chosen);
                    dialog.current?.close();
                  }}
                  className="btn-gold"
                >
                  Add {chosen.length || ""} photo{chosen.length == 1 ? "" : "s"}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
