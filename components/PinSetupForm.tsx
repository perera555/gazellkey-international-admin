"use client";

import { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { apiRequest } from "@/lib/api-client";

// Turn on / change / turn off PIN sign-in for this browser (POST / DELETE /api/auth/pin)
export default function PinSetupForm({ firstName }: { firstName: string }) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ enabled?: boolean; firstName?: string }>("GET", "/api/auth/pin").then((result) => {
      // a PIN of someone else on this browser does not count as "yours"
      setEnabled(result.ok && result.data.enabled == true && result.data.firstName == firstName);
    });
  }, [firstName]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const pin = String(form.get("pin") ?? "");
    if (!/^\d{4,6}$/.test(pin)) {
      setError("The PIN must be 4 to 6 digits.");
      return;
    }
    if (pin != form.get("confirm")) {
      setError("The two PINs do not match.");
      return;
    }
    setBusy(true);
    const result = await apiRequest("POST", "/api/auth/pin", { pin, label: String(form.get("label") ?? "").trim() || undefined });
    setBusy(false);
    if (!result.ok) {
      setError((result.data.message ?? "Could not save the PIN.").replace(/^pin: /, ""));
      return;
    }
    (event.target as HTMLFormElement).reset();
    setEnabled(true);
    toast.success("PIN sign-in is on for this device.");
  }

  async function turnOff() {
    setBusy(true);
    await apiRequest("DELETE", "/api/auth/pin");
    setBusy(false);
    setEnabled(false);
    toast.success("PIN sign-in is off for this device.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <form onSubmit={save} className="card space-y-4 p-6">
        <h2 className="heading-display text-xl">{enabled ? "Change your PIN" : "Turn on PIN sign-in"}</h2>
        <p className="text-sm text-slate-600">
          Choose 4 to 6 digits. Next time you open the admin portal on <strong>this device</strong>, just type the PIN - it signs
          you in as soon as the last digit is right.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-medium text-navy-900">New PIN</span>
            <input name="pin" type="password" inputMode="numeric" autoComplete="new-password" pattern="\d{4,6}" maxLength={6} required className="input mt-1 w-full font-mono tracking-[0.4em]" />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-navy-900">PIN again</span>
            <input name="confirm" type="password" inputMode="numeric" autoComplete="new-password" pattern="\d{4,6}" maxLength={6} required className="input mt-1 w-full font-mono tracking-[0.4em]" />
          </label>
        </div>
        <label className="block text-sm">
          <span className="font-medium text-navy-900">Device name (optional)</span>
          <input name="label" maxLength={80} placeholder="e.g. Office PC" className="input mt-1 w-full" />
        </label>
        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy ? "Saving..." : enabled ? "Save new PIN" : "Turn on PIN sign-in"}
        </button>
      </form>

      <div className="card space-y-3 p-6 text-sm text-slate-600">
        <h2 className="heading-display text-xl">
          On this device: {enabled == null ? "..." : enabled ? <span className="text-emerald-700">PIN is on</span> : <span className="text-slate-500">PIN is off</span>}
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>The PIN only works on devices where you turned it on. On other computers, sign in with email and password.</li>
          <li>After 5 wrong PINs, PIN sign-in switches off on that device and your email and password are needed.</li>
          <li>Forgot your PIN? Choose &quot;Forgot PIN&quot; on the sign-in screen, sign in with your password and set a new PIN here - or ask an administrator to reset it.</li>
          <li>Do not use a PIN like 1111 or 1234, your birthday, or a PIN you have shared with anyone.</li>
        </ul>
        {enabled ? (
          <button type="button" disabled={busy} onClick={turnOff} className="btn-outline">
            Turn off PIN on this device
          </button>
        ) : null}
      </div>
    </div>
  );
}
