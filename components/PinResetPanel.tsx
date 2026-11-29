import ConfirmAction from "@/components/ConfirmAction";
import { apiGet } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

type PinDevice = { id: string; label: string | null; createdAt: string; lastUsedAt: string | null; failedAttempts: number };

// Users > a user: devices with PIN sign-in, and Reset PIN (forgotten PIN, lost device)
export default async function PinResetPanel({ userId, canEdit }: { userId: string; canEdit: boolean }) {
  const result = await apiGet<PinDevice[]>(`/api/users/${encodeURIComponent(userId)}/pin`);
  if (!result.ok) {
    return null;
  }
  const devices = result.data;
  return (
    <section className="card mt-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="heading-display text-xl">PIN sign-in</h2>
          <p className="mt-1 text-sm text-slate-600">
            {devices.length == 0
              ? "No PIN set up. The user can turn it on under PIN sign-in after signing in."
              : `PIN sign-in is on for ${devices.length} device${devices.length == 1 ? "" : "s"}.`}
          </p>
        </div>
        {canEdit && devices.length > 0 ? (
          <ConfirmAction
            label="Reset PIN"
            title="Reset this user's PIN?"
            message="PIN sign-in is switched off on all their devices. They sign in with email and password, then choose a new PIN."
            method="DELETE"
            path={`/api/users/${userId}/pin`}
          />
        ) : null}
      </div>
      {devices.length > 0 ? (
        <ul className="mt-4 divide-y divide-slate-100 text-sm">
          {devices.map((device) => (
            <li key={device.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-medium text-navy-900">{device.label || "Device"}</span>
              <span className="text-slate-500">
                set up {formatDateTime(device.createdAt)} · last used {formatDateTime(device.lastUsedAt) || "never"}
                {device.failedAttempts > 0 ? ` · ${device.failedAttempts} wrong tries` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
