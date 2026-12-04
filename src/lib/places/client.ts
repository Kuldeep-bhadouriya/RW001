import type { MapPlace } from "@/types/place";

/** Fetches map marker places for a city from the `/api/places` endpoint. */
export async function fetchMapPlaces(
  citySlug: string,
  signal?: AbortSignal
): Promise<MapPlace[]> {
  const response = await fetch(
    `/api/places?city=${encodeURIComponent(citySlug)}`,
    {
      cache: "no-store",
      signal,
    }
  );

  const payload = (await response.json().catch(() => null)) as {
    places?: MapPlace[];
    error?: string;
  } | null;

  if (!response.ok) {
    throw new Error(payload?.error ?? "Unable to load places right now.");
  }

  return Array.isArray(payload?.places) ? payload.places : [];
}
