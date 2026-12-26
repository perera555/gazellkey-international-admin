import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import TransferReview from "@/components/TransferReview";
import { apiGet } from "@/lib/api";
import { HISTORY_LABELS, transferStatusLabel } from "@/lib/bank-transfers";
import { customerName, formatDate, formatDateTime, formatMoney, humanize } from "@/lib/format";
import { requireStaff } from "@/lib/session";
import { BankTransferDetail } from "@/lib/types";

export const metadata: Metadata = { title: "Bank transfer" };

export default async function BankTransferPage({ params }: PageProps<"/bank-transfers/[id]">) {
  const user = await requireStaff();
  const { id } = await params;
  const result = await apiGet<BankTransferDetail>(`/api/bank-transfers/${id}`);
  if (!result.ok && (result.status == 404 || result.status == 400)) {
    notFound();
  }
  if (!result.ok) {
    return <ErrorNotice message={result.message} />;
  }
  const transfer = result.data;
  const money = (value: string | number) => formatMoney(value, transfer.currency);
  // the orders decided together with this one
  const together = transfer.payments.filter((payment) => payment.status == transfer.status);
  const total = money(together.reduce((sum, payment) => sum + Number(payment.amount), 0));
  const slip = transfer.slips.find((each) => each.id == transfer.slipDocumentId);
  const olderSlips = transfer.slips.filter((each) => each.id != transfer.slipDocumentId);
  const fileUrl = (documentId: string) => `/api/documents/${documentId}/download`;

  return (
    <>
      <PageHeader
        eyebrow="Bank transfer"
        title={together.map((payment) => payment.order.reference).join(" + ") || transfer.reference}
        back={{ href: "/bank-transfers", label: "All bank transfers" }}
        description={`${customerName(transfer.customer)} · ${total}`}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <section className="card order-2 overflow-hidden xl:order-1">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <h2 className="heading-display text-lg">Payment slip</h2>
            {slip && (
              <div className="flex gap-2">
                <a href={fileUrl(slip.id)} target="_blank" rel="noreferrer" className="btn-outline btn-sm">Open full size</a>
                <a href={`${fileUrl(slip.id)}?download=1`} className="btn-navy btn-sm">Download</a>
              </div>
            )}
          </div>
          {!slip ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">The customer has not sent a slip yet.</p>
          ) : slip.mimeType == "application/pdf" ? (
            <iframe src={fileUrl(slip.id)} title="Payment slip" className="h-[70vh] w-full bg-slate-100" />
          ) : (
            // a private file behind the login, so next/image cannot load it
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fileUrl(slip.id)} alt={`Payment slip ${slip.fileName}`} className="mx-auto max-h-[80vh] w-auto max-w-full bg-slate-100 object-contain" />
          )}
          {olderSlips.length > 0 && (
            <div className="border-t border-slate-200 px-5 py-4 text-sm">
              <p className="font-semibold text-navy-900">Earlier slips</p>
              <ul className="mt-2 space-y-1">
                {olderSlips.map((each) => (
                  <li key={each.id}>
                    <a href={fileUrl(each.id)} target="_blank" rel="noreferrer" className="break-all underline">{each.fileName}</a>{" "}
                    <span className="text-slate-500">{formatDateTime(each.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <aside className="order-1 space-y-6 xl:order-2">
          <section className="card space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="heading-display text-lg">Payment</h2>
              <StatusBadge value={transfer.status} label={transferStatusLabel(transfer)} />
            </div>
            <p className="font-display text-3xl font-semibold text-navy-950">{total}</p>
            <dl className="space-y-2 text-sm">
              {(
                [
                  ["Customer", customerName(transfer.customer)],
                  ["Email", transfer.customer.email],
                  ["Transfer reference", transfer.checkoutReference ?? transfer.reference],
                  ["Paid on (customer says)", formatDate(transfer.transferDate)],
                  ["Bank slip number", transfer.providerReference],
                  ["Slip sent", formatDateTime(transfer.slipSubmittedAt)],
                  [transfer.status == "REJECTED" ? "Rejected" : "Approved", formatDateTime(transfer.reviewedAt)],
                  ["By", transfer.confirmedBy ? `${transfer.confirmedBy.firstName} ${transfer.confirmedBy.lastName}` : null],
                  ["Reason", transfer.rejectionReason],
                ] as [string, string | null][]
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="text-right font-medium break-words text-navy-900">{value}</dd>
                  </div>
                ))}
            </dl>
            {transfer.alsoUsedFor.length > 0 && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
                Careful: the same file was also sent for{" "}
                {transfer.alsoUsedFor.map((other, index) => (
                  <span key={other.id}>
                    {index > 0 && ", "}
                    <Link href={`/bank-transfers/${other.id}`} className="font-semibold underline">{other.reference}</Link> ({humanize(other.status)})
                  </span>
                ))}
                .
              </p>
            )}
            {transfer.status == "PENDING" &&
              (user.role == "ADMIN" ? (
                <TransferReview key={transfer.slipDocumentId} id={transfer.id} slipDocumentId={transfer.slipDocumentId} total={total} bankReference={transfer.providerReference ?? ""} />
              ) : (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">Only an administrator can approve or reject this payment.</p>
              ))}
            {["PAID", "PARTIALLY_REFUNDED", "REFUNDED"].includes(transfer.status) && (
              <a href={`/api/payments/${transfer.id}/receipt`} target="_blank" rel="noreferrer" className="btn-outline btn-sm w-full">Receipt (PDF)</a>
            )}
          </section>

          {transfer.payments.map((payment) => (
            <section key={payment.id} className="card p-5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-mono font-semibold text-navy-900">{payment.order.reference}</p>
                <StatusBadge value={payment.order.status} label={payment.order.status == "PENDING" ? "Locked until paid" : undefined} />
              </div>
              <ul className="mt-3 divide-y divide-slate-100">
                {payment.order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 py-2">
                    <span>{item.description} <span className="text-slate-500">× {Number(item.quantity)} {item.unit}</span></span>
                    <span className="whitespace-nowrap">{money(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-right">Total <b>{money(payment.order.total)}</b> · paid <b>{money(payment.order.amountPaid)}</b></p>
            </section>
          ))}

          {transfer.history.length > 0 && (
            <section className="card p-5 text-sm">
              <h2 className="heading-display text-lg">History</h2>
              <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
                {transfer.history.map((entry) => (
                  <li key={entry.id}>
                    <p className="font-medium text-navy-900">{HISTORY_LABELS[entry.action] ?? entry.action}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(entry.createdAt)}
                      {entry.user ? ` · ${entry.user.firstName} ${entry.user.lastName}` : ""}
                    </p>
                    {entry.details?.reason && <p className="text-slate-600">{entry.details.reason}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
