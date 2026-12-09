"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

// One Show / Hide switch for a part of the website, saved as a site content
// block (backend PUT /api/content/{key}). Published = shown on the website,
// Draft = hidden (visitors cannot see it at all).
export default function WebsiteSwitch({
  contentKey,
  title,
  description,
  shown: initialShown,
  url: initialUrl,
  urlLabel,
}: {
  contentKey: string;
  title: string;
  description: string;
  shown: boolean;
  url: string;
  urlLabel: string;
}) {
  const router = useRouter();
  const [shown, setShown] = useState(initialShown);
  const [url, setUrl] = useState(initialUrl);
  const [saving, setSaving] = useState(false);

  async function save(nextShown: boolean) {
    const address = url.trim();
    if (!/^https?:\/\/\S+\.\S+/.test(address)) {
      toast.error("Please enter a full web address, e.g. https://gazellekey.com/");
      return;
    }
    setSaving(true);
    const result = await apiRequest("PUT", `/api/content/${contentKey}`, {
      title,
      body: { url: address },
      status: nextShown ? "PUBLISHED" : "DRAFT",
    });
    setSaving(false);
    if (result.ok) {
      setShown(nextShown);
      toast.success(nextShown ? "Shown on the website." : "Hidden from the website.");
      router.refresh();
    }
  }

  return (
    <section className="card space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2 className="heading-display text-xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${shown ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}
        >
          {shown ? "● Showing on the website" : "○ Hidden"}
        </span>
      </div>

      <label className="block max-w-xl">
        <span className="label">{urlLabel}</span>
        <input className="input" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://gazellekey.com/" />
      </label>

      <div className="flex flex-wrap gap-3">
        {shown ? (
          <>
            <button type="button" className="btn-gold" disabled={saving} onClick={() => save(true)}>
              Save address
            </button>
            <button type="button" className="btn-outline" disabled={saving} onClick={() => save(false)}>
              🙈 Hide from the website
            </button>
          </>
        ) : (
          <button type="button" className="btn-gold" disabled={saving} onClick={() => save(true)}>
            👁️ Show on the website
          </button>
        )}
      </div>
    </section>
  );
}
