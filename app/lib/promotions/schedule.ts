/**
 * Pure promotion eligibility logic. No browser clock or database side effects.
 * The caller supplies server-verified shop status and catalogue configuration.
 */
export const mondayBbqPromotion = {
  id: "monday-bbq-beast",
  baseItemId: "bbq-beast",
  name: "Monday BBQ Beast Combo",
  priceCents: 1899,
  timezone: "Australia/Sydney",
  weekday: "Mon",
  earnsLoyalty: true,
} as const;

export type PromotionConfiguration = {
  enabled: boolean;
  squareVariationId: string | null;
  catalogueVerified: boolean;
};

export type PromotionAvailability = {
  visible: boolean;
  purchasable: boolean;
  reason: "active" | "disabled" | "configuration-required" | "scheduled" | "shop-closed" | "invalid-time";
};

export function resolveMondayBbqPromotion(
  configuration: PromotionConfiguration,
  shop: { acceptingOrders: boolean },
  now: Date = new Date(),
): PromotionAvailability {
  if (!configuration.enabled) return { visible: false, purchasable: false, reason: "disabled" };
  if (!configuration.catalogueVerified || !configuration.squareVariationId?.trim()) {
    return { visible: false, purchasable: false, reason: "configuration-required" };
  }
  if (!Number.isFinite(now.getTime())) return { visible: false, purchasable: false, reason: "invalid-time" };
  const weekday = new Intl.DateTimeFormat("en-AU", {
    timeZone: mondayBbqPromotion.timezone,
    weekday: "short",
  }).format(now);
  if (weekday !== mondayBbqPromotion.weekday) {
    return { visible: false, purchasable: false, reason: "scheduled" };
  }
  if (!shop.acceptingOrders) return { visible: true, purchasable: false, reason: "shop-closed" };
  return { visible: true, purchasable: true, reason: "active" };
}

/** Counter-only advertising does not depend on online payment configuration. */
export function resolveMondayWalkInPromotion(enabled: boolean, shop: { acceptingOrders: boolean }, now: Date = new Date()): PromotionAvailability {
  if (!enabled) return { visible: false, purchasable: false, reason: "disabled" };
  if (!Number.isFinite(now.getTime())) return { visible: false, purchasable: false, reason: "invalid-time" };
  const weekday = new Intl.DateTimeFormat("en-AU", { timeZone: mondayBbqPromotion.timezone, weekday: "short" }).format(now);
  if (weekday !== mondayBbqPromotion.weekday) return { visible: false, purchasable: false, reason: "scheduled" };
  if (!shop.acceptingOrders) return { visible: false, purchasable: false, reason: "shop-closed" };
  return { visible: true, purchasable: false, reason: "active" };
}

/** Server checkout gate: hosted promotional links remain blocked until expiry is enforceable. */
export function mondayCheckoutRejection(availability: PromotionAvailability, mappingVerified: boolean): string | null {
  if (availability.reason === "scheduled") return "The Monday deal has ended. Remove it from your cart and choose a regular combo.";
  if (availability.reason === "shop-closed") return "The shop is closed. Please update your cart.";
  if (availability.reason === "disabled") return "The Monday deal is disabled. Please update your cart.";
  if (!availability.purchasable || !mappingVerified) return "The Monday deal cannot be verified right now. Please update your cart.";
  return "Online payment for the Monday deal is not available yet. Please update your cart.";
}
