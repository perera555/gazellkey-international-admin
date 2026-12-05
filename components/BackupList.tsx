"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

export type BackupInfo = { name: string; size: number; createdAt: string; reason: "daily" | "manual" | "before-restore" };

const REASONS: Record<BackupInfo["reason"], [string, string]> = {
  daily: ["Daily", "bg-navy-50 text-navy-800"],
  manual: ["Made by hand", "bg-gold-100 text-gold-800"],
  "before-restore": ["Safety copy before a restore", "bg-amber-100 text-amber-900"],
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function size(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// The saved backups: back up now, download, restore (typed confirmation)
export default function BackupList({ backups }: { backups: BackupInfo[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState<BackupInfo | null>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  async function backupNow() {
    setBusy(true);
    const result = await apiRequest("POST", "/api/admin/backups");
    setBusy(false);
    if (!result.ok) {
      toast.error(result.data.message ?? "Could not make a backup.");
      return;
    }
    toast.success("Backup saved.");
    router.refresh();
  }

  function askRestore(backup: BackupInfo) {
    setRestoring(backup);
    setTyped("");
    setError("");
    dialog.current?.showModal();
  }

  async function restore(event: FormEvent) {
    event.preventDefault();
    if (!restoring) return;
    setBusy(true);
    setError("");
    const result = await apiRequest("POST", `/api/admin/backups/${encodeURIComponent(restoring.name)}/restore`, { confirm: typed.trim() });
    setBusy(false);
    if (!result.ok) {
      setError(result.data.message ?? "Could not restore.");
      return;
    }
    dialog.current?.close();
    toast.success("Restored. A safety copy of the data from before the restore is in the list.");
    router.refresh();
  }

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="heading-display text-xl">Saved backups</h2>
          <p className="mt-1 text-sm text-slate-600">
            A backup is made automatically <b>every night (about 1:00 AM)</b> and kept for 30 days, online and private - even when
            every computer is off.
          </p>
        </div>
        <button type="button" onClick={backupNow} disabled={busy} className="btn-gold">
          {busy && !restoring ? "Saving..." : "Back up now"}
        </button>
      </div>

      {backups.length == 0 ? (
        <p className="mt-6 rounded-xl bg-navy-50 px-4 py-6 text-center text-sm text-slate-600">No backups yet. The first daily backup is made tonight, or click Back up now.</p>
      ) : (
        <ul className="mt-6 divide-y divide-slate-100">
          {backups.map((backup) => {
            const [label, tone] = REASONS[backup.reason];
            return (
              <li key={backup.name} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-navy-900">{when(backup.createdAt)}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className={`badge ${tone}`}>{label}</span>
                    {size(backup.size)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a href={`/api/admin/backups/${encodeURIComponent(backup.name)}`} download className="btn-outline btn-sm">
                    Download
                  </a>
                  <button type="button" onClick={() => askRestore(backup)} className="btn-danger btn-sm">
                    Restore
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <dialog ref={dialog} className="modal" aria-labelledby="restore-title" onClose={() => setRestoring(null)}>
        <form onSubmit={restore} className="card space-y-4 p-6">
          <h2 id="restore-title" className="heading-display text-xl">Restore this backup?</h2>
          {restoring ? (
            <p className="text-sm text-slate-700">
              The whole website goes back to how it was on <b>{when(restoring.createdAt)}</b>. Everything added or changed after
              that - orders, applications, customers, reviews - is replaced.
            </p>
          ) : null}
          <p className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900 ring-1 ring-sky-200">
            A safety copy of today&apos;s data is saved first, so you can go back if this was a mistake.
          </p>
          <div>
            <label htmlFor="restore-confirm" className="label">Type RESTORE to confirm</label>
            <input id="restore-confirm" value={typed} onChange={(event) => setTyped(event.target.value)} className="input" autoComplete="off" />
          </div>
          {error ? <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="btn-outline">Cancel</button>
            <button type="submit" disabled={busy || typed.trim() != "RESTORE"} className="btn-danger-solid">
              {busy ? "Restoring..." : "Restore"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
