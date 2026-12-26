import type { Metadata } from "next";
import Link from "next/link";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";
import { apiGet, toQuery } from "@/lib/api";
import { transferStatusLabel } from "@/lib/bank-transfers";
import { customerName, formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { BankTransfer } from "@/lib/types";

export const metadata: Metadata = { title: "Bank transfer slips" };

const TABS = [
  { value: "WAITING", label: "Slips to approve" },
  { value: "NO_SLIP", label: "No slip yet" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

const EMPTY: Record<string, string> = {
  WAITING: "No payment slips are waiting for approval.",
  NO_SLIP: "No customer still has to send a slip.",
};

export default async function BankTransfersPage({ searchParams }: PageProps<"/bank-transfers">) {
  const params = await searchParams;
  const view = TABS.find((tab) => tab.value == params.view)?.value ?? "WAITING";
  const search = typeof params.search == "string" ? params.search : "";
  const result = await apiGet<BankTransfer[]>(`/api/bank-transfers${toQuery(params, ["search", "pageNumber"], { view: view })}`);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Bank transfer slips"
        description="Check each slip against the money in the bank account. Approving releases the order to the customer at once; rejecting keeps it locked and lets the customer send a new slip."
      />
      <nav aria-label="Payment status" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/bank-transfers?${new URLSearchParams({ view: tab.value, ...(search ? { search } : {}) })}`}
            aria-current={view == tab.value ? "page" : undefined}
            className={view == tab.value ? "btn-navy btn-sm" : "btn-outline btn-sm"}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      <FilterBar basePath="/bank-transfers" searchParams={params} searchPlaceholder="Order, CHK reference, customer" keep={{ view: view }} />
      {result.ok ? (
        <>
          <DataTable
            rows={result.data}
            empty={EMPTY[view] ?? "No bank transfers found."}
            columns={[
              {
                header: "Order",
                cell: (row) => (
                  <>
                    <Link href={`/bank-transfers/${row.id}`} className="font-medium whitespace-nowrap text-navy-900 underline">{row.order.reference}</Link>
                    <p className="text-xs whitespace-nowrap text-slate-500">{row.checkoutReference ?? row.reference}</p>
                  </>
                ),
              },
              {
                header: "Customer",
                cell: (row) => (
                  <>
                    <p>{customerName(row.customer)}</p>
                    <p className="text-xs text-slate-500">{row.customer.email}</p>
                  </>
                ),
              },
              { header: "Amount", cell: (row) => formatMoney(row.amount, row.currency), className: "text-right whitespace-nowrap" },
              { header: "Paid on", cell: (row) => formatDate(row.transferDate), className: "whitespace-nowrap" },
              { header: "Slip sent", cell: (row) => formatDateTime(row.slipSubmittedAt), className: "whitespace-nowrap" },
              { header: "Status", cell: (row) => <StatusBadge value={row.status} label={transferStatusLabel(row)} /> },
              {
                header: "Action",
                className: "text-right",
                cell: (row) => (
                  <Link href={`/bank-transfers/${row.id}`} className={`${row.status == "PENDING" && row.slipDocumentId ? "btn-gold" : "btn-outline"} btn-sm`}>
                    {row.status == "PENDING" && row.slipDocumentId ? "Review" : "View"}
                  </Link>
                ),
              },
            ]}
          />
          <Pagination pagination={result.pagination} basePath="/bank-transfers" searchParams={{ ...params, view: view }} />
        </>
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
