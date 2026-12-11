"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";
import { COMPLIANCE_GROUPS, COMPLIANCE_KEY, COMPLIANCE_STATUSES, ComplianceRecord } from "@/lib/compliance";

// The checklist with a status, reference number, expiry date and notes per
// item. Saved as one hidden content block (PUT /api/content/admin.compliance-checklist).
export default function ComplianceChecklist({ saved }: { saved: Record<string, ComplianceRecord> }) {
  const router = useRouter();
  const [items, setItems] = useState<Record<string, ComplianceRecord>>(saved);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  const all = COMPLIANCE_GROUPS.flatMap((group) => group.items);
  const done = all.filter((item) => ["DONE", "NOT_APPLICABLE"].includes(items[item.id]?.status ?? "")).length;
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);

  function change(id: string, field: keyof ComplianceRecord, value: string) {
    setItems((current) => ({
      ...current,
      [id]: { ...(current[id] ?? { status: "NOT_STARTED" }), [field]: value, updatedAt: new Date().toISOString() },
    }));
    setDirty(true);
  }

  async function save() {
    setBusy(true);
    const result = await apiRequest("PUT", `/api/content/${COMPLIANCE_KEY}`, {
      title: "Compliance checklist (internal)",
      body: { items },
      status: "DRAFT", // never shown on the website
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.data.message ?? "Could not save.");
      return;
    }
    toast.success("Checklist saved.");
    setDirty(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5 print:hidden">
        <div>
          <p className="text-sm text-slate-600">Checked</p>
          <p className="text-2xl font-bold text-navy-900">
            {done} / {all.length}
          </p>
        </div>
        <div className="h-2 min-w-48 flex-1 overflow-hidden rounded-full bg-navy-50">
          <div className="h-full rounded-full bg-gold-500" style={{ width: `${(done / all.length) * 100}%` }} />
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-outline" onClick={() => window.print()}>Print / save as PDF</button>
          <button type="button" className="btn-gold" disabled={busy || !dirty} onClick={save}>
            {busy ? "Saving..." : dirty ? "Save changes" : "Saved"}
          </button>
        </div>
      </div>

      <p className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
        This is guidance, not legal advice. Requirements change - confirm each item with the authority, an accountant or a lawyer. Show a
        licence or registration number on the website only after it has been issued and recorded here.
      </p>

      {COMPLIANCE_GROUPS.map((group) => (
        <section key={group.title} className="space-y-3">
          <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">{group.title}</h2>
          {group.items.map((item) => {
            const record = items[item.id] ?? { status: "NOT_STARTED" };
            const status = COMPLIANCE_STATUSES.find((each) => each.value == record.status) ?? COMPLIANCE_STATUSES[0];
            const expiring = record.expiry && record.status == "DONE" ? (record.expiry < today ? "expired" : record.expiry < soon ? "soon" : null) : null;
            return (
              <article key={item.id} className="card break-inside-avoid p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-navy-950">{item.title}</h3>
                    <p className="text-xs text-slate-500">{item.authority}</p>
                    <p className="mt-1 text-xs font-medium text-navy-700">When: {item.when}</p>
                  </div>
                  <span className={`badge ${status.tone}`}>{status.label}</span>
                  {expiring ? (
                    <span className={`badge ${expiring == "expired" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                      {expiring == "expired" ? "Expired" : "Renew soon"}
                    </span>
                  ) : null}
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
                  {item.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ul>
                <div className="mt-4 grid gap-3 sm:grid-cols-[11rem_1fr_10rem]">
                  <label className="block text-sm">
                    <span className="label">Status</span>
                    <select className="input" value={record.status} onChange={(event) => change(item.id, "status", event.target.value)}>
                      {COMPLIANCE_STATUSES.map((each) => (
                        <option key={each.value} value={each.value}>{each.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    <span className="label">Registration / licence / agreement number</span>
                    <input className="input" value={record.reference ?? ""} maxLength={200} onChange={(event) => change(item.id, "reference", event.target.value)} />
                  </label>
                  <label className="block text-sm">
                    <span className="label">Expiry / renewal</span>
                    <input type="date" className="input" value={record.expiry ?? ""} onChange={(event) => change(item.id, "expiry", event.target.value)} />
                  </label>
                  <label className="block text-sm sm:col-span-3">
                    <span className="label">Notes</span>
                    <input className="input" value={record.notes ?? ""} maxLength={1000} onChange={(event) => change(item.id, "notes", event.target.value)} />
                  </label>
                </div>
              </article>
            );
          })}
        </section>
      ))}

      {dirty ? (
        <div className="sticky bottom-4 flex justify-end print:hidden">
          <button type="button" className="btn-gold shadow-lg" disabled={busy} onClick={save}>
            {busy ? "Saving..." : "Save changes"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
