"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { GALLERY_ALBUMS, GALLERY_COUNTRIES, placesFor, tripYears } from "@/lib/gallery-places";
import { photoLocation } from "@/lib/photo-location";
import { shrinkImage } from "@/lib/shrink-image";

export const MAX_PHOTOS = 30; // per upload
const OTHER = "__other__";
const COUNTRY_KEY = "gk-gallery-country";

type Used = { country: string | null; place: string | null }[];
// country "" and year "" = use what is chosen above for all photos;
// place is typed or picked from the list of that photo's country
type Item = {
  id: number;
  file: File;
  preview: string;
  title: string;
  country: string;
  otherCountry: string;
  place: string;
  year: string;
  located?: "looking" | "found" | "none"; // place read from the photo's GPS
  error?: string;
};

// Travel gallery: upload up to 30 photos in one go. Country, trip date and
// status are chosen once for all; every photo can have its own country,
// place, year and title. Photos are shrunk in the browser (1600 px).
// initialCountry: the open folder (wins over the remembered country)
export default function GalleryBulkUpload({ used, initialCountry }: { used: Used; initialCountry?: string }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [country, setCountry] = useState(initialCountry ?? "Sri Lanka");
  const [otherCountry, setOtherCountry] = useState("");
  const [dateMode, setDateMode] = useState<"none" | "year" | "date">("none");
  const [year, setYear] = useState(tripYears()[0]);
  const [date, setDate] = useState("");
  const [caption, setCaption] = useState("");
  const [sharedTitle, setSharedTitle] = useState("");
  const [status, setStatus] = useState("PUBLISHED");
  const [album, setAlbum] = useState("TRIPS");
  const [videoUrl, setVideoUrl] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [nextId, setNextId] = useState(1);

  const usedCountries = used.map((row) => row.country).filter((name): name is string => Boolean(name));
  const countries = [...new Set([...GALLERY_COUNTRIES, ...usedCountries])].sort();
  const effectiveCountry = country == OTHER ? otherCountry.trim() : country;
  const places = effectiveCountry ? placesFor(effectiveCountry, used) : [];
  // the country of one photo: its own choice, or the one above
  const countryOf = (item: Item) => (item.country == "" ? effectiveCountry : item.country == OTHER ? item.otherCountry.trim() : item.country);

  // free the preview images when they are no longer shown
  useEffect(() => () => items.forEach((item) => URL.revokeObjectURL(item.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  // remember the last country, so it is already chosen next time
  useEffect(() => {
    if (initialCountry) return; // a folder is open: use its country
    try {
      const saved = localStorage.getItem(COUNTRY_KEY);
      if (saved) setCountry(saved);
    } catch {
      // storage blocked - keep the default
    }
  }, [initialCountry]);

  function chooseCountry(value: string) {
    setCountry(value);
    try {
      if (value != OTHER) localStorage.setItem(COUNTRY_KEY, value);
    } catch {
      // not saved - fine
    }
  }

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])].filter((file) => file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name));
    event.target.value = "";
    const room = MAX_PHOTOS - items.length;
    if (files.length > room) {
      toast.error(`You can add up to ${MAX_PHOTOS} photos at a time - the first ${Math.max(room, 0)} were taken.`);
    }
    const added = files.slice(0, Math.max(room, 0)).map((file, index) => ({
      id: nextId + index,
      file,
      preview: URL.createObjectURL(file),
      title: "",
      country: "",
      otherCountry: "",
      place: "", // filled from the photo's GPS when it has one, else chosen by staff
      year: "",
      located: "looking" as const,
    }));
    setNextId((id) => id + added.length);
    setItems((current) => [...current, ...added]);
    void locate(added);
  }

  // Read where each photo was taken (one after the other, gently on the free
  // service). replace = the "Find location" buttons: overwrite what is there.
  async function locate(list: Item[], replace = false) {
    if (replace) {
      setItems((current) => current.map((each) => (list.some((item) => item.id == each.id) ? { ...each, located: "looking" } : each)));
    }
    let foundAny = false;
    for (const item of list) {
      const found = await photoLocation(item.file);
      if (found) foundAny = true;
      setItems((current) =>
        current.map((each) => {
          if (each.id != item.id) return each;
          if (found == null) return { ...each, located: "none" };
          const known = countries.find((name) => name.toLowerCase() == found.country.toLowerCase());
          const sameAsAbove = known != undefined && known == effectiveCountry;
          const country = sameAsAbove ? "" : known ?? OTHER;
          return {
            ...each,
            located: "found",
            // automatic: keep anything staff already typed; button: use the photo's place
            place: replace ? found.place || each.place : each.place || found.place,
            country: replace ? country : each.country || country,
            otherCountry: replace ? (known ? "" : found.country) : each.otherCountry || (known ? "" : found.country),
          };
        }),
      );
    }
    if (replace && !foundAny) {
      toast.error("No location found in the photo. Photos sent through WhatsApp lose their location - please pick or type the place.");
    }
  }

  function update(id: number, changes: Partial<Item>) {
    setItems((current) => current.map((item) => (item.id == id ? { ...item, ...changes } : item)));
  }

  function remove(id: number) {
    setItems((current) => {
      const item = current.find((each) => each.id == id);
      if (item) URL.revokeObjectURL(item.preview);
      return current.filter((each) => each.id != id);
    });
  }

  function setPlaceForAll(place: string) {
    setItems((current) => current.map((item) => ({ ...item, place })));
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length == 0) {
      toast.error("Choose photos first.");
      return;
    }
    if (items.some((item) => !countryOf(item))) {
      toast.error("Choose or type the country (above, or on each photo).");
      return;
    }
    const takenAt = dateMode == "year" ? `${year}-01-01` : dateMode == "date" ? date : "";
    if (dateMode == "date" && !date) {
      toast.error("Choose the trip date, or pick Year / No date.");
      return;
    }

    setProgress({ done: 0, total: items.length });
    let added = 0;
    for (const item of items) {
      const place = item.place.trim();
      const photoCountry = countryOf(item);
      const file = await shrinkImage(item.file, 1600, 1.5 * 1024 * 1024);
      if (file == null || file.size > 4 * 1024 * 1024) {
        update(item.id, { error: file == null ? "This picture cannot be read - save it as JPG or PNG." : "Too large even after shrinking." });
        setProgress((current) => current && { ...current, done: current.done + 1 });
        continue;
      }
      const form = new FormData();
      form.append("file", file);
      form.append("division", "TRAVEL");
      form.append("title", item.title.trim() || sharedTitle.trim() || place || photoCountry);
      if (place) form.append("place", place);
      form.append("country", photoCountry);
      if (caption.trim()) form.append("caption", caption.trim());
      // a year chosen on the photo wins over the trip date above
      if (item.year) {
        form.append("takenAt", `${item.year}-01-01`);
        form.append("takenYearOnly", "true");
      } else if (takenAt) {
        form.append("takenAt", takenAt);
        form.append("takenYearOnly", dateMode == "year" ? "true" : "false");
      }
      form.append("status", status);
      form.append("album", album);
      if (videoUrl.trim()) form.append("videoUrl", videoUrl.trim());
      try {
        const response = await fetch("/api/gallery", { method: "POST", body: form });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          added++;
          remove(item.id);
        } else {
          update(item.id, { error: data.message ?? "Could not add this photo." });
        }
      } catch {
        update(item.id, { error: "Network error - try again." });
      }
      setProgress((current) => current && { ...current, done: current.done + 1 });
    }
    setProgress(null);
    if (added > 0) {
      toast.success(`${added} photo${added == 1 ? "" : "s"} added to the gallery.`);
      router.refresh();
    }
  }

  const busy = progress != null;

  return (
    <form onSubmit={upload} className="card rise space-y-6 p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="gallery-album" className="label">Album *</label>
          <select id="gallery-album" value={album} onChange={(event) => setAlbum(event.target.value)} className="input">
            {GALLERY_ALBUMS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">Staff trip abroad and Company visit photos show on the website&apos;s &quot;Staff trips abroad&quot; page (and in the gallery).</p>
        </div>
        <div>
          <label htmlFor="gallery-video" className="label">Video link (optional)</label>
          <input id="gallery-video" type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} maxLength={500} className="input" placeholder="https://www.youtube.com/watch?v=... or a Facebook video link" />
          <p className="mt-1 text-xs text-slate-500">For a video: upload one photo as its cover and paste the YouTube or Facebook link here. It plays on the website.</p>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label htmlFor="gallery-country" className="label">Country (for all photos) *</label>
          <select id="gallery-country" value={country} onChange={(event) => chooseCountry(event.target.value)} className="input">
            {countries.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
            <option value={OTHER}>Other (type it)</option>
          </select>
          {country == OTHER ? (
            <input value={otherCountry} onChange={(event) => setOtherCountry(event.target.value)} maxLength={100} className="input mt-2" placeholder="Country name" aria-label="Country name" required />
          ) : null}
        </div>

        <div>
          <span className="label">Trip date (optional)</span>
          <div className="flex gap-1 rounded-xl bg-navy-50 p-1 text-xs font-semibold">
            {(["none", "year", "date"] as const).map((mode) => (
              <button key={mode} type="button" onClick={() => setDateMode(mode)} className={`flex-1 rounded-lg px-2 py-1.5 ${dateMode == mode ? "bg-navy-900 text-white" : "text-navy-800"}`}>
                {mode == "none" ? "No date" : mode == "year" ? "Year" : "Full date"}
              </button>
            ))}
          </div>
          {dateMode == "year" ? (
            <select value={year} onChange={(event) => setYear(event.target.value)} className="input mt-2" aria-label="Trip year">
              {tripYears().map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          ) : dateMode == "date" ? (
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="input mt-2" aria-label="Trip date" />
          ) : null}
        </div>

        <div>
          <label htmlFor="gallery-status" className="label">Show on the website</label>
          <select id="gallery-status" value={status} onChange={(event) => setStatus(event.target.value)} className="input">
            <option value="PUBLISHED">Yes - published</option>
            <option value="DRAFT">Not yet - draft</option>
          </select>
        </div>

        <div>
          <label htmlFor="gallery-caption" className="label">Caption for all (optional)</label>
          <input id="gallery-caption" value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={500} className="input" placeholder="Our Cambodia tour, March 2025" />
        </div>
        <div className="md:col-span-2 xl:col-span-4">
          <label htmlFor="gallery-title" className="label">Title for all (optional)</label>
          <input id="gallery-title" value={sharedTitle} onChange={(event) => setSharedTitle(event.target.value)} maxLength={120} className="input" placeholder="e.g. Cambodia tour 2023 - a photo's own title below wins; without any title the place name is used" />
        </div>
      </div>

      <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-navy-50 px-6 py-8 text-center transition hover:border-gold-500 ${items.length >= MAX_PHOTOS || busy ? "pointer-events-none opacity-50" : ""}`}>
        <span className="text-3xl" aria-hidden="true">🖼️</span>
        <span className="font-semibold text-navy-900">Choose photos - up to {MAX_PHOTOS} at a time</span>
        <span className="text-xs text-slate-500">JPG, PNG or WEBP. Big phone photos are made smaller automatically. {items.length}/{MAX_PHOTOS} chosen.</span>
        <input type="file" accept="image/*" multiple onChange={choose} className="sr-only" disabled={items.length >= MAX_PHOTOS || busy} />
      </label>

      {items.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy-900">
              {items.length} photo{items.length == 1 ? "" : "s"} from {effectiveCountry || "..."} - pick or type the place of each one
            </p>
            <button type="button" onClick={() => locate(items, true)} disabled={busy} className="btn-outline btn-sm">
              📍 Find locations for all
            </button>
            {places.length > 0 ? (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                Same place for all:
                <select defaultValue="" onChange={(event) => event.target.value && setPlaceForAll(event.target.value)} className="input w-auto py-1.5" disabled={busy}>
                  <option value="">Choose...</option>
                  {places.map((place) => (
                    <option key={place} value={place}>{place}</option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {items.map((item) => (
              <li key={item.id} className={`overflow-hidden rounded-2xl border bg-white ${item.error ? "border-red-300" : "border-slate-200"}`}>
                <div className="relative aspect-4/3 bg-navy-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.preview} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => remove(item.id)} disabled={busy} className="absolute top-2 right-2 rounded-full bg-navy-950/75 px-2 py-0.5 text-xs text-white hover:bg-red-600" aria-label="Remove this photo">
                    ✕
                  </button>
                </div>
                <div className="space-y-2 p-3">
                  {item.country == "" ? (
                    // normally the country above - change it only for a photo from elsewhere
                    <p className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-navy-900">📍 {effectiveCountry || "Choose the country above"}</span>
                      <button type="button" onClick={() => update(item.id, { country: effectiveCountry || OTHER })} className="shrink-0 text-xs text-slate-500 underline hover:text-navy-900" disabled={busy}>
                        change
                      </button>
                    </p>
                  ) : (
                    <select value={item.country} onChange={(event) => update(item.id, { country: event.target.value })} className="input py-1.5 text-sm" aria-label="Country of this photo" disabled={busy}>
                      <option value="">Same as above ({effectiveCountry || "-"})</option>
                      {countries.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                      <option value={OTHER}>Other country (type it)</option>
                    </select>
                  )}
                  {item.country == OTHER ? (
                    <input value={item.otherCountry} onChange={(event) => update(item.id, { otherCountry: event.target.value })} maxLength={100} className="input py-1.5 text-sm" placeholder="Country name" aria-label="Country name" disabled={busy} />
                  ) : null}
                  <input
                    value={item.place}
                    onChange={(event) => update(item.id, { place: event.target.value })}
                    list={`places-${item.id}`}
                    maxLength={120}
                    className="input py-1.5 text-sm"
                    placeholder="Place - pick or type (optional)"
                    aria-label="Place"
                    disabled={busy}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[0.7rem] text-slate-500">
                      {item.located == "looking"
                        ? "Looking for the place in the photo..."
                        : item.located == "found"
                          ? "📍 Place found from the photo - change it if needed"
                          : "No location in this photo - pick or type the place"}
                    </p>
                    <button type="button" onClick={() => locate([item], true)} disabled={busy || item.located == "looking"} className="shrink-0 rounded-full bg-navy-50 px-2 py-1 text-[0.7rem] font-semibold text-navy-900 hover:bg-navy-100">
                      📍 Find location
                    </button>
                  </div>
                  <datalist id={`places-${item.id}`}>
                    {placesFor(countryOf(item), used).map((place) => (
                      <option key={place} value={place} />
                    ))}
                  </datalist>
                  <input value={item.title} onChange={(event) => update(item.id, { title: event.target.value })} maxLength={120} className="input py-1.5 text-sm" placeholder="Title (optional)" aria-label="Title" disabled={busy} />
                  <select value={item.year} onChange={(event) => update(item.id, { year: event.target.value })} className="input py-1.5 text-sm" aria-label="Year of this photo" disabled={busy}>
                    <option value="">Year: as above</option>
                    {tripYears().map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  {item.error ? <p className="text-xs text-red-700">{item.error}</p> : null}
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={busy} className="btn-gold">
              {busy ? `Uploading ${progress.done + 1 > progress.total ? progress.total : progress.done + 1} of ${progress.total}...` : `Add ${items.length} photo${items.length == 1 ? "" : "s"} to the gallery`}
            </button>
            {busy ? (
              <div className="h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-navy-50" aria-hidden="true">
                <div className="h-full bg-gold-500 transition-all" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </form>
  );
}
