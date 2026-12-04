import { cookies } from "next/headers";

export const GUEST_PLAN_COOKIE_NAME = "gwalior_planner_guest";
export const GUEST_PLAN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface PlanOwnerIdentity {
  userId: string | null;
  guestToken: string | null;
}

/**
 * Hook point for integrating an existing authentication provider.
 * Returns null while no authentication system is configured in this app.
 */
export async function getAuthenticatedUserId(): Promise<string | null> {
  return null;
}

/**
 * Resolves the active plan owner (authenticated user ID first, else guest cookie token).
 */
export async function resolvePlanOwner(): Promise<PlanOwnerIdentity> {
  const userId = await getAuthenticatedUserId();
  if (userId) {
    return { userId, guestToken: null };
  }

  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_PLAN_COOKIE_NAME)?.value?.trim() || null;
  return { userId: null, guestToken };
}

/**
 * Ensures an unauthenticated visitor has an opaque guest token for temporary plan persistence.
 */
export async function resolveOrCreatePlanOwner(): Promise<{
  owner: PlanOwnerIdentity;
  newGuestToken: string | null;
}> {
  const existing = await resolvePlanOwner();
  if (existing.userId || existing.guestToken) {
    return { owner: existing, newGuestToken: null };
  }

  const newGuestToken = crypto.randomUUID();
  return {
    owner: { userId: null, guestToken: newGuestToken },
    newGuestToken,
  };
}
