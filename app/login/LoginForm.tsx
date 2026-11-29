"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import PasswordInput from "@/components/PasswordInput";
import PinPad from "@/components/PinPad";
import { apiRequest } from "@/lib/api-client";
import { Role } from "@/lib/types";

const STAFF_ROLES: Role[] = ["STAFF", "FINANCE", "ADMIN"];

// Only follow same-site paths after login ("/x", never "//evil.com")
function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export default function LoginForm({
  next,
  initialError,
}: {
  next: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState(initialError ?? "");
  const [busy, setBusy] = useState(false);
  // Two ways in: email + password, or the PIN (when an administrator turned
  // it on for this device - GET /api/auth/pin). The PIN tab opens first then.
  const [pinDevice, setPinDevice] = useState<{ pinLength: number; firstName: string } | null>(null);
  const [mode, setMode] = useState<"password" | "pin">("password");

  useEffect(() => {
    apiRequest<{ enabled?: boolean; pinLength?: number; firstName?: string }>("GET", "/api/auth/pin").then((result) => {
      if (result.ok && result.data.enabled && result.data.pinLength) {
        setPinDevice({ pinLength: result.data.pinLength, firstName: result.data.firstName ?? "" });
        setMode("pin");
      }
    });
  }, []);

  function switchTo(next: "password" | "pin") {
    setMode(next);
    setError("");
  }

  const signInWithPin = useCallback(
    async (pin: string) => {
      setError("");
      setBusy(true);
      const result = await apiRequest<{ pinOff?: boolean }>("POST", "/api/auth/pin/login", { pin });
      if (!result.ok) {
        setBusy(false);
        setError(result.data.message ?? "Sign in failed.");
        if (result.data.pinOff) {
          setPinDevice(null); // locked or removed: the PIN tab now explains it
        }
        return;
      }
      router.replace(safeNext(next));
      router.refresh();
    },
    [next, router],
  );

  const tabs = (
    <div className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1" role="tablist" aria-label="How to sign in">
      {(["password", "pin"] as const).map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={mode == tab}
          onClick={() => switchTo(tab)}
          className={`rounded-xl px-3 py-2 text-sm font-semibold transition ${mode == tab ? "bg-gold-500 text-navy-950" : "text-white/80 hover:bg-white/10"}`}
        >
          {tab == "password" ? "Email & password" : "PIN"}
        </button>
      ))}
    </div>
  );

  if (mode == "pin") {
    return (
      <div>
        {tabs}
        {pinDevice ? (
          <>
            <p className="mb-5 text-center text-white/85">
              Welcome back{pinDevice.firstName ? `, ${pinDevice.firstName}` : ""}. Enter your PIN.
            </p>
            <PinPad length={pinDevice.pinLength} busy={busy} error={error} onComplete={signInWithPin} />
            <button
              type="button"
              onClick={() => switchTo("password")}
              className="mt-6 w-full text-center text-sm text-white/75 underline-offset-2 hover:text-gold-400 hover:underline"
            >
              Forgot PIN? Sign in with email and password
            </button>
          </>
        ) : (
          <div className="space-y-4 text-center text-sm text-white/80">
            {error ? (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-red-800">
                {error}
              </p>
            ) : null}
            <p className="text-3xl" aria-hidden="true">🔢</p>
            <p>PIN sign-in is not turned on for this device yet.</p>
            <p className="text-white/65">
              For safety the PIN only works on a device where it was turned on. Sign in once with your email and password, then
              choose <strong>PIN sign-in</strong> at the top of the portal (administrator accounts).
            </p>
            <button type="button" onClick={() => switchTo("password")} className="btn-gold w-full">
              Sign in with email and password
            </button>
          </div>
        )}
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const form = new FormData(event.currentTarget);
    const result = await apiRequest<{ user?: { role: Role } }>(
      "POST",
      "/api/auth/login",
      { email: form.get("email"), password: form.get("password"), remember: form.get("remember") == "on" },
    );

    if (!result.ok) {
      setError(result.data.message ?? "Sign in failed.");
      setBusy(false);
      return;
    }

    // Customers and suppliers have valid accounts but no business here
    if (!result.data.user || !STAFF_ROLES.includes(result.data.user.role)) {
      await apiRequest("POST", "/api/auth/logout");
      setError("This portal is for staff accounts only.");
      setBusy(false);
      return;
    }

    router.replace(safeNext(next));
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {tabs}
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium text-white/90">
          Email
        </label>
        {/* "username" tells browsers this is the login name to save with the password */}
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="input"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium text-white/90">
          Password
        </label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/85">
        <input id="remember" name="remember" type="checkbox" className="h-4 w-4 accent-amber-400" />
        Remember me for 30 days
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn-gold w-full">
        {busy ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
