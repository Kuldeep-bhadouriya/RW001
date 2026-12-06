import { prisma } from "@/lib/prisma";
import type { MapPlace, PlaceDetails } from "@/types/place";

export const MAP_PLACE_SELECT = {
  id: true,
  slug: true,
  name: true,
  category: true,
  latitude: true,
  longitude: true,
  hasDiscount: true,
  discountPercent: true,
  discountLabel: true,
  discountValidUntil: true,
} as const;

export const PLACE_DETAILS_SELECT = {
  ...MAP_PLACE_SELECT,
  description: true,
  address: true,
  images: true,
  tags: true,
  estimatedPriceRange: true,
  openingHours: true,
  discountDetails: true,
  city: {
    select: {
      slug: true,
      name: true,
      state: true,
      country: true,
    },
  },
} as const;

export function serializeMapPlace<
  T extends Omit<MapPlace, "discountValidUntil"> & {
    discountValidUntil: Date | null;
  },
>(place: T): Omit<T, "discountValidUntil"> & { discountValidUntil: string | null } {
  return {
    ...place,
    discountValidUntil: place.discountValidUntil
      ? place.discountValidUntil.toISOString()
      : null,
  };
}

/**
 * Fetches active map places for a given city slug from PostgreSQL via Prisma.
 * Returns only the minimal fields required for map markers.
 */
export async function getMapPlaces(
  citySlug = "gwalior"
): Promise<MapPlace[]> {
  const normalizedSlug = citySlug.trim().toLowerCase();
  if (!normalizedSlug) {
    return [];
  }

  const places = await prisma.place.findMany({
    where: {
      city: {
        slug: normalizedSlug,
        isActive: true,
      },
    },
    select: MAP_PLACE_SELECT,
    orderBy: {
      name: "asc",
    },
  });

  return places.map(serializeMapPlace);
}

/**
 * Fetches all active places with full details for a city slug.
 * Shared by the Local Hangout Planner recommendation service.
 */
export async function getCityPlaces(
  citySlug = "gwalior"
): Promise<PlaceDetails[]> {
  const normalizedSlug = citySlug.trim().toLowerCase();
  if (!normalizedSlug) {
    return [];
  }

  const places = await prisma.place.findMany({
    where: {
      city: {
        slug: normalizedSlug,
        isActive: true,
      },
    },
    select: PLACE_DETAILS_SELECT,
    orderBy: {
      name: "asc",
    },
  });

  return places.map(serializeMapPlace);
}

/**
 * Fetches full details for a single place by ID.
 * Reusable by the Interactive City Map details panel and future Local Hangout Planner.
 */
export async function getPlaceById(id: string): Promise<PlaceDetails | null> {
  const trimmedId = id.trim();
  if (!trimmedId) {
    return null;
  }

  const place = await prisma.place.findUnique({
    where: { id: trimmedId },
    select: PLACE_DETAILS_SELECT,
  });

  return place ? serializeMapPlace(place) : null;
}
