import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import WebsiteSwitch from "@/components/WebsiteSwitch";
import { apiFetch } from "@/lib/api";
import { hasPrivilege, requireStaff } from "@/lib/session";

export const metadata: Metadata = { title: "Show / hide on website" };

// Show or hide small parts of the public website. Each switch is a site
// content block: Published = shown, Draft = hidden from visitors.
export default async function WebsiteSwitchesPage() {
  const user = await requireStaff();
  if (!hasPrivilege(user, "content:edit")) {
    redirect("/");
  }
  const previous = await apiFetch("/api/content/footer.previous-site");
  const block = previous.ok ? previous.body.data : null;

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Show / hide on website"
        description="Switch parts of the public website on or off. Hidden parts disappear from the website at once and can be shown again any time."
      />
      {/* one block per section of the website; add new switches under their section */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">Footer — bottom of every page</h2>
        <WebsiteSwitch
          contentKey="footer.previous-site"
          title="Link to our previous website"
          description="A small link at the bottom of every page: “Our previous website: gazellekey.com ↗”. Hide it when management no longer wants visitors to go to the old site."
          shown={block?.status == "PUBLISHED"}
          url={typeof block?.body?.url == "string" ? block.body.url : "https://gazellekey.com/"}
          urlLabel="Address of the previous website"
        />
      </div>
    </>
  );
}
