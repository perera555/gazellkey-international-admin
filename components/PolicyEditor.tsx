"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

export type PolicyRecord = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  category: string;
  version: string;
  effectiveDate: string;
  status: string;
  legalReviewed: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  versions: { id: string; version: string; effectiveDate: string; changeNote: string | null; replacedAt: string; body: string }[];
};

// "1.0" -> "1.1"
function nextVersion(version: string) {
  const parts = version.split(".");
  const last = Number(parts.at(-1));
  if (Number.isNaN(last)) return `${version}.1`;
  parts[parts.length - 1] = String(last + 1);
  return parts.join(".");
}

const day = (value: string) => value.slice(0, 10);

// Edit a policy: text, website status, lawyer's review, and publishing a new
// version (the old text is kept in the history).
export default function PolicyEditor({ policy }: { policy: PolicyRecord }) {
  const router = useRouter();
  const [title, setTitle] = useState(policy.title);
  const [summary, setSummary] = useState(policy.summary ?? "");
  const [body, setBody] = useState(policy.body);
  const [status, setStatus] = useState(policy.status);
  const [legalReviewed, setLegalReviewed] = useState(policy.legalReviewed);
  const [reviewedBy, setReviewedBy] = useState(policy.reviewedBy ?? "");
  const [asNewVersion, setAsNewVersion] = useState(false);
  const [version, setVersion] = useState(nextVersion(policy.version));
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [changeNote, setChangeNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (asNewVersion && !window.confirm(`Publish version ${version}, effective ${effectiveDate}? Version ${policy.version} will be kept in the history.`)) {
      return;
    }
    setBusy(true);
    const result = await apiRequest("PATCH", `/api/policies/${policy.slug}`, {
      title,
      summary: summary.trim() || null,
      body,
      status,
      legalReviewed,
      reviewedBy: reviewedBy.trim() || null,
      ...(asNewVersion ? { newVersion: { version, effectiveDate, changeNote: changeNote.trim() || undefined } } : {}),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Could not save.");
      return;
    }
    toast.success(result.data.message ?? "Saved.");
    setAsNewVersion(false);
    setChangeNote("");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card space-y-5 p-6">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <label className="block text-sm">
          <span className="label">Title</span>
          <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={200} />
        </label>
        <label className="block text-sm">
          <span className="label">On the website</span>
          <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="PUBLISHED">Published (shown)</option>
            <option value="DRAFT">Draft (hidden)</option>
            <option value="ARCHIVED">Archived (hidden)</option>
          </select>
        </label>
      </div>
      <label className="block text-sm">
        <span className="label">Short summary (shown in the list of policies)</span>
        <input className="input" value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={500} />
      </label>
      <label className="block text-sm">
        <span className="label">Policy text</span>
        <textarea
          className="input min-h-[28rem] font-mono text-[13px] leading-relaxed"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          required
          minLength={20}
          spellCheck
        />
        <span className="mt-1 block text-xs text-slate-500">
          Formatting: <code>## Heading</code>, <code>### Sub-heading</code>, <code>- bullet</code>, <code>1. numbered</code>, <code>**bold**</code>,{" "}
          <code>[link text](/policies/refund)</code>, tables with <code>| a | b |</code>. Leave an empty line between paragraphs.
        </span>
      </label>

      <fieldset className="rounded-2xl bg-navy-50 p-4">
        <legend className="px-1 text-sm font-semibold text-navy-900">Legal review</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={legalReviewed} onChange={(event) => setLegalReviewed(event.target.checked)} />
          Reviewed and approved by a lawyer
        </label>
        {legalReviewed ? (
          <label className="mt-3 block text-sm">
            <span className="label">Lawyer / firm</span>
            <input className="input" value={reviewedBy} onChange={(event) => setReviewedBy(event.target.value)} maxLength={200} placeholder="e.g. A. Perera, Attorney-at-Law" />
          </label>
        ) : (
          <p className="mt-2 text-xs text-amber-800">Not yet reviewed. Ask a Sri Lankan lawyer to check this text before relying on it.</p>
        )}
      </fieldset>

      <fieldset className="rounded-2xl bg-navy-50 p-4">
        <legend className="px-1 text-sm font-semibold text-navy-900">Version</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={asNewVersion} onChange={(event) => setAsNewVersion(event.target.checked)} />
          Publish as a new version (for changes to the rules - the current version {policy.version} is kept in the history)
        </label>
        {asNewVersion ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="block text-sm">
              <span className="label">New version</span>
              <input className="input" value={version} onChange={(event) => setVersion(event.target.value)} required maxLength={20} />
            </label>
            <label className="block text-sm">
              <span className="label">Effective from</span>
              <input type="date" className="input" value={effectiveDate} onChange={(event) => setEffectiveDate(event.target.value)} required />
            </label>
            <label className="block text-sm sm:col-span-3">
              <span className="label">What changed (for the history)</span>
              <input className="input" value={changeNote} onChange={(event) => setChangeNote(event.target.value)} maxLength={1000} placeholder="e.g. Updated cancellation charges for tours" />
            </label>
            <p className="text-xs text-slate-500 sm:col-span-3">
              A new version is marked “awaiting legal review” again unless you keep the box above ticked.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-xs text-slate-500">
            Saving without a new version keeps version {policy.version}, effective {day(policy.effectiveDate)} - use it for spelling and small corrections.
          </p>
        )}
      </fieldset>

      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="btn-gold">
          {busy ? "Saving..." : asNewVersion ? `Publish version ${version}` : "Save"}
        </button>
      </div>
    </form>
  );
}
