import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ComplianceChecklist from "@/components/ComplianceChecklist";
import PageHeader from "@/components/PageHeader";
import { apiFetch } from "@/lib/api";
import { COMPLIANCE_KEY, ComplianceRecord } from "@/lib/compliance";
import { requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Compliance checklist" };

// Administrators: registrations, licences and agreements the business may
// need, with the real status of each. Kept as a hidden (draft) content block,
// so it never appears on the website.
export default async function CompliancePage() {
  const user = await requireStaff();
  if (user.role != "ADMIN") {
    redirect("/");
  }
  const { ok, body } = await apiFetch(`/api/content/${COMPLIANCE_KEY}`);
  const saved: Record<string, ComplianceRecord> = ok && body.data?.body?.items ? body.data.body.items : {};

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Registration, licence & compliance checklist"
        description="What a travel agency (and the other divisions) may need: company and tax registration, SLTDA, IATA, SLBFE, supplier agreements, payment gateway approval and data protection. Record the real status of each item after checking it - the website never claims a licence that is not recorded here and verified."
      />
      <ComplianceChecklist saved={saved} />
    </>
  );
}
