import type {
  CompleteHangoutPreferences,
  HangoutPlanResult,
  RecommendedStop,
  SaveHangoutPlanPayload,
  SaveHangoutPlanStopInput,
  SavedHangoutPlan,
} from "@/types/planner";

export interface FetchHangoutPlanParams extends CompleteHangoutPreferences {
  citySlug?: string;
  targetCount?: number;
  variation?: number;
  excludePlaceIds?: string[];
  signal?: AbortSignal;
}

/**
 * Requests a generated hangout plan from `/api/planner/recommendations`.
 */
export async function fetchHangoutPlan({
  citySlug = "gwalior",
  mood,
  budget,
  companions,
  distanceRange,
  startingLocation,
  targetCount,
  variation = 0,
  excludePlaceIds = [],
  signal,
}: FetchHangoutPlanParams): Promise<HangoutPlanResult> {
  const response = await fetch("/api/planner/recommendations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      citySlug,
      mood,
      budget,
      companions,
      distanceRange,
      startingLocation,
      targetCount,
      variation,
      excludePlaceIds,
    }),
    cache: "no-store",
    signal,
  });

  const payload = (await response.json().catch(() => null)) as
    | (HangoutPlanResult & { error?: string })
    | { error?: string }
    | null;

  if (!response.ok) {
    throw new Error(
      payload && "error" in payload && payload.error
        ? payload.error
        : "Unable to generate hangout plan right now."
    );
  }

  return payload as HangoutPlanResult;
}

export function toSavePlanStops(
  stops: RecommendedStop[]
): SaveHangoutPlanStopInput[] {
  return stops.map((stop) => ({
    placeId: stop.place.id,
    suggestedRole: stop.suggestedRole,
    reason: stop.reason,
    score: stop.score,
    distanceKm: stop.distanceKm,
  }));
}

export async function fetchSavedHangoutPlans(
  signal?: AbortSignal
): Promise<{ plans: SavedHangoutPlan[]; isAuthenticated: boolean }> {
  const response = await fetch("/api/planner/plans", {
    cache: "no-store",
    signal,
  });

  const payload = (await response.json().catch(() => null)) as {
    plans?: SavedHangoutPlan[];
    isAuthenticated?: boolean;
    error?: string;
  } | null;

  if (!response.ok) {
    throw new Error(
      payload?.error ?? "Unable to load saved plans right now."
    );
  }

  return {
    plans: Array.isArray(payload?.plans) ? payload.plans : [],
    isAuthenticated: Boolean(payload?.isAuthenticated),
  };
}

export async function createSavedHangoutPlan(
  body: SaveHangoutPlanPayload,
  signal?: AbortSignal
): Promise<SavedHangoutPlan> {
  const response = await fetch("/api/planner/plans", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal,
  });

  const payload = (await response.json().catch(() => null)) as {
    plan?: SavedHangoutPlan;
    error?: string;
  } | null;

  if (!response.ok || !payload?.plan) {
    throw new Error(
      payload?.error ?? "Unable to save your hangout plan right now."
    );
  }

  return payload.plan;
}

export async function updateSavedHangoutPlan(
  planId: string,
  body: SaveHangoutPlanPayload,
  signal?: AbortSignal
): Promise<SavedHangoutPlan> {
  const response = await fetch(
    `/api/planner/plans/${encodeURIComponent(planId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal,
    }
  );

  const payload = (await response.json().catch(() => null)) as {
    plan?: SavedHangoutPlan;
    error?: string;
  } | null;

  if (!response.ok || !payload?.plan) {
    throw new Error(
      payload?.error ?? "Unable to update this hangout plan right now."
    );
  }

  return payload.plan;
}

export async function deleteSavedHangoutPlan(
  planId: string,
  signal?: AbortSignal
): Promise<void> {
  const response = await fetch(
    `/api/planner/plans/${encodeURIComponent(planId)}`,
    {
      method: "DELETE",
      cache: "no-store",
      signal,
    }
  );

  const payload = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;

  if (!response.ok) {
    throw new Error(
      payload?.error ?? "Unable to delete this hangout plan right now."
    );
  }
}
