import type { PlaceCategory, PriceRange } from "@/generated/prisma/enums";

export type { PlaceCategory, PriceRange };

/** Minimal place projection needed to render clickable markers on the City Map. */
export interface MapPlace {
  id: string;
  slug: string;
  name: string;
  category: PlaceCategory;
  latitude: number;
  longitude: number;
}

/** Full place details shared across the City Map and future Local Hangout Planner. */
export interface PlaceDetails extends MapPlace {
  description: string | null;
  address: string;
  images: string[];
  tags: string[];
  estimatedPriceRange: PriceRange | null;
  openingHours: unknown;
  city: {
    slug: string;
    name: string;
    state: string;
    country: string;
  };
}
