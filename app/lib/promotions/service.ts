import "server-only";
import type { MondaySquareMapping } from "./checkout-line";
import type { PromotionAvailability } from "./schedule";

import { readPromotionSettings } from "./settings";
import { adultDrinkChoices } from "../../data/menu";
import { readShopControl, resolveShopStatus } from "../shop-status";
import { squareConfigurationState, getSquareConfig, squareRequest } from "../square/api";
import { mondayBbqPromotion, resolveMondayBbqPromotion, resolveMondayWalkInPromotion } from "./schedule";

import { mondayBbqSquareItemId, resolveMondayBbqVariation, resolveMondayDrinkModifiers, type CatalogObject } from "./catalogue";

/** Read-only verification. Never create or modify Square catalogue objects here. */
export async function readMondayOnlineEligibility(): Promise<PromotionAvailability & { mapping?: MondaySquareMapping | null }> {
  const settings = await readPromotionSettings();
  const enabled = process.env.NBH_MONDAY_BBQ_ENABLED === "true" && settings?.enabled === true;
  const preferredId = process.env.NBH_MONDAY_BBQ_SQUARE_VARIATION_ID?.trim() || undefined;
  const squareVariationId = preferredId ?? mondayBbqSquareItemId;
  const config = { enabled, squareVariationId, catalogueVerified: false };
  const now = new Date();
  const scheduled = resolveMondayBbqPromotion(
    { ...config, catalogueVerified: true }, { acceptingOrders: false }, now,
  );
  if (!enabled || !squareVariationId || scheduled.reason !== "shop-closed") {
    return scheduled;
  }

  try {
    const square = getSquareConfig();
    if (!square.accessToken || !square.locationId) {
      return resolveMondayBbqPromotion(config, { acceptingOrders: false }, now);
    }
    const [response, control] = await Promise.all([
      squareRequest<{ object?: CatalogObject; related_objects?: CatalogObject[] }>(
        "/v2/catalog/object/" + encodeURIComponent(mondayBbqSquareItemId) + "?include_related_objects=true",
      ),
      readShopControl(),
    ]);
    const verifiedVariationId = resolveMondayBbqVariation(response.object, mondayBbqSquareItemId, square.locationId, preferredId);
    const drinkModifiers = response.object ? resolveMondayDrinkModifiers(response.object, response.related_objects ?? [], square.locationId, adultDrinkChoices) : null;
    const checkedAt = new Date();
    const shop = resolveShopStatus(control, checkedAt);
    const availability = resolveMondayBbqPromotion(
      { ...config, squareVariationId: verifiedVariationId, catalogueVerified: Boolean(verifiedVariationId && drinkModifiers) },
      { acceptingOrders: shop.acceptingOrders },
      checkedAt,
    );
    return { ...availability, mapping: availability.purchasable && verifiedVariationId && drinkModifiers ? { variationId: verifiedVariationId, drinkModifiers } : null };
  } catch {
    return resolveMondayBbqPromotion(config, { acceptingOrders: false }, new Date());
  }
}

/** Same custom-priced checkout as the regular website menu. */
export async function readMondayStandardCheckoutEligibility() {
  const settings = await readPromotionSettings();
  const enabled = process.env.NBH_MONDAY_BBQ_ENABLED === "true" && settings?.enabled === true;
  const control = enabled ? await readShopControl() : null;
  const now = new Date();
  const shop = resolveShopStatus(control, now);
  const status = resolveMondayWalkInPromotion(enabled, { acceptingOrders: shop.acceptingOrders }, now);
  if (status.reason !== "active") return status;
  if (!squareConfigurationState().configured) return { ...status, reason: "configuration-required" as const };
  return { ...status, purchasable: true };
}

export async function readMondayBbqPromotion() {
  const settings = await readPromotionSettings();
  const enabled = process.env.NBH_MONDAY_BBQ_ENABLED === "true" && settings?.enabled === true;
  const control = enabled ? await readShopControl() : null;
  const now = new Date();
  const shop = resolveShopStatus(control, now);
  return resolveMondayWalkInPromotion(enabled, { acceptingOrders: shop.acceptingOrders }, now);
}

export async function readPublicMondayBbqPromotion() {
  const availability = await readMondayBbqPromotion();
  if (!availability.visible) return null;
  const online = await readMondayStandardCheckoutEligibility();
  return {
    id: mondayBbqPromotion.id,
    name: mondayBbqPromotion.name,
    priceCents: mondayBbqPromotion.priceCents,
    currency: "AUD" as const,
    drinkChoices: [...adultDrinkChoices],
    earnsLoyalty: mondayBbqPromotion.earnsLoyalty,
    purchasable: online.purchasable,
  };
}
