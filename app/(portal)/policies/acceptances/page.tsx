import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { apiGet, toQuery } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { hasPrivilege, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Acceptance records" };

type Acceptance = {
  id: string;
  context: string;
  reference: string | null;
  policies: { slug: string; version: string; title: string }[];
  email: string | null;
  ipAddress: string | null;
  createdAt: string;
};

const CONTEXTS: Record<string, string> = {
  REGISTER: "Sign-up",
  ENQUIRY: "Enquiry",
  VISA_ENQUIRY: "Visa enquiry",
  QUOTATION_ACCEPT: "Quotation accepted (booking)",
  CHECKOUT: "Online shop checkout",
  RENTAL_BOOKING: "Rental booking",
};

// Proof of which policy versions a customer accepted, when, and for what
export default async function AcceptancesPage({ searchParams }: PageProps<"/policies/acceptances">) {
  const user = await requireStaff();
  if (!hasPrivilege(user, "customers:read")) {
    redirect("/");
  }
  const params = await searchParams;
  const result = await apiGet<Acceptance[]>(`/api/policies/acceptances${toQuery(params, ["search", "pageNumber"])}`);

  return (
    <>
      <PageHeader
        eyebrow="Policies & terms"
        title="Acceptance records"
        back={{ href: "/policies", label: "Policies & terms" }}
        description="Every time a customer ticks “I accept” the website saves which policies and versions they accepted, when, and for which enquiry, booking or checkout. These records cannot be changed."
      />
      <FilterBar basePath="/policies/acceptances" searchParams={params} searchPlaceholder="Booking / enquiry reference or email..." selects={[]} />
      {result.ok ? (
        <>
          <DataTable
            rows={result.data}
            empty="No acceptances yet."
            columns={[
              { header: "When", cell: (row) => formatDateTime(row.createdAt), className: "whitespace-nowrap" },
              { header: "Step", cell: (row) => CONTEXTS[row.context] ?? row.context },
              { header: "Reference", cell: (row) => <span className="font-mono text-navy-900">{row.reference ?? "-"}</span> },
              { header: "Customer", cell: (row) => row.email ?? "-" },
              {
                header: "Accepted",
                cell: (row) => (
                  <ul className="text-xs">
                    {row.policies.map((policy) => (
                      <li key={policy.slug}>
                        {policy.title} <span className="text-slate-500">v{policy.version}</span>
                      </li>
                    ))}
                  </ul>
                ),
              },
              { header: "IP address", cell: (row) => <span className="text-xs text-slate-500">{row.ipAddress ?? "-"}</span> },
            ]}
          />
          <Pagination pagination={result.pagination} basePath="/policies/acceptances" searchParams={params} />
        </>
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
