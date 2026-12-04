import type { NextRequest } from "next/server";
import { generateHangoutPlan } from "@/lib/planner/recommendations";
import { validatePreferencesInput } from "@/lib/planner/validation";

interface RecommendationRequestBody {
  citySlug?: unknown;
  targetCount?: unknown;
  variation?: unknown;
  excludePlaceIds?: unknown;
  [key: string]: unknown;
}

export async function POST(request: NextRequest) {
  let body: RecommendationRequestBody;

  try {
    body = (await request.json()) as RecommendationRequestBody;
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = validatePreferencesInput(body);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: 400 });
  }

  const citySlug =
    typeof body.citySlug === "string" && body.citySlug.trim().length > 0
      ? body.citySlug.trim().toLowerCase()
      : "gwalior";

  const targetCount =
    typeof body.targetCount === "number" && Number.isFinite(body.targetCount)
      ? Math.trunc(body.targetCount)
      : undefined;

  const variation =
    typeof body.variation === "number" && Number.isFinite(body.variation)
      ? Math.trunc(body.variation)
      : 0;

  const excludePlaceIds = Array.isArray(body.excludePlaceIds)
    ? body.excludePlaceIds.filter(
        (id): id is string => typeof id === "string" && id.trim().length > 0
      )
    : [];

  try {
    const plan = await generateHangoutPlan({
      citySlug,
      mood: validated.preferences.mood,
      budget: validated.preferences.budget,
      companions: validated.preferences.companions,
      distanceRange: validated.preferences.distanceRange,
      startingLocation: validated.preferences.startingLocation,
      targetCount,
      variation,
      excludePlaceIds,
    });

    return Response.json(plan, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to generate hangout plan:", error);
    return Response.json(
      { error: "Unable to generate hangout recommendations right now." },
      { status: 503 }
    );
  }
}
