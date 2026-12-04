import { prisma } from "@/lib/prisma";
import type { MapPlace, PlaceDetails } from "@/types/place";

export const PLACE_DETAILS_SELECT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  category: true,
  address: true,
  latitude: true,
  longitude: true,
  images: true,
  tags: true,
  estimatedPriceRange: true,
  openingHours: true,
  city: {
    select: {
      slug: true,
      name: true,
      state: true,
      country: true,
    },
  },
} as const;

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

  return prisma.place.findMany({
    where: {
      city: {
        slug: normalizedSlug,
        isActive: true,
      },
    },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      latitude: true,
      longitude: true,
    },
    orderBy: {
      name: "asc",
    },
  });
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

  return prisma.place.findMany({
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

  return prisma.place.findUnique({
    where: { id: trimmedId },
    select: PLACE_DETAILS_SELECT,
  });
}
