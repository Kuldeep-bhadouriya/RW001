import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { createHangoutPlan, listOwnedHangoutPlans } from "@/lib/planner/plans";
import {
  GUEST_PLAN_COOKIE_NAME,
  GUEST_PLAN_TTL_SECONDS,
  resolveOrCreatePlanOwner,
  resolvePlanOwner,
} from "@/lib/planner/session";
import { validatePreferencesInput } from "@/lib/planner/validation";
import type { SaveHangoutPlanStopInput } from "@/types/planner";

function parseStopsInput(rawStops: unknown): SaveHangoutPlanStopInput[] | null {
  if (!Array.isArray(rawStops)) {
    return null;
  }

  const parsed: SaveHangoutPlanStopInput[] = [];
  for (const item of rawStops) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.placeId !== "string" || record.placeId.trim() === "") {
      continue;
    }

    parsed.push({
      placeId: record.placeId.trim(),
      suggestedRole:
        typeof record.suggestedRole === "string" &&
        record.suggestedRole.trim().length > 0
          ? record.suggestedRole.trim().slice(0, 80)
          : "Hangout stop",
      reason:
        typeof record.reason === "string" ? record.reason.trim().slice(0, 500) : "",
      score:
        typeof record.score === "number" && Number.isFinite(record.score)
          ? record.score
          : 0,
      distanceKm:
        typeof record.distanceKm === "number" &&
        Number.isFinite(record.distanceKm)
          ? record.distanceKm
          : null,
    });
  }

  return parsed;
}

export { parseStopsInput };

export async function GET() {
  try {
    const owner = await resolvePlanOwner();
    const plans = await listOwnedHangoutPlans(owner);
    return Response.json(
      {
        plans,
        isAuthenticated: owner.userId !== null,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to list saved hangout plans:", error);
    return Response.json(
      { error: "Unable to load saved plans right now." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;

  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const rawPrefs =
    body.preferences && typeof body.preferences === "object"
      ? (body.preferences as Record<string, unknown>)
      : null;
  if (!rawPrefs) {
    return Response.json(
      { error: "Plan preferences are required." },
      { status: 400 }
    );
  }

  const validatedPrefs = validatePreferencesInput(rawPrefs);
  if (!validatedPrefs.ok) {
    return Response.json({ error: validatedPrefs.error }, { status: 400 });
  }

  const stops = parseStopsInput(body.stops);
  if (!stops) {
    return Response.json(
      { error: "Plan stops must be an array." },
      { status: 400 }
    );
  }

  const citySlug =
    typeof body.citySlug === "string" && body.citySlug.trim().length > 0
      ? body.citySlug.trim().toLowerCase()
      : "gwalior";

  const title = typeof body.title === "string" ? body.title : undefined;

  try {
    const { owner, newGuestToken } = await resolveOrCreatePlanOwner();
    const plan = await createHangoutPlan(
      {
        title,
        citySlug,
        preferences: validatedPrefs.preferences,
        stops,
      },
      owner
    );

    if (newGuestToken) {
      const cookieStore = await cookies();
      cookieStore.set(GUEST_PLAN_COOKIE_NAME, newGuestToken, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: GUEST_PLAN_TTL_SECONDS,
        secure: process.env.NODE_ENV === "production",
      });
    }

    return Response.json(
      { plan },
      {
        status: 201,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to save hangout plan:", error);
    return Response.json(
      { error: "Unable to save your hangout plan right now." },
      { status: 503 }
    );
  }
}
