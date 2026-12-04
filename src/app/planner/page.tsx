import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { HangoutPlanner } from "@/components/planner/HangoutPlanner";

export const metadata: Metadata = {
  title: "Hangout Planner — Gwalior Experiences",
  description:
    "Choose your mood, budget, and companions to configure a local hangout in Gwalior.",
};

export default function HangoutPlannerPage() {
  return (
    <PageContainer
      badge="Gwalior, Madhya Pradesh"
      title="Local Hangout Planner"
      description="Set your mood, budget, and who you are going with to shape your Gwalior hangout."
    >
      <HangoutPlanner />
    </PageContainer>
  );
}
