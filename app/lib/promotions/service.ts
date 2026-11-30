import "server-only";

import { adultDrinkChoices } from "../../data/menu";
import { readShopControl, resolveShopStatus } from "../shop-status";
import { getSquareConfig, squareRequest } from "../square/api";
import { mondayBbqPromotion, resolveMondayBbqPromotion } from "./schedule";

type CatalogObject = {
  id?: string;
  type?: string;
  is_deleted?: boolean;
  present_at_all_locations?: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
  item_variation_data?: {
    pricing_type?: string;
    price_money?: { amount?: number; currency?: string };
    sellable?: boolean;
  };
};

/** Read-only verification. Never create or modify Square catalogue objects here. */
export async function readMondayBbqPromotion() {
  const enabled = process.env.NBH_MONDAY_BBQ_ENABLED === "true";
  const squareVariationId = process.env.NBH_MONDAY_BBQ_SQUARE_VARIATION_ID?.trim() || null;
  const config = { enabled, squareVariationId, catalogueVerified: false };
  const now = new Date();
  const scheduled = resolveMondayBbqPromotion(
    { ...config, catalogueVerified: true }, { acceptingOrders: false }, now,
  );
  if (!enabled || !squareVariationId || scheduled.reason !== "shop-closed") {
    return resolveMondayBbqPromotion(config, { acceptingOrders: false }, now);
  }

  try {
    const square = getSquareConfig();
    if (!square.accessToken || !square.locationId) {
      return resolveMondayBbqPromotion(config, { acceptingOrders: false }, now);
    }
    const [response, control] = await Promise.all([
      squareRequest<{ object?: CatalogObject }>(
        "/v2/catalog/object/" + encodeURIComponent(squareVariationId),
      ),
      readShopControl(),
    ]);
    const object = response.object;
    const variation = object?.item_variation_data;
    const atLocation = !object?.absent_at_location_ids?.includes(square.locationId) &&
      (object?.present_at_all_locations === true ||
        object?.present_at_location_ids?.includes(square.locationId) === true);
    const verified = object?.id === squareVariationId &&
      object.type === "ITEM_VARIATION" && !object.is_deleted && atLocation &&
      variation?.sellable !== false && variation?.pricing_type === "FIXED_PRICING" &&
      variation.price_money?.currency === "AUD" &&
      variation.price_money.amount === mondayBbqPromotion.priceCents;
    const checkedAt = new Date();
    const shop = resolveShopStatus(control, checkedAt);
    return resolveMondayBbqPromotion(
      { ...config, catalogueVerified: verified },
      { acceptingOrders: shop.acceptingOrders && shop.statusTone === "open" },
      checkedAt,
    );
  } catch {
    return resolveMondayBbqPromotion(config, { acceptingOrders: false }, new Date());
  }
}

export async function readPublicMondayBbqPromotion() {
  const availability = await readMondayBbqPromotion();
  if (!availability.visible) return null;
  return {
    id: mondayBbqPromotion.id,
    name: mondayBbqPromotion.name,
    priceCents: mondayBbqPromotion.priceCents,
    currency: "AUD" as const,
    drinkChoices: [...adultDrinkChoices],
    earnsLoyalty: mondayBbqPromotion.earnsLoyalty,
    // Discovery only until the promotion checkout integration is complete.
    purchasable: false as const,
  };
}
