import type { PriceRange } from "@/types/place";

const PRICE_RANGE_LABELS: Record<PriceRange, string> = {
  FREE: "Free",
  BUDGET: "Budget (₹)",
  MODERATE: "Moderate (₹₹)",
  EXPENSIVE: "Premium (₹₹₹)",
};

export function formatPriceRange(
  priceRange: PriceRange | null | undefined
): string | null {
  if (!priceRange) return null;
  return PRICE_RANGE_LABELS[priceRange] ?? null;
}

export interface FormattedOpeningHoursEntry {
  day: string;
  hours: string;
}

/**
 * Normalizes flexible `openingHours` JSON into readable rows, or returns null when absent.
 */
export function formatOpeningHours(
  openingHours: unknown
): FormattedOpeningHoursEntry[] | string | null {
  if (openingHours === null || openingHours === undefined) {
    return null;
  }

  if (typeof openingHours === "string") {
    const trimmed = openingHours.trim();
    return trimmed ? trimmed : null;
  }

  if (typeof openingHours === "object" && !Array.isArray(openingHours)) {
    const entries = Object.entries(openingHours as Record<string, unknown>)
      .filter(
        ([, value]) => typeof value === "string" && value.trim().length > 0
      )
      .map(([day, value]) => ({
        day: day.charAt(0).toUpperCase() + day.slice(1),
        hours: String(value).trim(),
      }));

    return entries.length > 0 ? entries : null;
  }

  return null;
}

export function formatCoordinates(latitude: number, longitude: number): string {
  const latDir = latitude >= 0 ? "N" : "S";
  const lngDir = longitude >= 0 ? "E" : "W";
  return `${Math.abs(latitude).toFixed(4)}° ${latDir}, ${Math.abs(
    longitude
  ).toFixed(4)}° ${lngDir}`;
}
