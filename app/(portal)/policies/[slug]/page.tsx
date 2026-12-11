import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import PolicyEditor, { PolicyRecord } from "@/components/PolicyEditor";
import { apiGet } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { hasPrivilege, requireStaff } from "@/lib/session";
import { WEBSITE_URL } from "@/lib/website";

export const metadata: Metadata = { title: "Edit policy" };

export default async function EditPolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const user = await requireStaff();
  if (!hasPrivilege(user, "content:edit")) {
    redirect("/");
  }
  const { slug } = await params;
  const result = await apiGet<PolicyRecord>(`/api/policies/${encodeURIComponent(slug)}`);
  if (!result.ok && result.status == 404) {
    notFound();
  }

  return (
    <>
      <PageHeader
        eyebrow="Policies & terms"
        title={result.ok ? result.data.title : "Policy"}
        back={{ href: "/policies", label: "All policies" }}
        description={
          result.ok
            ? `Version ${result.data.version}, effective ${formatDate(result.data.effectiveDate)}. Small corrections keep the version; changes to the rules should be published as a new version so earlier bookings keep the text the customer accepted.`
            : undefined
        }
        actions={
          <a href={`${WEBSITE_URL}/policies/${slug}`} target="_blank" rel="noreferrer" className="btn-gold">
            View on website ↗
          </a>
        }
      />
      {result.ok ? (
        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <PolicyEditor policy={result.data} />
          <aside className="card space-y-3 self-start p-5 text-sm">
            <h2 className="heading-display text-lg">Earlier versions</h2>
            {result.data.versions.length == 0 ? (
              <p className="text-slate-500">None yet. When you publish a new version, the current text is kept here.</p>
            ) : (
              <ul className="space-y-3">
                {result.data.versions.map((version) => (
                  <li key={version.id} className="rounded-xl bg-navy-50 p-3">
                    <p className="font-semibold text-navy-900">Version {version.version}</p>
                    <p className="text-xs text-slate-500">
                      Effective {formatDate(version.effectiveDate)} · replaced {formatDateTime(version.replacedAt)}
                    </p>
                    {version.changeNote ? <p className="mt-1 text-slate-600">{version.changeNote}</p> : null}
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs font-medium text-navy-700">Show the text</summary>
                      <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-white p-3 text-xs whitespace-pre-wrap text-slate-700">{version.body}</pre>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
