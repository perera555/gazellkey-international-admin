import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import RequestResponder from "@/components/RequestResponder";
import StatusBadge from "@/components/StatusBadge";
import { apiGet } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, humanize } from "@/lib/format";
import { hasPrivilege, requireStaff } from "@/lib/session";
import { CustomerRequestRow, REQUEST_TYPES } from "@/lib/customer-requests";

export const metadata: Metadata = { title: "Customer request" };

type RequestDetail = Omit<CustomerRequestRow, "order"> & {
  order:
    | (NonNullable<CustomerRequestRow["order"]> & {
        division: string;
        createdAt: string;
        payments: { id: string; reference: string; amount: string; refundedAmount: string; status: string; method: string; paidAt: string | null }[];
      })
    | null;
};

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const user = await requireStaff();
  const { id } = await params;
  const result = await apiGet<RequestDetail>(`/api/customer-requests/${id}`);
  if (!result.ok && (result.status == 404 || result.status == 400)) {
    notFound();
  }
  if (!result.ok) {
    return <ErrorNotice message={result.message} />;
  }
  const request = result.data;
  const order = request.order;
  const money = (value: string) => formatMoney(value, order?.currency ?? "LKR");

  return (
    <>
      <PageHeader
        eyebrow={REQUEST_TYPES[request.type]}
        title={`${request.reference}: ${request.subject}`}
        back={{ href: "/requests", label: "All requests" }}
        description={`Received ${formatDateTime(request.createdAt)}${request.handledBy ? ` · last answered by ${request.handledBy.firstName} ${request.handledBy.lastName}` : ""}`}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card space-y-3 p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="heading-display text-lg">What the customer wrote</h2>
              <StatusBadge value={request.status} />
            </div>
            <p className="whitespace-pre-line text-sm text-slate-700">{request.message}</p>
            {request.amount ? <p className="text-sm">Amount asked for: <b>{money(request.amount)}</b></p> : null}
          </section>

          <RequestResponder
            id={request.id}
            status={request.status}
            response={request.staffResponse ?? ""}
            type={request.type}
            canEdit={hasPrivilege(user, "orders:edit")}
          />
        </div>

        <aside className="space-y-4">
          <div className="card space-y-1 p-5 text-sm">
            <h2 className="heading-display mb-2 text-lg">Customer</h2>
            <p className="font-medium text-navy-900">{[request.customer.firstName, request.customer.lastName].filter(Boolean).join(" ")}</p>
            <p><a href={`mailto:${request.customer.email}`} className="underline">{request.customer.email}</a></p>
            {request.customer.phone ? <p><a href={`tel:${request.customer.phone}`} className="underline">{request.customer.phone}</a></p> : null}
            <Link href={`/customers/${request.customer.id}`} className="mt-2 inline-block font-medium text-navy-900 underline">Customer record</Link>
          </div>

          {order ? (
            <div className="card space-y-2 p-5 text-sm">
              <h2 className="heading-display text-lg">Booking</h2>
              <p className="flex items-center justify-between gap-2">
                <Link href={`/orders/${order.id}`} className="font-mono font-medium text-navy-900 underline">{order.reference}</Link>
                <StatusBadge value={order.status} />
              </p>
              <p className="text-slate-600">{humanize(order.division)} · {formatDate(order.createdAt)}</p>
              <p>Total <b>{money(order.total)}</b> · paid <b>{money(order.amountPaid)}</b></p>
              {order.payments.length > 0 ? (
                <ul className="divide-y divide-slate-100 rounded-xl bg-navy-50 px-3">
                  {order.payments.map((payment) => (
                    <li key={payment.id} className="py-2">
                      <p className="flex justify-between gap-2">
                        <span className="font-mono text-xs">{payment.reference}</span>
                        <StatusBadge value={payment.status} />
                      </p>
                      <p className="text-xs text-slate-600">
                        {money(payment.amount)} · {humanize(payment.method)}
                        {Number(payment.refundedAmount) > 0 ? ` · refunded ${money(payment.refundedAmount)}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="pt-1 text-xs text-slate-500">
                To cancel: open the order and set it to Cancelled. To refund: record the refund on the payment (Payments), after checking the
                supplier&apos;s conditions.
              </p>
              <Link href={`/orders/${order.id}`} className="btn-outline btn-sm w-full">Open the order</Link>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}
