import type { PlaceDetails } from "@/types/place";

/** Supported hangout mood selections. */
export type HangoutMood =
  | "chill"
  | "adventure"
  | "foodie"
  | "romantic"
  | "exploring"
  | "entertainment";

/** Supported hangout budget tiers. */
export type HangoutBudget = "budget-friendly" | "moderate" | "premium";

/** Supported hangout companion types. */
export type HangoutCompanions = "solo" | "friends" | "partner" | "family";

/** Preferred approximate distance radius from the user's starting location. */
export type HangoutDistanceRange = "any" | "nearby" | "medium" | "extended";

/** User-selected starting location used for approximate distance ranking. */
export interface StartingLocation {
  label: string;
  latitude: number | null;
  longitude: number | null;
  source: "browser" | "place";
}

/** Client-side preference state collected by the Local Hangout Planner. */
export interface HangoutPreferences {
  mood: HangoutMood | null;
  budget: HangoutBudget | null;
  companions: HangoutCompanions | null;
  distanceRange: HangoutDistanceRange;
  startingLocation: StartingLocation | null;
}

/** Validated core preference set required to generate recommendations. */
export interface CompleteHangoutPreferences {
  mood: HangoutMood;
  budget: HangoutBudget;
  companions: HangoutCompanions;
  distanceRange: HangoutDistanceRange;
  startingLocation: StartingLocation | null;
}

/** Metadata describing a single selectable preference option. */
export interface PreferenceOption<T extends string> {
  value: T;
  label: string;
  description: string;
}

/** Coverage status indicating whether enough suitable places were found. */
export type PlanCoverageStatus = "complete" | "partial" | "insufficient";

/** Single place stop inside a generated hangout plan. */
export interface RecommendedStop {
  place: PlaceDetails;
  /** Brief explanation of why this place matches the selected preferences. */
  reason: string;
  /** Suggested itinerary role for this stop in sequence. */
  suggestedRole: string;
  /** Internal relevance score used for ranking. */
  score: number;
  /** Approximate straight-line distance in km from the starting location, or null if unavailable. */
  distanceKm: number | null;
}

/** Response returned by the recommendation service. */
export interface HangoutPlanResult {
  citySlug: string;
  stops: RecommendedStop[];
  status: PlanCoverageStatus;
  requestedCount: number;
  totalCandidatesEvaluated: number;
  suitableCount: number;
  startingLocation: StartingLocation | null;
  distanceRange: HangoutDistanceRange;
  notice: string | null;
  generatedAt: string;
}

/** Input shape for a single ordered stop when saving a hangout plan. */
export interface SaveHangoutPlanStopInput {
  placeId: string;
  suggestedRole: string;
  reason: string;
  score: number;
  distanceKm: number | null;
}

/** Input payload to create or update a persisted hangout plan. */
export interface SaveHangoutPlanPayload {
  title?: string;
  citySlug?: string;
  preferences: CompleteHangoutPreferences;
  stops: SaveHangoutPlanStopInput[];
}

/** Persisted hangout plan retrieved from PostgreSQL via Prisma. */
export interface SavedHangoutPlan {
  id: string;
  title: string;
  citySlug: string;
  isTemporary: boolean;
  expiresAt: string | null;
  preferences: CompleteHangoutPreferences;
  stops: RecommendedStop[];
  createdAt: string;
  updatedAt: string;
}
