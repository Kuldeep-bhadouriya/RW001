import { getCategoryMarkerStyle } from "@/lib/map/marker-styles";
import {
  calculateApproximateDistanceKm,
  formatApproximateDistance,
  hasValidCoordinates,
} from "@/lib/places/distance";
import { getCityPlaces } from "@/lib/places/queries";
import {
  DISTANCE_RANGE_MAX_KM,
  DISTANCE_RANGE_OPTIONS,
} from "@/lib/planner/options";
import type { PlaceCategory, PlaceDetails, PriceRange } from "@/types/place";
import type {
  HangoutBudget,
  HangoutCompanions,
  HangoutDistanceRange,
  HangoutMood,
  HangoutPlanResult,
  RecommendedStop,
  StartingLocation,
} from "@/types/planner";

export const DEFAULT_PLAN_STOP_COUNT = 4;
const MIN_SUITABLE_SCORE = 25;

interface MoodProfile {
  label: string;
  primaryCategories: readonly PlaceCategory[];
  secondaryCategories: readonly PlaceCategory[];
  preferredTags: readonly string[];
  /** Lower phase number appears earlier in the generated hangout sequence. */
  phaseOrder: Partial<Record<PlaceCategory, number>>;
}

interface CompanionProfile {
  label: string;
  preferredCategories: readonly PlaceCategory[];
  preferredTags: readonly string[];
}

const MOOD_PROFILES: Record<HangoutMood, MoodProfile> = {
  chill: {
    label: "Chill",
    primaryCategories: ["PARK", "CAFE", "VIEWPOINT"],
    secondaryCategories: ["CULTURE", "HERITAGE"],
    preferredTags: [
      "garden",
      "park",
      "walking",
      "hangout",
      "filter-coffee",
      "sunset",
      "cafe",
    ],
    phaseOrder: {
      CULTURE: 1,
      HERITAGE: 1,
      PARK: 2,
      VIEWPOINT: 3,
      CAFE: 4,
      STREET_FOOD: 4,
      RESTAURANT: 4,
    },
  },
  adventure: {
    label: "Adventure",
    primaryCategories: ["HERITAGE", "VIEWPOINT"],
    secondaryCategories: ["PARK", "ENTERTAINMENT"],
    preferredTags: [
      "fort",
      "rock-cut",
      "panoramic-view",
      "day-trip",
      "reservoir",
      "sculptures",
    ],
    phaseOrder: {
      HERITAGE: 1,
      CULTURE: 1,
      PARK: 2,
      VIEWPOINT: 3,
      CAFE: 4,
      STREET_FOOD: 4,
    },
  },
  foodie: {
    label: "Foodie",
    primaryCategories: ["STREET_FOOD", "CAFE", "RESTAURANT"],
    secondaryCategories: ["SHOPPING"],
    preferredTags: [
      "street-food",
      "local-food",
      "sweets",
      "filter-coffee",
      "cafe",
      "evening-market",
    ],
    phaseOrder: {
      CAFE: 1,
      SHOPPING: 2,
      RESTAURANT: 3,
      STREET_FOOD: 4,
    },
  },
  romantic: {
    label: "Romantic",
    primaryCategories: ["VIEWPOINT", "PARK", "CAFE"],
    secondaryCategories: ["HERITAGE", "RESTAURANT"],
    preferredTags: [
      "sunset",
      "garden",
      "palace",
      "panoramic-view",
      "hangout",
      "architecture",
    ],
    phaseOrder: {
      HERITAGE: 1,
      PARK: 2,
      VIEWPOINT: 3,
      CAFE: 4,
      RESTAURANT: 4,
    },
  },
  exploring: {
    label: "Exploring",
    primaryCategories: ["HERITAGE", "CULTURE", "SHOPPING"],
    secondaryCategories: ["VIEWPOINT", "PARK"],
    preferredTags: [
      "heritage",
      "museum",
      "architecture",
      "rock-cut",
      "temple",
      "square",
      "market",
      "music-heritage",
    ],
    phaseOrder: {
      HERITAGE: 1,
      CULTURE: 2,
      SHOPPING: 3,
      PARK: 3,
      VIEWPOINT: 4,
      CAFE: 4,
      STREET_FOOD: 4,
    },
  },
  entertainment: {
    label: "Entertainment",
    primaryCategories: ["ENTERTAINMENT"],
    secondaryCategories: ["SHOPPING", "STREET_FOOD"],
    preferredTags: [
      "evening-market",
      "hangout",
      "music-heritage",
      "street-food",
      "square",
    ],
    phaseOrder: {
      ENTERTAINMENT: 1,
      CULTURE: 1,
      SHOPPING: 2,
      PARK: 2,
      STREET_FOOD: 3,
      CAFE: 3,
    },
  },
};

const COMPANION_PROFILES: Record<HangoutCompanions, CompanionProfile> = {
  solo: {
    label: "Solo",
    preferredCategories: ["CAFE", "CULTURE", "HERITAGE", "PARK"],
    preferredTags: [
      "walking",
      "museum",
      "filter-coffee",
      "temple",
      "architecture",
      "music-heritage",
    ],
  },
  friends: {
    label: "Friends",
    preferredCategories: [
      "STREET_FOOD",
      "CAFE",
      "ENTERTAINMENT",
      "SHOPPING",
      "VIEWPOINT",
    ],
    preferredTags: [
      "hangout",
      "street-food",
      "evening-market",
      "day-trip",
      "sunset",
      "fort",
    ],
  },
  partner: {
    label: "Partner",
    preferredCategories: ["VIEWPOINT", "PARK", "CAFE", "RESTAURANT", "HERITAGE"],
    preferredTags: [
      "sunset",
      "garden",
      "palace",
      "panoramic-view",
      "hangout",
      "filter-coffee",
    ],
  },
  family: {
    label: "Family",
    preferredCategories: [
      "HERITAGE",
      "CULTURE",
      "PARK",
      "VIEWPOINT",
      "STREET_FOOD",
    ],
    preferredTags: [
      "museum",
      "temple",
      "garden",
      "sweets",
      "palace",
      "fort",
    ],
  },
};

const BUDGET_COMPATIBILITY: Record<
  HangoutBudget,
  {
    label: string;
    preferred: readonly PriceRange[];
    incompatible: readonly PriceRange[];
  }
> = {
  "budget-friendly": {
    label: "Budget-friendly",
    preferred: ["FREE", "BUDGET"],
    incompatible: ["EXPENSIVE"],
  },
  moderate: {
    label: "Moderate",
    preferred: ["MODERATE", "BUDGET"],
    incompatible: [],
  },
  premium: {
    label: "Premium",
    preferred: ["EXPENSIVE", "MODERATE"],
    incompatible: ["FREE"],
  },
};

interface ScoredCandidate {
  place: PlaceDetails;
  score: number;
  distanceKm: number | null;
  outsidePreferredRange: boolean;
  matchedMoodPrimary: boolean;
  matchedMoodSecondary: boolean;
  matchedTags: string[];
  matchedCompanion: boolean;
  matchedBudget: boolean | null;
}

export interface GenerateHangoutPlanInput {
  citySlug?: string;
  mood: HangoutMood;
  budget: HangoutBudget;
  companions: HangoutCompanions;
  distanceRange?: HangoutDistanceRange;
  startingLocation?: StartingLocation | null;
  targetCount?: number;
  variation?: number;
  excludePlaceIds?: string[];
}

function getDistanceProximityBonus(distanceKm: number | null): number {
  if (distanceKm === null) return 0;
  if (distanceKm <= 2) return 18;
  if (distanceKm <= 5) return 12;
  if (distanceKm <= 10) return 6;
  if (distanceKm <= 20) return 2;
  return 0;
}

function scorePlace(
  place: PlaceDetails,
  mood: HangoutMood,
  budget: HangoutBudget,
  companions: HangoutCompanions,
  startingLocation: StartingLocation | null,
  maxDistanceKm: number | null
): ScoredCandidate {
  const moodProfile = MOOD_PROFILES[mood];
  const companionProfile = COMPANION_PROFILES[companions];
  const budgetRule = BUDGET_COMPATIBILITY[budget];

  let score = 0;
  const normalizedTags = place.tags
    .filter((tag) => tag !== "sample-dataset")
    .map((tag) => tag.toLowerCase());

  const matchedMoodPrimary = moodProfile.primaryCategories.includes(
    place.category
  );
  const matchedMoodSecondary = moodProfile.secondaryCategories.includes(
    place.category
  );

  if (matchedMoodPrimary) {
    score += 45;
  } else if (matchedMoodSecondary) {
    score += 20;
  }

  const matchedMoodTags = moodProfile.preferredTags.filter((tag) =>
    normalizedTags.includes(tag)
  );
  score += Math.min(matchedMoodTags.length * 8, 24);

  const matchedCompanionCat = companionProfile.preferredCategories.includes(
    place.category
  );
  const matchedCompanionTags = companionProfile.preferredTags.filter((tag) =>
    normalizedTags.includes(tag)
  );
  const matchedCompanion =
    matchedCompanionCat || matchedCompanionTags.length > 0;

  if (matchedCompanionCat) {
    score += 12;
  }
  score += Math.min(matchedCompanionTags.length * 4, 12);

  let matchedBudget: boolean | null = null;
  if (place.estimatedPriceRange) {
    if (budgetRule.preferred.includes(place.estimatedPriceRange)) {
      score += 15;
      matchedBudget = true;
    } else if (budgetRule.incompatible.includes(place.estimatedPriceRange)) {
      score -= 45;
      matchedBudget = false;
    }
  }

  const distanceKm = calculateApproximateDistanceKm(startingLocation, place);
  const outsidePreferredRange =
    maxDistanceKm !== null && distanceKm !== null && distanceKm > maxDistanceKm;

  if (distanceKm !== null) {
    score += getDistanceProximityBonus(distanceKm);
  }

  const matchedTags = Array.from(
    new Set([...matchedMoodTags, ...matchedCompanionTags])
  );

  return {
    place,
    score,
    distanceKm,
    outsidePreferredRange,
    matchedMoodPrimary,
    matchedMoodSecondary,
    matchedTags,
    matchedCompanion,
    matchedBudget,
  };
}

function selectDiverseCandidates(
  suitable: ScoredCandidate[],
  requestedCount: number,
  variation: number,
  excludeSet: Set<string>
): ScoredCandidate[] {
  if (suitable.length <= requestedCount) {
    return suitable;
  }

  const freshPool = suitable.filter((item) => !excludeSet.has(item.place.id));
  const seenPool = suitable.filter((item) => excludeSet.has(item.place.id));

  const rotatedFresh =
    freshPool.length > 1 && variation > 0
      ? [
          ...freshPool.slice(variation % freshPool.length),
          ...freshPool.slice(0, variation % freshPool.length),
        ]
      : freshPool;

  const candidatePool =
    rotatedFresh.length >= requestedCount
      ? rotatedFresh
      : [...rotatedFresh, ...seenPool];

  const selected: ScoredCandidate[] = [];
  const usedIds = new Set<string>();
  const categoryCounts = new Map<PlaceCategory, number>();

  for (const candidate of candidatePool) {
    if (selected.length >= requestedCount) break;
    const count = categoryCounts.get(candidate.place.category) ?? 0;
    if (count >= 2) continue;

    selected.push(candidate);
    usedIds.add(candidate.place.id);
    categoryCounts.set(candidate.place.category, count + 1);
  }

  if (selected.length < requestedCount) {
    for (const candidate of candidatePool) {
      if (selected.length >= requestedCount) break;
      if (usedIds.has(candidate.place.id)) continue;
      selected.push(candidate);
      usedIds.add(candidate.place.id);
    }
  }

  return selected;
}

function orderCandidatesForHangout(
  candidates: ScoredCandidate[],
  mood: HangoutMood
): ScoredCandidate[] {
  if (candidates.length <= 1) {
    return candidates;
  }

  const phaseMap = MOOD_PROFILES[mood].phaseOrder;
  const getPhase = (category: PlaceCategory) => phaseMap[category] ?? 3;

  const remaining = [...candidates].sort((a, b) => {
    const phaseDiff = getPhase(a.place.category) - getPhase(b.place.category);
    if (phaseDiff !== 0) return phaseDiff;

    if (a.distanceKm !== null && b.distanceKm !== null) {
      const distDiff = a.distanceKm - b.distanceKm;
      if (Math.abs(distDiff) > 0.25) return distDiff;
    }

    return b.score - a.score;
  });

  const ordered: ScoredCandidate[] = [remaining.shift()!];

  while (remaining.length > 0) {
    const previous = ordered[ordered.length - 1];
    const minPhase = Math.min(
      ...remaining.map((item) => getPhase(item.place.category))
    );

    let bestIndex = remaining.findIndex(
      (item) => getPhase(item.place.category) === minPhase
    );
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < remaining.length; i += 1) {
      const candidate = remaining[i];
      if (getPhase(candidate.place.category) !== minPhase) continue;
      const distance = calculateApproximateDistanceKm(
        previous.place,
        candidate.place
      );
      if (distance !== null && distance < bestDistance) {
        bestDistance = distance;
        bestIndex = i;
      }
    }

    ordered.push(remaining.splice(bestIndex, 1)[0]);
  }

  return ordered;
}

function getSuggestedRole(
  category: PlaceCategory,
  index: number,
  total: number
): string {
  if (index === 0) {
    return category === "CAFE" ? "Opening coffee stop" : "Opening stop";
  }

  if (index === total - 1) {
    if (
      category === "STREET_FOOD" ||
      category === "RESTAURANT" ||
      category === "CAFE"
    ) {
      return "Food & wrap-up";
    }
    if (category === "VIEWPOINT" || category === "PARK") {
      return "Golden-hour unwind";
    }
    return "Final stop";
  }

  switch (category) {
    case "HERITAGE":
    case "CULTURE":
      return "Cultural highlight";
    case "PARK":
    case "VIEWPOINT":
      return "Scenic break";
    case "CAFE":
    case "STREET_FOOD":
    case "RESTAURANT":
      return "Food & recharge";
    case "SHOPPING":
      return "Local stroll";
    default:
      return `Stop ${index + 1}`;
  }
}

function formatTagPhrase(tag: string): string {
  return tag.replace(/-/g, " ");
}

function buildRecommendationReason(
  candidate: ScoredCandidate,
  mood: HangoutMood,
  budget: HangoutBudget,
  companions: HangoutCompanions
): string {
  const moodLabel = MOOD_PROFILES[mood].label;
  const companionLabel = COMPANION_PROFILES[companions].label.toLowerCase();
  const categoryLabel = getCategoryMarkerStyle(
    candidate.place.category
  ).label.toLowerCase();

  const tagHighlight =
    candidate.matchedTags.length > 0
      ? ` featuring ${candidate.matchedTags
          .slice(0, 2)
          .map(formatTagPhrase)
          .join(" and ")}`
      : "";

  const moodClause = candidate.matchedMoodPrimary
    ? `Fits your ${moodLabel} mood as a ${categoryLabel} spot${tagHighlight}`
    : `Complements a ${moodLabel} outing as a ${categoryLabel} stop${tagHighlight}`;

  const companionClause = candidate.matchedCompanion
    ? `works well for a ${companionLabel} plan`
    : `offers an easygoing stop for ${companionLabel}`;

  const budgetNote =
    candidate.matchedBudget === true
      ? ` within your ${BUDGET_COMPATIBILITY[budget].label.toLowerCase()} budget`
      : "";

  const formattedDistance = formatApproximateDistance(candidate.distanceKm);
  const distanceNote = formattedDistance
    ? `, and sits ${formattedDistance} from your starting point`
    : "";

  return `${moodClause}, ${companionClause}${budgetNote}${distanceNote}.`;
}

function getDistanceRangeLabel(range: HangoutDistanceRange): string {
  return (
    DISTANCE_RANGE_OPTIONS.find((option) => option.value === range)?.label ??
    "Any distance"
  );
}

/**
 * Generates an ordered hangout plan using existing PostgreSQL Place data,
 * incorporating optional starting-location distance ranking and range filtering.
 */
export async function generateHangoutPlan(
  input: GenerateHangoutPlanInput
): Promise<HangoutPlanResult> {
  const citySlug = input.citySlug ?? "gwalior";
  const distanceRange = input.distanceRange ?? "any";
  const startingLocation = input.startingLocation ?? null;
  const hasValidStart = hasValidCoordinates(startingLocation);
  const maxDistanceKm = hasValidStart
    ? DISTANCE_RANGE_MAX_KM[distanceRange]
    : null;

  const requestedCount = Math.max(
    1,
    Math.min(input.targetCount ?? DEFAULT_PLAN_STOP_COUNT, 6)
  );
  const variation = Math.max(0, input.variation ?? 0);
  const excludeSet = new Set(input.excludePlaceIds ?? []);

  const places = await getCityPlaces(citySlug);

  if (places.length === 0) {
    return {
      citySlug,
      stops: [],
      status: "insufficient",
      requestedCount,
      totalCandidatesEvaluated: 0,
      suitableCount: 0,
      startingLocation,
      distanceRange,
      notice:
        "No active places are available in the database for this city yet.",
      generatedAt: new Date().toISOString(),
    };
  }

  const scored = places
    .map((place) =>
      scorePlace(
        place,
        input.mood,
        input.budget,
        input.companions,
        hasValidStart ? startingLocation : null,
        maxDistanceKm
      )
    )
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.distanceKm !== null && b.distanceKm !== null) {
        if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      }
      return a.place.name.localeCompare(b.place.name);
    });

  const suitable = scored.filter(
    (item) => item.score >= MIN_SUITABLE_SCORE && !item.outsidePreferredRange
  );

  if (suitable.length === 0) {
    const distanceContext =
      hasValidStart && maxDistanceKm !== null
        ? ` ${getDistanceRangeLabel(distanceRange).toLowerCase()} of ${startingLocation?.label}`
        : "";

    return {
      citySlug,
      stops: [],
      status: "insufficient",
      requestedCount,
      totalCandidatesEvaluated: places.length,
      suitableCount: 0,
      startingLocation,
      distanceRange,
      notice: `No places closely matched ${MOOD_PROFILES[input.mood].label} + ${BUDGET_COMPATIBILITY[input.budget].label} + ${COMPANION_PROFILES[input.companions].label}${distanceContext}. Try widening your distance range or adjusting mood or companions.`,
      generatedAt: new Date().toISOString(),
    };
  }

  const selected = selectDiverseCandidates(
    suitable,
    requestedCount,
    variation,
    excludeSet
  );
  const ordered = orderCandidatesForHangout(selected, input.mood);

  const stops: RecommendedStop[] = ordered.map((candidate, index) => ({
    place: candidate.place,
    reason: buildRecommendationReason(
      candidate,
      input.mood,
      input.budget,
      input.companions
    ),
    suggestedRole: getSuggestedRole(
      candidate.place.category,
      index,
      ordered.length
    ),
    score: candidate.score,
    distanceKm: candidate.distanceKm,
  }));

  const status = stops.length >= requestedCount ? "complete" : "partial";
  const missingStopCoords =
    hasValidStart && stops.some((stop) => stop.distanceKm === null);

  let notice: string | null = null;
  if (status === "partial") {
    const distanceContext =
      hasValidStart && maxDistanceKm !== null
        ? ` ${getDistanceRangeLabel(distanceRange).toLowerCase()} of ${startingLocation?.label}`
        : "";
    notice = `Found ${stops.length} suitable ${
      stops.length === 1 ? "place" : "places"
    } for ${MOOD_PROFILES[input.mood].label}${distanceContext} (fewer than the usual ${requestedCount} stops). Try widening your distance range or adjusting mood or companions.`;
  } else if (startingLocation && !hasValidStart) {
    notice =
      "Your starting location is missing valid coordinates, so stops are ranked without distance.";
  } else if (missingStopCoords) {
    notice =
      "Some stops are missing coordinates, so approximate distance could not be calculated for every stop.";
  } else if (
    !hasValidStart &&
    DISTANCE_RANGE_MAX_KM[distanceRange] !== null
  ) {
    notice = `Select a starting location to filter and rank stops ${getDistanceRangeLabel(
      distanceRange
    ).toLowerCase()}.`;
  } else if (stops.every((stop) => stop.place.estimatedPriceRange === null)) {
    notice =
      "Verified price ranges are not yet recorded on these places, so stops are matched by mood, companions, and distance.";
  }

  return {
    citySlug,
    stops,
    status,
    requestedCount,
    totalCandidatesEvaluated: places.length,
    suitableCount: suitable.length,
    startingLocation,
    distanceRange,
    notice,
    generatedAt: new Date().toISOString(),
  };
}
