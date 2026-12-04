import {
  BUDGET_OPTIONS,
  COMPANION_OPTIONS,
  DISTANCE_RANGE_OPTIONS,
  MOOD_OPTIONS,
} from "@/lib/planner/options";
import type {
  CompleteHangoutPreferences,
  HangoutBudget,
  HangoutCompanions,
  HangoutDistanceRange,
  HangoutMood,
  StartingLocation,
} from "@/types/planner";

const VALID_MOODS = new Set<string>(MOOD_OPTIONS.map((o) => o.value));
const VALID_BUDGETS = new Set<string>(BUDGET_OPTIONS.map((o) => o.value));
const VALID_COMPANIONS = new Set<string>(COMPANION_OPTIONS.map((o) => o.value));
const VALID_DISTANCE_RANGES = new Set<string>(
  DISTANCE_RANGE_OPTIONS.map((o) => o.value)
);

export function parseStartingLocation(raw: unknown): StartingLocation | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const label =
    typeof record.label === "string" && record.label.trim().length > 0
      ? record.label.trim()
      : "Selected starting point";

  const latitude =
    typeof record.latitude === "number" && Number.isFinite(record.latitude)
      ? record.latitude
      : null;
  const longitude =
    typeof record.longitude === "number" && Number.isFinite(record.longitude)
      ? record.longitude
      : null;
  const source = record.source === "browser" ? "browser" : "place";

  return { label, latitude, longitude, source };
}

export function validatePreferencesInput(
  raw: Record<string, unknown>
):
  | { ok: true; preferences: CompleteHangoutPreferences }
  | { ok: false; error: string } {
  if (typeof raw.mood !== "string" || !VALID_MOODS.has(raw.mood)) {
    return { ok: false, error: "Please select a valid mood preference." };
  }

  if (typeof raw.budget !== "string" || !VALID_BUDGETS.has(raw.budget)) {
    return { ok: false, error: "Please select a valid budget preference." };
  }

  if (
    typeof raw.companions !== "string" ||
    !VALID_COMPANIONS.has(raw.companions)
  ) {
    return { ok: false, error: "Please select a valid companions preference." };
  }

  const distanceRange: HangoutDistanceRange =
    typeof raw.distanceRange === "string" &&
    VALID_DISTANCE_RANGES.has(raw.distanceRange)
      ? (raw.distanceRange as HangoutDistanceRange)
      : "any";

  return {
    ok: true,
    preferences: {
      mood: raw.mood as HangoutMood,
      budget: raw.budget as HangoutBudget,
      companions: raw.companions as HangoutCompanions,
      distanceRange,
      startingLocation: parseStartingLocation(raw.startingLocation),
    },
  };
}

export function isValidMood(value: string): value is HangoutMood {
  return VALID_MOODS.has(value);
}

export function isValidBudget(value: string): value is HangoutBudget {
  return VALID_BUDGETS.has(value);
}

export function isValidCompanions(value: string): value is HangoutCompanions {
  return VALID_COMPANIONS.has(value);
}

export function isValidDistanceRange(
  value: string
): value is HangoutDistanceRange {
  return VALID_DISTANCE_RANGES.has(value);
}
