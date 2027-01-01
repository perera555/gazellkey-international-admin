import type { Metadata } from "next";
import Link from "next/link";
import ConfirmAction from "@/components/ConfirmAction";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import StatusBadge from "@/components/StatusBadge";
import { apiGet, toQuery } from "@/lib/api";
import { customerName, formatDate, formatDateTime } from "@/lib/format";
import { Membership } from "@/lib/membership";
import { getSessionUser, hasPrivilege } from "@/lib/session";

export const metadata: Metadata = { title: "Gift cards" };

type GiftCard = {
  id: string;
  points: number;
  value: number;
  status: "REQUESTED" | "APPROVED" | "USED" | "REJECTED";
  code: string | null;
  expiresAt: string | null; // 12 months after approval
  createdAt: string;
  membership: Pick<Membership, "id" | "cardNumber" | "pointsBalance" | "customer">;
};

const STATUS_LABELS: Record<string, string> = { REQUESTED: "Waiting for you", APPROVED: "Approved", USED: "Used", REJECTED: "Rejected" };

const isExpired = (card: GiftCard) => card.status == "APPROVED" && card.expiresAt != null && new Date(card.expiresAt) < new Date();

export default async function GiftCardsPage({ searchParams }: PageProps<"/gift-cards">) {
  const params = await searchParams;
  const [result, me] = await Promise.all([
    apiGet<GiftCard[]>(`/api/gift-cards${toQuery(params, ["search", "status", "pageNumber"], { pageSize: "25" })}`),
    getSessionUser(),
  ]);
  const canEdit = me != null && hasPrivilege(me, "customers:edit");

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Gift cards"
        description="Customers apply with their points on the website. Approve takes the points off and emails the customer a code. When the customer gives you the code, search for it here, take the amount off the price and click Mark as used. A gift card is valid for 12 months from the day you approve it."
      />
      <FilterBar
        basePath="/gift-cards"
        searchParams={params}
        searchPlaceholder="Gift card code, membership no., name or email"
        selects={[{ name: "status", label: "Status", options: Object.keys(STATUS_LABELS), labels: STATUS_LABELS }]}
      />
      {result.ok ? (
        <>
          <DataTable
            rows={result.data}
            empty="No gift cards found."
            columns={[
              {
                header: "Customer",
                cell: (row) => (
                  <>
                    <Link href={`/members/${row.membership.id}`} className="font-medium text-navy-900 underline">{customerName(row.membership.customer)}</Link>
                    <p className="text-xs text-slate-500">{row.membership.customer.email}</p>
                  </>
                ),
              },
              { header: "Gift card", cell: (row) => `LKR ${row.value.toLocaleString("en-US")}`, className: "whitespace-nowrap font-semibold" },
              {
                header: "Points",
                cell: (row) => (
                  <>
                    <p>{row.points.toLocaleString("en-US")}</p>
                    <p className="text-xs text-slate-500">has {row.membership.pointsBalance.toLocaleString("en-US")} now</p>
                  </>
                ),
              },
              { header: "Code", cell: (row) => <span className="font-mono text-xs whitespace-nowrap">{row.code ?? "-"}</span> },
              { header: "Valid until", cell: (row) => (row.expiresAt ? formatDate(row.expiresAt) : "-"), className: "whitespace-nowrap" },
              { header: "Applied", cell: (row) => formatDateTime(row.createdAt), className: "whitespace-nowrap" },
              { header: "Status", cell: (row) => <StatusBadge value={isExpired(row) ? "EXPIRED" : row.status} label={isExpired(row) ? "Expired" : STATUS_LABELS[row.status]} /> },
              {
                header: "",
                className: "text-right",
                cell: (row) =>
                  !canEdit ? null : row.status == "REQUESTED" ? (
                    <div className="flex justify-end gap-2">
                      <ConfirmAction
                        small
                        tone="gold"
                        label="Approve"
                        title={`Approve LKR ${row.value.toLocaleString("en-US")} for ${customerName(row.membership.customer)}?`}
                        message={`${row.points.toLocaleString("en-US")} points are taken off and the customer gets the gift card code by email. This cannot be undone.`}
                        method="PUT"
                        path={`/api/gift-cards/${row.id}`}
                        body={{ action: "approve" }}
                      />
                      <ConfirmAction
                        small
                        label="Reject"
                        title="Reject this application?"
                        message="No points are taken. The customer is told by email."
                        method="PUT"
                        path={`/api/gift-cards/${row.id}`}
                        body={{ action: "reject" }}
                      />
                    </div>
                  ) : row.status == "APPROVED" && !isExpired(row) ? (
                    <ConfirmAction
                      small
                      tone="outline"
                      label="Mark as used"
                      title={`Gift card ${row.code} used?`}
                      message="Click this only when the customer has spent the gift card. It cannot be used again."
                      method="PUT"
                      path={`/api/gift-cards/${row.id}`}
                      body={{ action: "used" }}
                    />
                  ) : null,
              },
            ]}
          />
          <Pagination pagination={result.pagination} basePath="/gift-cards" searchParams={params} />
        </>
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}
