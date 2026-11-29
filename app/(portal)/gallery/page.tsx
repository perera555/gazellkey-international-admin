import type { Metadata } from "next";
import GalleryBulkUpload, { MAX_PHOTOS } from "@/components/GalleryBulkUpload";
import { GalleryCard } from "@/components/GalleryManager";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import { DIVISION_COLOURS } from "@/components/StatusBadge";
import { apiFetch, apiGet } from "@/lib/api";
import { GalleryPhoto } from "@/lib/types";

export const metadata: Metadata = { title: "Travel gallery" };

type PlaceRow = { country: string | null; place: string | null };

// Photos shown in the gallery on the website's Travel page and /gallery
export default async function GalleryPage() {
  const [result, summary] = await Promise.all([
    apiGet<GalleryPhoto[]>("/api/gallery?division=TRAVEL&all=true&pageSize=100"),
    apiFetch("/api/gallery?division=TRAVEL&pageSize=1"), // countries and places already used
  ]);
  const used: PlaceRow[] = summary.ok && Array.isArray(summary.body.places) ? summary.body.places : [];
  const published = result.ok ? result.data.filter((photo) => photo.status == "PUBLISHED").length : 0;

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Travel gallery"
        description="Photos from past trips, shown on the website's Travel page and gallery. Lower order numbers come first."
        color={DIVISION_COLOURS.TRAVEL}
        actions={
          result.ok ? (
            <span className="badge bg-white/15 text-white">
              {published} of {result.data.length} published
            </span>
          ) : undefined
        }
      />

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Add photos (up to {MAX_PHOTOS} at a time)</h2>
        <GalleryBulkUpload used={used} />
      </section>

      {result.ok ? (
        result.data.length == 0 ? (
          <p className="card px-6 py-12 text-center text-sm text-slate-500">No photos yet. Add the first one above.</p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {result.data.map((photo) => (
              <GalleryCard key={photo.id} photo={photo} />
            ))}
          </ul>
        )
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
