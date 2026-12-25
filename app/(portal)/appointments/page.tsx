import type { Metadata } from "next";
import Link from "next/link";
import DataTable from "@/components/DataTable";
import FilterBar from "@/components/FilterBar";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import StatusBadge, { DivisionTag } from "@/components/StatusBadge";
import { apiGet, toQuery } from "@/lib/api";
import {
  APPOINTMENT_STATUS_LABELS,
  customerName,
  formatAppointmentTime,
  formatOfficeClock,
  humanize,
  MODE_LABELS,
} from "@/lib/format";
import { DIVISIONS } from "@/lib/nav";
import { Appointment } from "@/lib/types";

export const metadata: Metadata = { title: "Appointments" };

const STATUSES = ["REQUESTED", "CONFIRMED", "REJECTED", "COMPLETED", "CANCELLED", "NO_SHOW"];
const MODES = ["IN_PERSON", "PHONE", "VIDEO"];

// Opens on upcoming appointments, soonest first. "When: All dates" shows history.
export default async function AppointmentsPage({ searchParams }: PageProps<"/appointments">) {
  const params = await searchParams;
  const filters = { ...params, upcoming: params.upcoming ?? "true" };
  const result = await apiGet<Appointment[]>(
    `/api/appointments${toQuery(filters, ["search", "division", "status", "mode", "assignedTo", "upcoming", "pageNumber"])}`,
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Appointments"
        description="Office visits, phone and video calls booked by customers. New requests wait for an administrator; approved ones are added to the company Google Calendar."
        actions={
          <Link href="/appointments?status=REQUESTED" className="btn-gold">
            Pending approval
          </Link>
        }
      />
      <FilterBar
        basePath="/appointments"
        searchParams={filters}
        searchPlaceholder="Reference, subject, customer email"
        selects={[
          { name: "upcoming", label: "When", options: ["true"], labels: { true: "Upcoming" }, allLabel: "All dates" },
          { name: "division", label: "Division", options: DIVISIONS },
          { name: "status", label: "Status", options: STATUSES, labels: APPOINTMENT_STATUS_LABELS },
          { name: "mode", label: "Type", options: MODES, labels: MODE_LABELS },
          {
            name: "assignedTo",
            label: "Assigned to",
            options: ["me", "none"],
            labels: { me: "Me", none: "Unassigned" },
            allLabel: "Anyone",
          },
        ]}
      />
      {result.ok ? (
        <>
          <DataTable
            rows={result.data}
            empty="No appointments match these filters."
            columns={[
              {
                header: "When",
                className: "whitespace-nowrap",
                cell: (row) => (
                  <Link href={`/appointments/${row.id}`} className="group block">
                    <p className="font-medium text-navy-900 group-hover:underline">{formatAppointmentTime(row.startAt)}</p>
                    <p className="text-xs text-slate-500">until {formatOfficeClock(row.endAt)}</p>
                  </Link>
                ),
              },
              {
                header: "Reference",
                cell: (row) => (
                  <Link href={`/appointments/${row.id}`} className="font-medium text-navy-900 hover:underline">
                    {row.reference}
                  </Link>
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
              {
                header: "Subject",
                cell: (row) => (
                  <>
                    <p>{row.subject}</p>
                    <p className="text-xs text-slate-500">{MODE_LABELS[row.mode] ?? humanize(row.mode)}</p>
                  </>
                ),
              },
              { header: "Division", cell: (row) => <DivisionTag division={row.division} /> },
              {
                header: "Status",
                cell: (row) => (
                  <Link href={`/appointments/${row.id}`} className="hover:underline">
                    <StatusBadge value={row.status} label={APPOINTMENT_STATUS_LABELS[row.status]} />
                  </Link>
                ),
              },
              { header: "Google Calendar", cell: (row) => <CalendarState appointment={row} /> },
              {
                header: "Open",
                cell: (row) => (
                  <Link
                    href={`/appointments/${row.id}`}
                    className={`${row.status == "REQUESTED" ? "btn-gold" : "btn-outline"} btn-sm whitespace-nowrap`}
                  >
                    {row.status == "REQUESTED" ? "Review" : "View"}
                  </Link>
                ),
              },
              {
                header: "Assigned to",
                cell: (row) =>
                  row.assignedTo ? `${row.assignedTo.firstName} ${row.assignedTo.lastName}` : (
                    <span className="text-slate-400">Unassigned</span>
                  ),
              },
            ]}
          />
          <Pagination pagination={result.pagination} basePath="/appointments" searchParams={filters} />
        </>
      ) : (
        <ErrorNotice message={result.message} />
      )}
    </>
  );
}

// Is the appointment in the company calendar? The error is on the detail page too.
function CalendarState({ appointment }: { appointment: Appointment }) {
  if (appointment.calendarError) {
    return (
      <span title={appointment.calendarError} className="text-sm font-medium text-red-700">
        Sync failed
      </span>
    );
  }
  if (appointment.googleEventId) {
    return <span className="text-sm text-green-800">✓ Synced</span>;
  }
  return (
    <span className="text-sm text-slate-400">
      {appointment.status == "CONFIRMED" ? "Not synced" : appointment.status == "REQUESTED" ? "After approval" : "-"}
    </span>
  );
}
