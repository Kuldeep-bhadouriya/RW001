import type { NextRequest } from "next/server";
import { parseStopsInput } from "@/app/api/planner/plans/route";
import {
  deleteOwnedHangoutPlan,
  getOwnedHangoutPlanById,
  updateOwnedHangoutPlan,
} from "@/lib/planner/plans";
import { resolvePlanOwner } from "@/lib/planner/session";
import { validatePreferencesInput } from "@/lib/planner/validation";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const owner = await resolvePlanOwner();
    const plan = await getOwnedHangoutPlanById(id, owner);
    if (!plan) {
      return Response.json({ error: "Plan not found." }, { status: 404 });
    }

    return Response.json(
      { plan },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to load hangout plan:", error);
    return Response.json(
      { error: "Unable to load this hangout plan right now." },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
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

  const title = typeof body.title === "string" ? body.title : undefined;

  try {
    const owner = await resolvePlanOwner();
    const updated = await updateOwnedHangoutPlan(
      id,
      {
        title,
        preferences: validatedPrefs.preferences,
        stops,
      },
      owner
    );

    if (!updated) {
      return Response.json({ error: "Plan not found." }, { status: 404 });
    }

    return Response.json(
      { plan: updated },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to update hangout plan:", error);
    return Response.json(
      { error: "Unable to update this hangout plan right now." },
      { status: 503 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const owner = await resolvePlanOwner();
    const deleted = await deleteOwnedHangoutPlan(id, owner);
    if (!deleted) {
      return Response.json({ error: "Plan not found." }, { status: 404 });
    }

    return Response.json(
      { deleted: true },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to delete hangout plan:", error);
    return Response.json(
      { error: "Unable to delete this hangout plan right now." },
      { status: 503 }
    );
  }
}
