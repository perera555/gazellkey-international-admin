import type { Metadata } from "next";
import Link from "next/link";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch, toQuery } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { CustomerRequestRow, REQUEST_TYPES } from "@/lib/customer-requests";

export const metadata: Metadata = { title: "Cancellations, refunds & complaints" };

// Requests customers send from My account > Requests & complaints
export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  await requireStaff();
  const params = await searchParams;
  const { ok, body } = await apiFetch(`/api/customer-requests${toQuery(params, ["type", "status", "search", "pageNumber"])}`);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Cancellations, refunds & complaints"
        description="Customers ask here to cancel or change a booking, for a refund, for help, or complain. Reply within 2 working days (complaints: a full answer within 14). Approving a request does not move money - cancel the order or record the refund on the payment after checking the supplier's conditions."
      />
      {ok && body.openCount > 0 ? (
        <p className="mb-4 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900 ring-1 ring-blue-200">
          <b>{body.openCount}</b> request{body.openCount == 1 ? "" : "s"} waiting for an answer.{" "}
          <Link href="/requests?status=OPEN" className="underline">Show new ones</Link>
        </p>
      ) : null}
      <FilterBar
        basePath="/requests"
        searchParams={params}
        searchPlaceholder="REQ / booking reference, name or email..."
        selects={[
          { name: "type", label: "Type", options: Object.keys(REQUEST_TYPES), labels: REQUEST_TYPES },
          { name: "status", label: "Status", options: ["OPEN", "IN_REVIEW", "APPROVED", "REJECTED", "RESOLVED", "CLOSED"] },
        ]}
      />
      {ok ? (
        <>
          <DataTable<CustomerRequestRow>
            rows={body.data}
            empty="No requests match these filters."
            columns={[
              {
                header: "Request",
                cell: (row) => (
                  <>
                    <Link href={`/requests/${row.id}`} className="font-medium text-navy-900 underline-offset-2 hover:underline">{row.reference}</Link>
                    <p className="text-xs text-slate-500">{REQUEST_TYPES[row.type]}</p>
                  </>
                ),
              },
              {
                header: "Customer",
                cell: (row) => (
                  <>
                    <p>{[row.customer.firstName, row.customer.lastName].filter(Boolean).join(" ")}</p>
                    <p className="text-xs text-slate-500">{row.customer.email}</p>
                  </>
                ),
              },
              { header: "Subject", cell: (row) => row.subject },
              { header: "Booking", cell: (row) => (row.order ? <span className="font-mono">{row.order.reference}</span> : "-") },
              { header: "Status", cell: (row) => <StatusBadge value={row.status} /> },
              { header: "Received", cell: (row) => formatDateTime(row.createdAt), className: "whitespace-nowrap" },
              { header: "", cell: (row) => <Link href={`/requests/${row.id}`} className="font-medium text-navy-900 underline">Open</Link> },
            ]}
          />
          <Pagination pagination={body.pagination} basePath="/requests" searchParams={params} />
        </>
      ) : (
        <ErrorNotice message={body.message ?? "Could not load the requests."} />
      )}
    </>
  );
}
