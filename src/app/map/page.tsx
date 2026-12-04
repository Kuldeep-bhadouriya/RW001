import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/PageContainer";
import { CityMapExplorer } from "@/components/map/CityMapExplorer";

export const metadata: Metadata = {
  title: "City Map — Gwalior Experiences",
  description:
    "Search, filter, and explore places across Gwalior, Madhya Pradesh on an interactive city map.",
};

export default function CityMapPage() {
  return (
    <PageContainer
      badge="Gwalior, Madhya Pradesh"
      title="Interactive City Map"
      description="Search places by name, filter by category, and click markers to explore Gwalior."
    >
      <CityMapExplorer />
    </PageContainer>
  );
}
