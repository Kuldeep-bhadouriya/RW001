import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";

export const metadata: Metadata = {
  title: "Hangout Planner — Gwalior Experiences",
  description:
    "Local Hangout Planner for organizing real-life outings in Gwalior (coming soon).",
};

export default function HangoutPlannerPage() {
  return (
    <PageContainer
      badge="Coming Soon"
      title="Local Hangout Planner"
      description="This space will host tools to plan and organize real-life hangouts across Gwalior."
    >
      <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="max-w-md space-y-2">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Hangout planner placeholder
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Plan creation, itinerary stops, and hangout workflows will be added
            in a future step.
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
