import type { PlaceCategory } from "@/types/place";

export interface CategoryMarkerStyle {
  label: string;
  bgClass: string;
  ringClass: string;
  badgeClass: string;
  /** SVG inner paths on a 24x24 viewBox */
  iconPaths: string;
}

export const CATEGORY_MARKER_STYLES: Record<
  PlaceCategory,
  CategoryMarkerStyle
> = {
  HERITAGE: {
    label: "Heritage",
    bgClass: "bg-amber-600",
    ringClass: "ring-amber-300",
    badgeClass:
      "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300",
    iconPaths:
      '<path d="M3 21h18M5 21V9l2-2V4h2v2h2V4h2v2h2V4h2v3l2 2v12M9 21v-5a3 3 0 0 1 6 0v5" />',
  },
  CULTURE: {
    label: "Culture",
    bgClass: "bg-violet-600",
    ringClass: "ring-violet-300",
    badgeClass:
      "bg-violet-100 text-violet-900 dark:bg-violet-950/70 dark:text-violet-300",
    iconPaths:
      '<path d="M3 21h18M4 10h16M12 3 3 10h18L12 3ZM6 10v8M10 10v8M14 10v8M18 10v8" />',
  },
  CAFE: {
    label: "Cafe",
    bgClass: "bg-rose-600",
    ringClass: "ring-rose-300",
    badgeClass:
      "bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-300",
    iconPaths:
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8Zm3-5v2m4-2v2m4-2v2" />',
  },
  RESTAURANT: {
    label: "Restaurant",
    bgClass: "bg-orange-600",
    ringClass: "ring-orange-300",
    badgeClass:
      "bg-orange-100 text-orange-900 dark:bg-orange-950/70 dark:text-orange-300",
    iconPaths:
      '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />',
  },
  STREET_FOOD: {
    label: "Food Spot",
    bgClass: "bg-red-600",
    ringClass: "ring-red-300",
    badgeClass:
      "bg-red-100 text-red-900 dark:bg-red-950/70 dark:text-red-300",
    iconPaths:
      '<path d="M12 3a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9ZM3 15h18M5 19h14" />',
  },
  PARK: {
    label: "Park",
    bgClass: "bg-emerald-600",
    ringClass: "ring-emerald-300",
    badgeClass:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300",
    iconPaths:
      '<path d="M12 22v-7M8 15c-2.5 0-4-1.8-4-4 0-1.9 1.3-3.5 3-3.9A5 5 0 0 1 17 7.1c1.7.4 3 2 3 3.9 0 2.2-1.5 4-4 4H8Z" />',
  },
  VIEWPOINT: {
    label: "Viewpoint",
    bgClass: "bg-sky-600",
    ringClass: "ring-sky-300",
    badgeClass:
      "bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300",
    iconPaths:
      '<path d="m8 3 4 8 5-5 5 15H2L8 3Z" />',
  },
  SHOPPING: {
    label: "Market",
    bgClass: "bg-indigo-600",
    ringClass: "ring-indigo-300",
    badgeClass:
      "bg-indigo-100 text-indigo-900 dark:bg-indigo-950/70 dark:text-indigo-300",
    iconPaths:
      '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6ZM3 6h18M16 10a4 4 0 0 1-8 0" />',
  },
  ENTERTAINMENT: {
    label: "Entertainment",
    bgClass: "bg-pink-600",
    ringClass: "ring-pink-300",
    badgeClass:
      "bg-pink-100 text-pink-900 dark:bg-pink-950/70 dark:text-pink-300",
    iconPaths:
      '<path d="m12 3 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.3 7.2 17.9l.9-5.4L4.2 8.7l5.4-.8L12 3Z" />',
  },
  OTHER: {
    label: "Place",
    bgClass: "bg-zinc-700",
    ringClass: "ring-zinc-300",
    badgeClass:
      "bg-zinc-200 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-200",
    iconPaths:
      '<path d="M12 21s-6-5.7-6-11a6 6 0 1 1 12 0c0 5.3-6 11-6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />',
  },
};

export function getCategoryMarkerStyle(
  category: PlaceCategory
): CategoryMarkerStyle {
  return CATEGORY_MARKER_STYLES[category] ?? CATEGORY_MARKER_STYLES.OTHER;
}
