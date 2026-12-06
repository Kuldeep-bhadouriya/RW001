import type { MapPlace } from "@/types/place";

type DiscountPlaceInput = Pick<
  MapPlace,
  "hasDiscount" | "discountPercent" | "discountLabel" | "discountValidUntil"
> & {
  discountDetails?: string | null;
};

/**
 * Returns true when a place has an active, non-expired discount.
 */
export function hasActiveDiscount(
  place: Pick<DiscountPlaceInput, "hasDiscount" | "discountValidUntil">,
  now: Date = new Date()
): boolean {
  if (!place.hasDiscount) {
    return false;
  }
  if (!place.discountValidUntil) {
    return true;
  }

  const expiry = new Date(place.discountValidUntil);
  if (Number.isNaN(expiry.getTime())) {
    return true;
  }
  return expiry.getTime() > now.getTime();
}

/**
 * Resolves a short badge label (for example "20% OFF" or "DEAL") for active discounts.
 */
export function getDiscountBadgeLabel(
  place: DiscountPlaceInput,
  now: Date = new Date()
): string | null {
  if (!hasActiveDiscount(place, now)) {
    return null;
  }

  const customLabel = place.discountLabel?.trim();
  if (customLabel) {
    return customLabel;
  }

  if (
    typeof place.discountPercent === "number" &&
    Number.isFinite(place.discountPercent) &&
    place.discountPercent > 0
  ) {
    return `${Math.round(place.discountPercent)}% OFF`;
  }

  return "DEAL";
}

/**
 * Formats an optional discount expiry timestamp for display, or returns null when absent.
 */
export function formatDiscountValidUntil(
  discountValidUntil: string | null | undefined
): string | null {
  if (!discountValidUntil) {
    return null;
  }

  const parsed = new Date(discountValidUntil);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}
