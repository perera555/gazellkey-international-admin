"use client";

import { ReactNode, useEffect, useState } from "react";

// A big "Upload photos" button that opens the uploader below it.
// Opens by itself when the page address ends with #upload.
export default function UploadToggle({ label, children, startOpen = false }: { label: string; children: ReactNode; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);

  useEffect(() => {
    if (window.location.hash == "#upload") setOpen(true);
  }, []);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="btn-gold px-6 py-3 text-base shadow-[0_12px_24px_-12px_rgba(201,162,39,0.9)]"
      >
        {open ? "✕ Close the uploader" : `⬆️ ${label}`}
      </button>
      {open ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
