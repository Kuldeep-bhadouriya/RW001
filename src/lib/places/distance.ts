export interface CoordinatePoint {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
}

export interface ValidCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Type guard verifying finite geographic coordinates within WGS84 bounds.
 */
export function hasValidCoordinates(
  point: CoordinatePoint | null | undefined
): point is ValidCoordinates {
  if (!point) return false;
  const { latitude, longitude } = point;

  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Calculates approximate straight-line (Haversine) distance in kilometers,
 * or returns null when either endpoint is missing valid coordinates.
 */
export function calculateApproximateDistanceKm(
  from: CoordinatePoint | null | undefined,
  to: CoordinatePoint | null | undefined
): number | null {
  if (!hasValidCoordinates(from) || !hasValidCoordinates(to)) {
    return null;
  }

  const toRadians = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;

  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Formats an approximate straight-line distance for display.
 */
export function formatApproximateDistance(
  distanceKm: number | null | undefined
): string | null {
  if (typeof distanceKm !== "number" || !Number.isFinite(distanceKm) || distanceKm < 0) {
    return null;
  }

  if (distanceKm < 0.1) {
    return "< 100 m";
  }

  if (distanceKm < 1) {
    const meters = Math.round((distanceKm * 1000) / 50) * 50;
    return `~${meters} m`;
  }

  const roundedKm =
    distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm).toString();
  return `~${roundedKm} km`;
}
