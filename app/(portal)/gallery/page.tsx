import type { Metadata } from "next";
import Link from "next/link";
import GalleryBulkUpload, { MAX_PHOTOS } from "@/components/GalleryBulkUpload";
import { FolderEdit } from "@/components/GalleryManager";
import GallerySelection from "@/components/GallerySelection";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import { DIVISION_COLOURS } from "@/components/StatusBadge";
import UploadToggle from "@/components/UploadToggle";
import { apiFetch, apiGet } from "@/lib/api";
import { GalleryPhoto } from "@/lib/types";

export const metadata: Metadata = { title: "Travel gallery" };

type PlaceRow = { country: string | null; place: string | null };

const NO_COUNTRY = "No country";
const NO_YEAR = "No year";
const ALL_PHOTOS = "All photos";

// The photos of a folder by trip year, newest first; photos without a date last
function byYear(photos: GalleryPhoto[]) {
  const years = new Map<string, GalleryPhoto[]>();
  for (const photo of photos) {
    const year = photo.takenAt ? photo.takenAt.slice(0, 4) : NO_YEAR;
    years.set(year, [...(years.get(year) ?? []), photo]);
  }
  return [...years.entries()].sort(([a], [b]) => (a == NO_YEAR ? 1 : b == NO_YEAR ? -1 : b.localeCompare(a)));
}

// Travel gallery as country folders: /gallery shows a folder per country,
// /gallery?folder=Cambodia opens that folder with the uploader set to it.
export default async function GalleryPage({ searchParams }: PageProps<"/gallery">) {
  const params = await searchParams;
  const folder = typeof params.folder == "string" && params.folder.trim() ? params.folder.trim() : null;

  const [result, summary] = await Promise.all([
    apiGet<GalleryPhoto[]>("/api/gallery?division=TRAVEL&all=true&pageSize=100"),
    apiFetch("/api/gallery?division=TRAVEL&pageSize=1"), // countries and places already used
  ]);
  const used: PlaceRow[] = summary.ok && Array.isArray(summary.body.places) ? summary.body.places : [];
  const photos = result.ok ? result.data : [];
  const published = photos.filter((photo) => photo.status == "PUBLISHED").length;

  // country -> photos ("folders")
  const folders = new Map<string, GalleryPhoto[]>();
  for (const photo of photos) {
    const name = photo.country?.trim() || NO_COUNTRY;
    folders.set(name, [...(folders.get(name) ?? []), photo]);
  }
  const folderList = [...folders.entries()].sort((a, b) => b[1].length - a[1].length);
  // "All photos" opens every photo as one folder (select across countries)
  const open: [string, GalleryPhoto[]] | null | undefined =
    folder == ALL_PHOTOS ? [ALL_PHOTOS, photos] : folder ? folderList.find(([name]) => name.toLowerCase() == folder.toLowerCase()) : null;

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title={open ? `Travel gallery · ${open[0]}` : "Travel gallery"}
        description="Photos are kept in a folder per country, the same way the website's Gallery shows them. Open a folder to see and edit its photos, or add new photos to it."
        color={DIVISION_COLOURS.TRAVEL}
        back={open || folder ? { href: "/gallery", label: "All folders" } : undefined}
        actions={
          result.ok ? (
            <span className="badge bg-white/15 text-white">
              {published} of {photos.length} published · {folderList.length} folders
            </span>
          ) : undefined
        }
      />

      <section id="upload" className="mb-10 scroll-mt-24">
        <UploadToggle label={folder && folder != NO_COUNTRY && folder != ALL_PHOTOS ? `Upload photos to ${folder}` : `Upload photos (up to ${MAX_PHOTOS} at a time)`} startOpen={photos.length == 0}>
          <GalleryBulkUpload used={used} initialCountry={folder && folder != NO_COUNTRY && folder != ALL_PHOTOS ? folder : undefined} key={folder ?? "all"} />
        </UploadToggle>
      </section>

      {!result.ok ? (
        <ErrorNotice message={result.message} />
      ) : folder ? (
        open ? (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-navy-900">
              📂 {open[0]} <span className="text-sm font-normal text-slate-500">· {open[1].length} photo{open[1].length == 1 ? "" : "s"}</span>
            </h2>
            {open[0] != ALL_PHOTOS ? <FolderEdit folder={open[0] == NO_COUNTRY ? "" : open[0]} photoIds={open[1].map((photo) => photo.id)} /> : null}
            <GallerySelection groups={byYear(open[1])} />
          </section>
        ) : (
          <p className="card px-6 py-12 text-center text-sm text-slate-500">The {folder} folder is empty. Add its first photos above.</p>
        )
      ) : folderList.length == 0 ? (
        <p className="card px-6 py-12 text-center text-sm text-slate-500">No photos yet. Add the first ones above.</p>
      ) : (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-navy-900">Folders</h2>
            <Link href={`/gallery?folder=${encodeURIComponent(ALL_PHOTOS)}`} className="btn-outline btn-sm">
              ☑ All photos - select, edit or remove many at once
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {folderList.map(([name, list]) => {
              const cover = list.find((photo) => photo.status == "PUBLISHED") ?? list[0];
              const places = [...new Set(list.map((photo) => photo.place).filter(Boolean))];
              const years = byYear(list).map(([yearName]) => yearName).filter((yearName) => yearName != NO_YEAR);
              return (
                <li key={name} className="card rise overflow-hidden">
                  <Link href={`/gallery?folder=${encodeURIComponent(name)}`} className="group block">
                    <div className="relative aspect-4/3 bg-navy-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cover.src} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-linear-to-t from-navy-950/85 to-transparent" />
                      <span className="absolute bottom-3 left-4 text-white">
                        <span className="block text-lg font-bold">📁 {name}</span>
                        <span className="text-xs text-white/80">
                          {list.length} photo{list.length == 1 ? "" : "s"} · {list.filter((photo) => photo.status == "PUBLISHED").length} published
                        </span>
                      </span>
                    </div>
                  </Link>
                  <div className="space-y-3 p-4">
                    {years.length > 0 ? <p className="text-xs font-semibold text-navy-800">📅 {years.join(" · ")}</p> : null}
                    {places.length > 0 ? <p className="line-clamp-2 text-xs text-slate-500">{places.join(" · ")}</p> : null}
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/gallery?folder=${encodeURIComponent(name)}`} className="btn-navy btn-sm">Open folder</Link>
                      {name != NO_COUNTRY ? (
                        <Link href={`/gallery?folder=${encodeURIComponent(name)}#upload`} className="btn-outline btn-sm">Add photos</Link>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
