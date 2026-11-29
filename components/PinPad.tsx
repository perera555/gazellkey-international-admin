"use client";

import { useCallback, useEffect, useState } from "react";

// Number pad with PIN dots. Calls onComplete as soon as `length` digits are
// typed (no Sign in button needed). Works with the keyboard too.
export default function PinPad({
  length,
  busy,
  error,
  onComplete,
}: {
  length: number;
  busy: boolean;
  error: string;
  onComplete: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");

  // a wrong PIN clears the dots so the next try starts fresh
  useEffect(() => {
    if (error) setPin("");
  }, [error]);

  const press = useCallback(
    (key: string) => {
      if (busy) return;
      setPin((current) => {
        if (key == "back") return current.slice(0, -1);
        if (current.length >= length) return current;
        const next = current + key;
        if (next.length == length) onComplete(next);
        return next;
      });
    },
    [busy, length, onComplete],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key == "Backspace") press("back");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  return (
    <div>
      <div className="flex justify-center gap-3" aria-label={`${pin.length} of ${length} digits entered`} role="status">
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            className={`h-4 w-4 rounded-full border-2 transition ${index < pin.length ? "border-gold-400 bg-gold-400" : "border-white/40"}`}
          />
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-800">
          {error}
        </p>
      ) : null}
      <div className="mx-auto mt-6 grid max-w-64 grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"].map((key, index) =>
          key == "" ? (
            <span key={index} />
          ) : (
            <button
              key={key}
              type="button"
              disabled={busy}
              onClick={() => press(key)}
              aria-label={key == "back" ? "Delete last digit" : key}
              className="h-14 rounded-2xl bg-white/10 text-xl font-semibold text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-50"
            >
              {key == "back" ? "⌫" : key}
            </button>
          ),
        )}
      </div>
      {busy ? <p className="mt-4 text-center text-sm text-white/70">Signing in...</p> : null}
    </div>
  );
}
