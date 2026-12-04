import type { NextRequest } from "next/server";
import { getMapPlaces } from "@/lib/places/queries";

export async function GET(request: NextRequest) {
  const citySlug = request.nextUrl.searchParams.get("city") ?? "gwalior";

  try {
    const places = await getMapPlaces(citySlug);
    return Response.json(
      { places },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch map places:", error);
    return Response.json(
      { error: "Unable to load places from the database." },
      { status: 503 }
    );
  }
}
