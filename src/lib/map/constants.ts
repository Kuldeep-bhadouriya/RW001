/** Geographic center of Gwalior, Madhya Pradesh, India ([longitude, latitude]). */
export const GWALIOR_CENTER: [number, number] = [78.1828, 26.2183];

export const GWALIOR_MAP_DEFAULTS = {
  center: GWALIOR_CENTER,
  zoom: 12.5,
  minZoom: 4,
  maxZoom: 18,
  styleUrl: "https://tiles.openfreemap.org/styles/liberty",
} as const;
