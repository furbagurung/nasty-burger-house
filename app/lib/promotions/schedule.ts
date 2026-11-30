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

/** Campaign visibility depends on its enabled weekday, not shop hours or payment configuration. */
export function resolveMondayWalkInPromotion(enabled: boolean, shop: { acceptingOrders: boolean }, now: Date = new Date()): PromotionAvailability {
  if (!enabled) return { visible: false, purchasable: false, reason: "disabled" };
  if (!Number.isFinite(now.getTime())) return { visible: false, purchasable: false, reason: "invalid-time" };
  const weekday = new Intl.DateTimeFormat("en-AU", { timeZone: mondayBbqPromotion.timezone, weekday: "short" }).format(now);
  if (weekday !== mondayBbqPromotion.weekday) return { visible: false, purchasable: false, reason: "scheduled" };
  if (!shop.acceptingOrders) return { visible: true, purchasable: false, reason: "shop-closed" };
  return { visible: true, purchasable: false, reason: "active" };
}

/** Server checkout gate: new promotional orders require Monday eligibility; existing links may be paid later. */
export function mondayCheckoutRejection(availability: PromotionAvailability, mappingVerified: boolean): string | null {
  if (availability.reason === "scheduled") return "The Monday deal has ended. Remove it from your cart and choose a regular combo.";
  if (availability.reason === "shop-closed") return "The shop is closed. Please update your cart.";
  if (availability.reason === "disabled") return "The Monday deal is disabled. Please update your cart.";
  if (!availability.purchasable || !mappingVerified) return "The Monday deal cannot be verified right now. Please update your cart.";
  return null;
}

export const wednesdayPeriPromotion = { id:"wednesday-peri-beast", baseItemId:"peri-beast", name:"Wednesday Peri Beast Combo", priceCents:1899, timezone:"Australia/Sydney", weekday:"Wed", earnsLoyalty:true } as const;
export type WeeklyPromotionId = typeof mondayBbqPromotion.id | typeof wednesdayPeriPromotion.id;
export function getWeeklyPromotion(id: unknown) { return id === mondayBbqPromotion.id ? mondayBbqPromotion : id === wednesdayPeriPromotion.id ? wednesdayPeriPromotion : undefined; }
export function resolveWednesdayPromotion(enabled:boolean, shop:{acceptingOrders:boolean}, now = new Date()): PromotionAvailability {
 if(!enabled) return {visible:false,purchasable:false,reason:"disabled"};
 if(!Number.isFinite(now.getTime())) return {visible:false,purchasable:false,reason:"invalid-time"};
 if(new Intl.DateTimeFormat("en-AU",{timeZone:wednesdayPeriPromotion.timezone,weekday:"short"}).format(now)!=="Wed") return {visible:false,purchasable:false,reason:"scheduled"};
 return shop.acceptingOrders ? {visible:true,purchasable:false,reason:"active"} : {visible:true,purchasable:false,reason:"shop-closed"};
}
export function weeklyCheckoutRejection(id:WeeklyPromotionId, availability:PromotionAvailability) {
 if(id===mondayBbqPromotion.id) return mondayCheckoutRejection(availability,availability.purchasable);
 return availability.purchasable ? null : availability.reason==="shop-closed" ? "The shop is closed. Please update your cart." : "The Wednesday Peri Beast offer is not available. Please update your cart.";
}

/** Keep Wednesday advertising visible while independently gating new orders. */
export function applyWednesdayOrderControl(status: PromotionAvailability, enabled: boolean, squareConfigured: boolean): PromotionAvailability {
  if (status.reason !== "active") return status;
  if (!enabled) return { ...status, purchasable: false, reason: "disabled" };
  if (!squareConfigured) return { ...status, purchasable: false, reason: "configuration-required" };
  return { ...status, purchasable: true };
}
