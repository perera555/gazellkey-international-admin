import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import BackupList, { BackupInfo } from "@/components/BackupList";
import { apiFetch } from "@/lib/api";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Backup" };

// Administrators: download a backup, and how to restore one
export default async function BackupPage() {
  const user = await requireStaff();
  if (user.role != "ADMIN") {
    redirect("/");
  }
  const { ok, body } = await apiFetch("/api/admin/backups");
  const backups: BackupInfo[] = ok ? body.data : [];
  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Backup and restore"
        description="Keep a copy of all the website's data, and know how to go back to an earlier moment if something goes wrong."
      />
      {/* daily backups: back up now, download, restore */}
      <div className="mb-6">
        {ok ? <BackupList backups={backups} /> : <ErrorNotice message={body.message ?? "Could not load the backups."} />}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-4 p-6">
          <h2 className="heading-display text-xl">Download today&apos;s data</h2>
          <p className="text-sm text-slate-600">
            One file with all the data: customers, orders, payments, members and points, gallery, success stories, reviews, team,
            banners and settings. Photos and videos stay safe in the file storage and are not in this file.
          </p>
          <a href="/api/admin/backup" download className="btn-gold inline-flex">
            ⬇️ Download backup now
          </a>
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
            The file holds customers&apos; personal details. Keep it somewhere safe (for example an encrypted drive or a private
            company Google Drive folder) and never send it by email or WhatsApp. A good habit: download one every week.
          </p>
        </section>

        <section className="card space-y-3 p-6 text-sm text-slate-600">
          <h2 className="heading-display text-xl">Go back to a moment within the last day (Neon)</h2>
          <p>
            For the saved daily backups use <b>Restore</b> in the list above. Neon can also turn the database back to an exact
            minute of the recent past:
          </p>
          <p>
            The database (Neon) keeps a history, so you can turn it back to how it was at any moment of the recent past - for
            example just before a mistake. This is safer than uploading a file here, because nothing can be overwritten by one
            wrong click.
          </p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>Sign in at <b>vercel.com</b> → project <b>gazellekey-api</b> → <b>Storage</b> → the Neon database → <b>Open in Neon</b>.</li>
            <li>In Neon choose <b>Branches</b> → the <b>main</b> branch → <b>Restore</b>.</li>
            <li>Pick the <b>date and time</b> before the problem and confirm. The website uses the restored data at once.</li>
          </ol>
          <p className="rounded-xl bg-sky-50 px-4 py-3 text-sky-900 ring-1 ring-sky-200">
            The free plan keeps only a short history (hours to about a day). Restore soon after a mistake - and keep your
            downloaded backups for anything older. Not sure? Ask your developer before restoring.
          </p>
        </section>
      </div>
    </>
  );
}
