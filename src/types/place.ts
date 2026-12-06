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
  hasDiscount: boolean;
  discountPercent: number | null;
  discountLabel: string | null;
  discountValidUntil: string | null;
}

/** Full place details shared across the City Map and future Local Hangout Planner. */
export interface PlaceDetails extends MapPlace {
  description: string | null;
  address: string;
  images: string[];
  tags: string[];
  estimatedPriceRange: PriceRange | null;
  openingHours: unknown;
  discountDetails: string | null;
  city: {
    slug: string;
    name: string;
    state: string;
    country: string;
  };
}
