import type { Metadata } from "next";
import PageHeader, { ErrorNotice } from "@/components/PageHeader";
import { AddStoryForm, AdminStory, StoryAdminCard } from "@/components/SuccessStoryAdmin";
import { apiGet } from "@/lib/api";

export const metadata: Metadata = { title: "Visa success stories" };

// Customers' visa success stories: approve the ones they send, add stories
// for them, hide or delete. Shown on the website's Success stories page.
export default async function SuccessStoriesAdminPage() {
  const result = await apiGet<AdminStory[]>("/api/success-stories?all=true&pageSize=100");
  const waiting = result.ok ? result.data.filter((story) => story.status == "DRAFT") : [];
  const others = result.ok ? result.data.filter((story) => story.status != "DRAFT") : [];

  return (
    <>
      <PageHeader
        eyebrow="Website"
        title="Visa success stories"
        description="Customers who got their work visa with us share their story, photos and a short video from My account. Check each one and click Approve & publish. You can also add a story yourself, for example from photos the customer sent by WhatsApp."
        actions={
          result.ok ? (
            <span className="badge bg-white/15 text-white">
              {waiting.length} waiting · {others.filter((story) => story.status == "PUBLISHED").length} published
            </span>
          ) : undefined
        }
      />

      <section className="mb-10">
        <h2 className="mb-3 text-lg font-semibold text-navy-900">Add a story</h2>
        <AddStoryForm />
      </section>

      {!result.ok ? (
        <ErrorNotice message={result.message} />
      ) : (
        <>
          {waiting.length > 0 ? (
            <section className="mb-10">
              <h2 className="mb-3 text-lg font-semibold text-amber-800">Waiting for approval ({waiting.length})</h2>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {waiting.map((story) => (
                  <StoryAdminCard key={story.id} story={story} />
                ))}
              </ul>
            </section>
          ) : null}
          <section>
            <h2 className="mb-3 text-lg font-semibold text-navy-900">All stories</h2>
            {others.length == 0 ? (
              <p className="card px-6 py-10 text-center text-sm text-slate-500">No stories yet.</p>
            ) : (
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {others.map((story) => (
                  <StoryAdminCard key={story.id} story={story} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
