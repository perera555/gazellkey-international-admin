"use client";

import { upload } from "@vercel/blob/client";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ConfirmAction from "@/components/ConfirmAction";
import StatusBadge from "@/components/StatusBadge";
import { apiRequest } from "@/lib/api-client";
import { GALLERY_COUNTRIES, tripYears } from "@/lib/gallery-places";
import { shrinkImage } from "@/lib/shrink-image";
import { VISA_TYPES } from "@/lib/visa-types";

export type AdminStory = {
  id: string;
  userId: string | null;
  name: string;
  country: string;
  jobTitle: string | null;
  visaType: string | null;
  visaYear: number | null;
  story: string;
  photos: string[];
  videoUrl: string | null;
  videoFile: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  featured: boolean;
  knownAs: string | null;
  quote: string | null;
  permissionNote: string | null;
};

// Titles to pick from (or type another)
const KNOWN_AS = ["National cricketer", "Cricketer", "Film actor", "Film actress", "Singer", "Musician", "TV presenter", "Sportsman", "Sportswoman", "Business leader"];

// The "well-known personality" fields, in the add form and in the edit form
function PersonalityFields({ story }: { story?: AdminStory }) {
  const [on, setOn] = useState(story?.featured ?? false);
  return (
    <fieldset className="space-y-3 rounded-2xl border border-gold-400/60 bg-gold-100/40 p-4 md:col-span-2">
      <label className="flex items-start gap-3 text-sm font-semibold text-navy-900">
        <input name="featured" type="checkbox" checked={on} onChange={(event) => setOn(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-navy-900" />
        <span>
          ⭐ Well-known personality (cricketer, film star ...)
          <span className="block text-xs font-normal text-slate-600">
            Shown first, in the &quot;Trusted by well-known Sri Lankans&quot; band on the home page and the Success stories page.
          </span>
        </span>
      </label>
      {on ? (
        <div className="grid gap-3 md:grid-cols-2">
          <datalist id="story-known-as">
            {KNOWN_AS.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <label className="block text-sm">
            <span className="label">Known as *</span>
            <input name="knownAs" list="story-known-as" required maxLength={80} defaultValue={story?.knownAs ?? ""} className="input" placeholder="Pick or type, e.g. National cricketer" />
          </label>
          <label className="block text-sm">
            <span className="label">Short quote (shown large)</span>
            <input name="quote" maxLength={300} defaultValue={story?.quote ?? ""} className="input" placeholder="Gazellekey made my visa simple." />
          </label>
          <label className="block text-sm md:col-span-2">
            <span className="label">Where is their written permission kept? * (staff only, never shown)</span>
            <input name="permissionNote" required maxLength={300} defaultValue={story?.permissionNote ?? ""} className="input" placeholder="e.g. Signed letter 30 Nov 2026, office file / WhatsApp message from his manager" />
          </label>
          <p className="text-xs text-slate-600 md:col-span-2">
            Only publish a personality with their written permission. Use your own photos with them - never press photos, passports or visa pages.
          </p>
        </div>
      ) : null}
    </fieldset>
  );
}

const MAX_PHOTOS = 5;
const MAX_VIDEO_MB = 60;

// Suggestion lists for the country and visa type boxes (pick or type)
function StoryLists() {
  return (
    <>
      <datalist id="story-countries">
        {GALLERY_COUNTRIES.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <datalist id="story-visa-types">
        {VISA_TYPES.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </>
  );
}

// Staff add a story for a customer (photos / video sent by WhatsApp ...)
export function AddStoryForm() {
  const router = useRouter();
  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [formKey, setFormKey] = useState(0);

  function choosePhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    if (files.length > MAX_PHOTOS) toast.error(`Up to ${MAX_PHOTOS} photos - the first ${MAX_PHOTOS} were taken.`);
    setPhotos(files.slice(0, MAX_PHOTOS));
  }

  function chooseVideo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file && file.size > MAX_VIDEO_MB * 1024 * 1024) {
      toast.error(`The video is larger than ${MAX_VIDEO_MB} MB - use a shorter one or a YouTube link.`);
      event.target.value = "";
      return;
    }
    setVideo(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (form.get("consent") != "on") {
      setError("Tick the consent box - the customer must agree to be shown on the website.");
      return;
    }
    try {
      const body = new FormData();
      for (const name of ["name", "country", "visaType", "visaYear", "jobTitle", "story", "videoUrl", "status", "knownAs", "quote", "permissionNote"]) {
        const value = String(form.get(name) ?? "").trim();
        if (value) body.append(name, value);
      }
      body.append("consent", "true");
      if (form.get("featured") == "on") body.append("featured", "true");
      if (video) {
        setProgress("Uploading video... 0%");
        const extension = video.name.split(".").pop()?.toLowerCase() || "mp4";
        const blob = await upload(`success-videos/story.${extension}`, video, {
          access: "public",
          handleUploadUrl: "/api/success-stories/video-upload",
          contentType: video.type || "video/mp4",
          onUploadProgress: ({ percentage }) => setProgress(`Uploading video... ${Math.round(percentage)}%`),
        });
        body.append("videoFile", blob.url);
      }
      setProgress("Uploading photos...");
      for (const photo of photos) {
        const small = await shrinkImage(photo, 1280, 700 * 1024);
        if (small == null) throw new Error(`"${photo.name}" cannot be read - save it as JPG first.`);
        body.append("photos", small);
      }
      setProgress("Saving...");
      const response = await fetch("/api/success-stories", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message ?? "Could not save the story.");
      toast.success(data.message ?? "Story saved.");
      setPhotos([]);
      setVideo(null);
      setFormKey((key) => key + 1);
      router.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <form key={formKey} onSubmit={submit} className="card rise grid gap-4 p-6 md:grid-cols-2">
      <div>
        <label htmlFor="story-name" className="label">Customer name as shown *</label>
        <input id="story-name" name="name" required minLength={2} maxLength={80} className="input" placeholder="Nimal Perera" />
      </div>
      <div>
        <label htmlFor="story-country" className="label">Country / city *</label>
        <input id="story-country" name="country" list="story-countries" required minLength={2} maxLength={80} className="input" placeholder="Pick or type, e.g. United Arab Emirates" />
        <StoryLists />
      </div>
      <div>
        <label htmlFor="story-visa-type" className="label">Visa type</label>
        <input id="story-visa-type" name="visaType" list="story-visa-types" maxLength={60} className="input" placeholder="Pick or type - Work visa, Student visa ..." />
      </div>
      <div>
        <label htmlFor="story-visa-year" className="label">Visa year</label>
        <select id="story-visa-year" name="visaYear" defaultValue="" className="input">
          <option value="">Not given</option>
          {tripYears().map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="story-job" className="label">Job (optional)</label>
        <input id="story-job" name="jobTitle" maxLength={120} className="input" placeholder="Hotel housekeeping" />
      </div>
      <div>
        <label htmlFor="story-status" className="label">Show on the website</label>
        <select id="story-status" name="status" defaultValue="PUBLISHED" className="input">
          <option value="PUBLISHED">Yes - publish now</option>
          <option value="DRAFT">Not yet - save as draft</option>
        </select>
      </div>
      <div className="md:col-span-2">
        <label htmlFor="story-text" className="label">The customer&apos;s story *</label>
        <textarea id="story-text" name="story" required minLength={20} maxLength={3000} rows={4} className="input" placeholder="In their own words: how Gazellekey helped them get the visa." />
      </div>
      <div>
        <label htmlFor="story-photos" className="label">Photos (up to {MAX_PHOTOS})</label>
        <input id="story-photos" type="file" accept="image/*" multiple onChange={choosePhotos} className="input file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-1 file:text-sm file:text-white" />
        <p className="mt-1 text-xs text-slate-500">{photos.length} chosen</p>
      </div>
      <div>
        <label htmlFor="story-video" className="label">Short video (up to {MAX_VIDEO_MB} MB) or a link below</label>
        <input id="story-video" type="file" accept="video/*" onChange={chooseVideo} className="input file:mr-3 file:rounded-lg file:border-0 file:bg-navy-900 file:px-3 file:py-1 file:text-sm file:text-white" />
        <input name="videoUrl" type="url" maxLength={500} className="input mt-2" placeholder="or YouTube / Facebook link https://..." />
      </div>
      <PersonalityFields />
      <label className="flex items-start gap-3 rounded-xl bg-gold-100/50 p-3 text-sm ring-1 ring-gold-400/50 md:col-span-2">
        <input name="consent" type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-navy-900" />
        <span>The customer agreed that we show their name, story, photos and video on our website and social media.</span>
      </label>
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800 md:col-span-2">{error}</p>
      ) : null}
      <div className="md:col-span-2">
        <button type="submit" disabled={progress != null} className="btn-gold">
          {progress ?? "Save story"}
        </button>
      </div>
    </form>
  );
}

// One story: approve / hide, edit the text, delete
export function StoryAdminCard({ story }: { story: AdminStory }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(changes: Record<string, unknown>) {
    setBusy(true);
    const result = await apiRequest("PUT", `/api/success-stories/${story.id}`, changes);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.data.message ?? "Could not save.");
      return false;
    }
    toast.success(changes.status == "PUBLISHED" ? "Story published." : "Story saved.");
    router.refresh();
    return true;
  }

  async function onEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const ok = await save({
      name: text("name"),
      country: text("country"),
      visaType: text("visaType") || null,
      visaYear: text("visaYear") ? Number(text("visaYear")) : null,
      jobTitle: text("jobTitle") || null,
      story: text("story"),
      videoUrl: text("videoUrl") || null,
      featured: form.get("featured") == "on",
      knownAs: text("knownAs") || null,
      quote: text("quote") || null,
      permissionNote: text("permissionNote") || null,
    });
    if (ok) setEditing(false);
  }

  return (
    <li className="card rise overflow-hidden">
      {story.videoFile ? (
        <video src={story.videoFile} controls preload="metadata" className="aspect-video w-full bg-black" />
      ) : story.photos[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={story.photos[0]} alt="" className={`aspect-video w-full object-cover ${story.status == "PUBLISHED" ? "" : "opacity-70"}`} />
      ) : (
        <div className="grid aspect-video place-items-center bg-navy-900 text-sm text-white/60">No photo</div>
      )}
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={story.status} />
          {story.featured ? <span className="badge bg-gold-100 text-navy-900 ring-1 ring-gold-400">⭐ {story.knownAs ?? "Personality"}</span> : null}
          {story.status == "DRAFT" ? <span className="text-xs font-semibold text-amber-700">Waiting for approval</span> : null}
          <span className="text-xs text-slate-500">{story.userId ? "Sent by the customer" : "Added by staff"} · {new Date(story.createdAt).toLocaleDateString("en-GB")}</span>
        </div>
        {editing ? (
          <form onSubmit={onEdit} className="space-y-2">
            <input name="name" defaultValue={story.name} required minLength={2} maxLength={80} className="input" aria-label="Name" />
            <StoryLists />
            <label className="block text-sm">
              <span className="label">Country</span>
              <input name="country" list="story-countries" defaultValue={story.country} required minLength={2} maxLength={80} className="input" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="label">Visa type</span>
                <input name="visaType" list="story-visa-types" defaultValue={story.visaType ?? ""} maxLength={60} className="input" placeholder="Pick or type" />
              </label>
              <label className="block text-sm">
                <span className="label">Visa year</span>
                <select name="visaYear" defaultValue={story.visaYear ? String(story.visaYear) : ""} className="input">
                  <option value="">Not given</option>
                  {tripYears().map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-sm">
              <span className="label">Job</span>
              <input name="jobTitle" defaultValue={story.jobTitle ?? ""} maxLength={120} className="input" />
            </label>
            <textarea name="story" defaultValue={story.story} required minLength={20} maxLength={3000} rows={5} className="input" aria-label="Story" />
            <input name="videoUrl" defaultValue={story.videoUrl ?? ""} type="url" maxLength={500} className="input" placeholder="Video link (optional)" aria-label="Video link" />
            <PersonalityFields story={story} />
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className="btn-navy btn-sm">{busy ? "Updating..." : "Update"}</button>
              <button type="button" onClick={() => setEditing(false)} className="btn-outline btn-sm">Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <div>
              <p className="font-semibold text-navy-900">{story.name}</p>
              <p className="text-xs text-slate-500">{[story.visaType, story.country, story.visaYear, story.jobTitle].filter(Boolean).join(" · ")}</p>
              {story.quote ? <p className="mt-2 text-sm font-semibold text-navy-900 italic">&ldquo;{story.quote}&rdquo;</p> : null}
              <p className="mt-2 line-clamp-4 text-sm text-slate-600">{story.story}</p>
              {story.featured ? (
                <p className={`mt-2 text-xs ${story.permissionNote ? "text-emerald-700" : "font-semibold text-red-700"}`}>
                  {story.permissionNote ? `✓ Permission: ${story.permissionNote}` : "⚠ No permission noted - edit and add it before publishing"}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-slate-500">
                {story.photos.length} photo{story.photos.length == 1 ? "" : "s"}
                {story.videoFile ? " · uploaded video" : story.videoUrl ? " · video link" : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {story.status == "PUBLISHED" ? (
                <button type="button" disabled={busy} onClick={() => save({ status: "DRAFT" })} className="btn-outline btn-sm">Hide</button>
              ) : (
                <button type="button" disabled={busy} onClick={() => save({ status: "PUBLISHED" })} className="btn-gold btn-sm">Approve & publish</button>
              )}
              <button type="button" onClick={() => setEditing(true)} className="btn-outline btn-sm">✏️ Edit / correct</button>
              {story.videoFile ? (
                <button type="button" disabled={busy} onClick={() => save({ videoFile: null })} className="btn-outline btn-sm">Remove video</button>
              ) : null}
              <ConfirmAction
                small
                label="Delete"
                title={`Delete the story of ${story.name}?`}
                message="The story, its photos and video are removed for good. Use Hide if you may want it back."
                method="DELETE"
                path={`/api/success-stories/${story.id}`}
              />
            </div>
          </>
        )}
      </div>
    </li>
  );
}
