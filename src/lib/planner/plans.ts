import {
  PLACE_DETAILS_SELECT,
  serializeMapPlace,
} from "@/lib/places/queries";
import { MOOD_OPTIONS } from "@/lib/planner/options";
import {
  GUEST_PLAN_TTL_SECONDS,
  type PlanOwnerIdentity,
} from "@/lib/planner/session";
import {
  isValidBudget,
  isValidCompanions,
  isValidDistanceRange,
  isValidMood,
} from "@/lib/planner/validation";
import { prisma } from "@/lib/prisma";
import type {
  RecommendedStop,
  SaveHangoutPlanPayload,
  SaveHangoutPlanStopInput,
  SavedHangoutPlan,
  StartingLocation,
} from "@/types/planner";

const PLAN_INCLUDE = {
  city: {
    select: {
      slug: true,
    },
  },
  stops: {
    orderBy: {
      position: "asc" as const,
    },
    include: {
      place: {
        select: PLACE_DETAILS_SELECT,
      },
    },
  },
};

function buildOwnerWhere(owner: PlanOwnerIdentity) {
  if (owner.userId) {
    return { userId: owner.userId };
  }
  if (owner.guestToken) {
    return { guestToken: owner.guestToken, userId: null };
  }
  return null;
}

function getTemporaryExpiration(isTemporary: boolean): Date | null {
  return isTemporary
    ? new Date(Date.now() + GUEST_PLAN_TTL_SECONDS * 1000)
    : null;
}

function buildDefaultTitle(mood: string, cityName: string): string {
  const moodLabel =
    MOOD_OPTIONS.find((option) => option.value === mood)?.label ?? "Local";
  return `${moodLabel} Hangout in ${cityName}`;
}

function mapPlanRecord(
  record: Awaited<ReturnType<typeof findPlanRecord>>
): SavedHangoutPlan | null {
  if (!record) return null;

  const mood = isValidMood(record.mood) ? record.mood : "exploring";
  const budget = isValidBudget(record.budget) ? record.budget : "moderate";
  const companions = isValidCompanions(record.companions)
    ? record.companions
    : "friends";
  const distanceRange = isValidDistanceRange(record.distanceRange)
    ? record.distanceRange
    : "any";

  const startingLocation: StartingLocation | null = record.startingLabel
    ? {
        label: record.startingLabel,
        latitude: record.startingLatitude,
        longitude: record.startingLongitude,
        source: record.startingSource === "browser" ? "browser" : "place",
      }
    : null;

  const stops: RecommendedStop[] = record.stops.map((stop) => ({
    place: serializeMapPlace(stop.place),
    suggestedRole: stop.suggestedRole,
    reason: stop.reason,
    score: stop.score,
    distanceKm: stop.distanceKm,
  }));

  return {
    id: record.id,
    title: record.title,
    citySlug: record.city.slug,
    isTemporary: record.isTemporary,
    expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    preferences: {
      mood,
      budget,
      companions,
      distanceRange,
      startingLocation,
    },
    stops,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

async function findPlanRecord(id: string, owner: PlanOwnerIdentity) {
  const ownerWhere = buildOwnerWhere(owner);
  if (!ownerWhere) return null;

  return prisma.hangoutPlan.findFirst({
    where: {
      id,
      ...ownerWhere,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    include: PLAN_INCLUDE,
  });
}

async function normalizeOrderedStops(
  stops: SaveHangoutPlanStopInput[]
): Promise<SaveHangoutPlanStopInput[]> {
  const seen = new Set<string>();
  const deduped: SaveHangoutPlanStopInput[] = [];

  for (const stop of stops) {
    const placeId = stop.placeId.trim();
    if (!placeId || seen.has(placeId)) continue;
    seen.add(placeId);
    deduped.push({ ...stop, placeId });
  }

  if (deduped.length === 0) {
    return [];
  }

  const existingPlaces = await prisma.place.findMany({
    where: {
      id: { in: deduped.map((stop) => stop.placeId) },
    },
    select: { id: true },
  });
  const validIds = new Set(existingPlaces.map((place) => place.id));

  return deduped.filter((stop) => validIds.has(stop.placeId));
}

export async function listOwnedHangoutPlans(
  owner: PlanOwnerIdentity
): Promise<SavedHangoutPlan[]> {
  const ownerWhere = buildOwnerWhere(owner);
  if (!ownerWhere) {
    return [];
  }

  const records = await prisma.hangoutPlan.findMany({
    where: {
      ...ownerWhere,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: 20,
    include: PLAN_INCLUDE,
  });

  return records
    .map((record) => mapPlanRecord(record))
    .filter((plan): plan is SavedHangoutPlan => plan !== null);
}

export async function getOwnedHangoutPlanById(
  id: string,
  owner: PlanOwnerIdentity
): Promise<SavedHangoutPlan | null> {
  const trimmedId = id.trim();
  if (!trimmedId) return null;

  const record = await findPlanRecord(trimmedId, owner);
  return mapPlanRecord(record);
}

export async function createHangoutPlan(
  payload: SaveHangoutPlanPayload,
  owner: PlanOwnerIdentity
): Promise<SavedHangoutPlan> {
  const citySlug = (payload.citySlug ?? "gwalior").trim().toLowerCase();
  const city = await prisma.city.findUnique({
    where: { slug: citySlug },
    select: { id: true, name: true },
  });

  if (!city) {
    throw new Error(`City "${citySlug}" was not found.`);
  }

  const orderedStops = await normalizeOrderedStops(payload.stops);
  const isTemporary = owner.userId === null;
  const trimmedTitle = payload.title?.trim();
  const title =
    trimmedTitle && trimmedTitle.length > 0
      ? trimmedTitle.slice(0, 120)
      : buildDefaultTitle(payload.preferences.mood, city.name);

  const created = await prisma.hangoutPlan.create({
    data: {
      title,
      cityId: city.id,
      userId: owner.userId,
      guestToken: owner.userId ? null : owner.guestToken,
      isTemporary,
      expiresAt: getTemporaryExpiration(isTemporary),
      mood: payload.preferences.mood,
      budget: payload.preferences.budget,
      companions: payload.preferences.companions,
      distanceRange: payload.preferences.distanceRange,
      startingLabel: payload.preferences.startingLocation?.label ?? null,
      startingLatitude: payload.preferences.startingLocation?.latitude ?? null,
      startingLongitude:
        payload.preferences.startingLocation?.longitude ?? null,
      startingSource: payload.preferences.startingLocation?.source ?? null,
      stops: {
        create: orderedStops.map((stop, index) => ({
          placeId: stop.placeId,
          position: index,
          suggestedRole: stop.suggestedRole,
          reason: stop.reason,
          score: stop.score,
          distanceKm: stop.distanceKm,
        })),
      },
    },
    include: PLAN_INCLUDE,
  });

  return mapPlanRecord(created)!;
}

export async function updateOwnedHangoutPlan(
  id: string,
  payload: SaveHangoutPlanPayload,
  owner: PlanOwnerIdentity
): Promise<SavedHangoutPlan | null> {
  const trimmedId = id.trim();
  if (!trimmedId) return null;

  const existing = await findPlanRecord(trimmedId, owner);
  if (!existing) {
    return null;
  }

  const orderedStops = await normalizeOrderedStops(payload.stops);
  const isTemporary = owner.userId === null;
  const trimmedTitle = payload.title?.trim();

  const updated = await prisma.$transaction(async (tx) => {
    await tx.hangoutPlanStop.deleteMany({
      where: { planId: existing.id },
    });

    if (orderedStops.length > 0) {
      await tx.hangoutPlanStop.createMany({
        data: orderedStops.map((stop, index) => ({
          planId: existing.id,
          placeId: stop.placeId,
          position: index,
          suggestedRole: stop.suggestedRole,
          reason: stop.reason,
          score: stop.score,
          distanceKm: stop.distanceKm,
        })),
      });
    }

    return tx.hangoutPlan.update({
      where: { id: existing.id },
      data: {
        title:
          trimmedTitle && trimmedTitle.length > 0
            ? trimmedTitle.slice(0, 120)
            : existing.title,
        isTemporary,
        expiresAt: getTemporaryExpiration(isTemporary),
        mood: payload.preferences.mood,
        budget: payload.preferences.budget,
        companions: payload.preferences.companions,
        distanceRange: payload.preferences.distanceRange,
        startingLabel: payload.preferences.startingLocation?.label ?? null,
        startingLatitude:
          payload.preferences.startingLocation?.latitude ?? null,
        startingLongitude:
          payload.preferences.startingLocation?.longitude ?? null,
        startingSource: payload.preferences.startingLocation?.source ?? null,
      },
      include: PLAN_INCLUDE,
    });
  });

  return mapPlanRecord(updated);
}

export async function deleteOwnedHangoutPlan(
  id: string,
  owner: PlanOwnerIdentity
): Promise<boolean> {
  const trimmedId = id.trim();
  const ownerWhere = buildOwnerWhere(owner);
  if (!trimmedId || !ownerWhere) {
    return false;
  }

  const result = await prisma.hangoutPlan.deleteMany({
    where: {
      id: trimmedId,
      ...ownerWhere,
    },
  });

  return result.count > 0;
}
