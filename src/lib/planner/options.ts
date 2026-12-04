import type {
  HangoutBudget,
  HangoutCompanions,
  HangoutDistanceRange,
  HangoutMood,
  HangoutPreferences,
  PreferenceOption,
} from "@/types/planner";

/** Default preference state before the user configures the planner. */
export const INITIAL_HANGOUT_PREFERENCES: HangoutPreferences = {
  mood: null,
  budget: null,
  companions: null,
  distanceRange: "any",
  startingLocation: null,
};

export const MOOD_OPTIONS: readonly PreferenceOption<HangoutMood>[] = [
  {
    value: "chill",
    label: "Chill",
    description: "Laid-back spots, slow conversations, and easygoing pacing.",
  },
  {
    value: "adventure",
    label: "Adventure",
    description: "Active outings, scenic climbs, and memorable challenges.",
  },
  {
    value: "foodie",
    label: "Foodie",
    description: "Local flavours, street eats, cafes, and standout dining.",
  },
  {
    value: "romantic",
    label: "Romantic",
    description: "Intimate settings, golden-hour views, and cozy corners.",
  },
  {
    value: "exploring",
    label: "Exploring",
    description: "Heritage walks, neighborhoods, and lesser-known gems.",
  },
  {
    value: "entertainment",
    label: "Entertainment",
    description: "Shows, games, events, and lively evening energy.",
  },
];

export const BUDGET_OPTIONS: readonly PreferenceOption<HangoutBudget>[] = [
  {
    value: "budget-friendly",
    label: "Budget-friendly",
    description: "Free stops, street snacks, and low-spend local favorites.",
  },
  {
    value: "moderate",
    label: "Moderate",
    description: "Comfortable sit-down spots and balanced activity costs.",
  },
  {
    value: "premium",
    label: "Premium",
    description: "Elevated dining, curated experiences, and splurge picks.",
  },
];

export const COMPANION_OPTIONS: readonly PreferenceOption<HangoutCompanions>[] =
  [
    {
      value: "solo",
      label: "Solo",
      description: "Flexible stops tailored for unhurried personal time.",
    },
    {
      value: "friends",
      label: "Friends",
      description: "Social spots suited for group hangouts and catch-ups.",
    },
    {
      value: "partner",
      label: "Partner",
      description: "Thoughtful two-person experiences and shared moments.",
    },
    {
      value: "family",
      label: "Family",
      description: "Welcoming places comfortable across all age groups.",
    },
  ];

export const DISTANCE_RANGE_OPTIONS: readonly PreferenceOption<HangoutDistanceRange>[] =
  [
    {
      value: "nearby",
      label: "Within 3 km",
      description: "Close-by neighborhoods and quick local hops.",
    },
    {
      value: "medium",
      label: "Within 8 km",
      description: "Short rides across central Gwalior districts.",
    },
    {
      value: "extended",
      label: "Within 20 km",
      description: "City-wide outings including scenic outer spots.",
    },
    {
      value: "any",
      label: "Any distance",
      description: "Prioritize closer spots when available without a strict limit.",
    },
  ];

/** Maximum straight-line distance in km per preferred distance range, or null when unbounded. */
export const DISTANCE_RANGE_MAX_KM: Record<HangoutDistanceRange, number | null> =
  {
    nearby: 3,
    medium: 8,
    extended: 20,
    any: null,
  };
