import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import DataTable from "@/components/DataTable";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { hasPrivilege, requireStaff } from "@/lib/session";
import { WEBSITE_URL } from "@/lib/website";

export const metadata: Metadata = { title: "Policies & terms" };

type PolicyRow = {
  id: string;
  slug: string;
  title: string;
  category: string;
  version: string;
  effectiveDate: string;
  status: string;
  updatedAt: string;
  legalReviewed: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  _count: { versions: number };
};

// Customer policies shown on the website (/policies) and accepted by
// customers before sign-up, enquiries, bookings and payments
export default async function PoliciesPage() {
  const user = await requireStaff();
  if (!hasPrivilege(user, "content:edit")) {
    redirect("/");
  }
  const result = await apiGet<PolicyRow[]>("/api/policies?all=true");
  const waiting = result.ok ? result.data.filter((policy) => !policy.legalReviewed).length : 0;

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Policies & terms"
        description="Terms and Conditions, Privacy, Cookies, Payment, Cancellation, Refund, flight / hotel / tour terms and disclaimers. Customers accept these before they sign up, enquire, book or pay - and we keep a record of the version they accepted."
        actions={
          <Link href="/policies/acceptances" className="btn-gold">
            Acceptance records
          </Link>
        }
      />

      {waiting > 0 ? (
        <div className="mb-6 rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <p className="font-semibold">⚖️ {waiting} of {result.ok ? result.data.length : 0} policies are not yet reviewed by a lawyer.</p>
          <p className="mt-1">
            These texts were prepared as a professional starting point. Before relying on them, ask a Sri Lankan lawyer to review them (download each
            one with “Print / save as PDF” on the website). When a lawyer has approved a policy, open it and tick “Reviewed by a lawyer”.
          </p>
        </div>
      ) : null}

      {result.ok ? (
        <DataTable
          rows={result.data}
          empty="No policies yet. Run npm run seed:policies on the backend."
          columns={[
            {
              header: "Policy",
              cell: (row) => (
                <>
                  <Link href={`/policies/${row.slug}`} className="font-medium text-navy-900 underline-offset-2 hover:underline">
                    {row.title}
                  </Link>
                  <p className="text-xs text-slate-500">/policies/{row.slug}</p>
                </>
              ),
            },
            { header: "Version", cell: (row) => <span className="font-mono">{row.version}</span> },
            { header: "Effective", cell: (row) => formatDate(row.effectiveDate), className: "whitespace-nowrap" },
            { header: "On website", cell: (row) => <StatusBadge value={row.status} /> },
            {
              header: "Legal review",
              cell: (row) =>
                row.legalReviewed ? (
                  <span className="badge bg-green-100 text-green-800" title={row.reviewedAt ? `on ${formatDate(row.reviewedAt)}` : undefined}>
                    ✓ {row.reviewedBy || "Reviewed"}
                  </span>
                ) : (
                  <span className="badge bg-amber-100 text-amber-800">Awaiting review</span>
                ),
            },
            { header: "Earlier versions", cell: (row) => row._count.versions, className: "text-right" },
            {
              header: "",
              cell: (row) => (
                <span className="flex gap-3 whitespace-nowrap">
                  <Link href={`/policies/${row.slug}`} className="font-medium text-navy-900 underline">Edit</Link>
                  <a href={`${WEBSITE_URL}/policies/${row.slug}`} target="_blank" rel="noreferrer" className="text-navy-700 underline">View ↗</a>
                </span>
              ),
            },
          ]}
        />
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
