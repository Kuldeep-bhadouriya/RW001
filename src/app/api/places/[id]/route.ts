import type { NextRequest } from "next/server";
import { getPlaceById } from "@/lib/places/queries";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const place = await getPlaceById(id);
    if (!place) {
      return Response.json({ error: "Place not found." }, { status: 404 });
    }

    return Response.json(
      { place },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch place details:", error);
    return Response.json(
      { error: "Unable to load place details." },
      { status: 503 }
    );
  }
}
