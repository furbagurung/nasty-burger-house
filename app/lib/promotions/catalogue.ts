import { mondayBbqPromotion } from "./schedule";

export const mondayBbqSquareItemId = "P5KQV3DMUEJGWLUZXE4Z2JRY";

export type CatalogObject = {
  id?: string;
  type?: string;
  is_deleted?: boolean;
  present_at_all_locations?: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
  item_data?: { name?: string; variations?: CatalogObject[] };
  item_variation_data?: {
    item_id?: string;
    pricing_type?: string;
    price_money?: { amount?: number; currency?: string };
    sellable?: boolean;
    location_overrides?: Array<{ location_id?: string; price_money?: { amount?: number; currency?: string }; pricing_type?: string }>;
  };
};

function atLocation(object: CatalogObject, location: string) {
  return !object.is_deleted && !object.absent_at_location_ids?.includes(location) &&
    (object.present_at_all_locations === true || object.present_at_location_ids?.includes(location) === true);
}

/** Fail closed on ambiguous variations, wrong parent, location, currency or price. */
export function resolveMondayBbqVariation(
  item: CatalogObject | undefined, itemId: string, location: string, preferredId?: string,
): string | null {
  if (!item || item.id !== itemId || item.type !== "ITEM" ||
      item.item_data?.name?.trim().toUpperCase() !== "BBQ BEAST COMBO" || !atLocation(item, location)) return null;
  const matches = (item.item_data.variations ?? []).filter((object) => {
    const v = object.item_variation_data;
    const override = v?.location_overrides?.find((entry) => entry.location_id === location);
    const price = override?.price_money ?? v?.price_money;
    return Boolean(object.id) && (!preferredId || object.id === preferredId) &&
      object.type === "ITEM_VARIATION" && atLocation(object, location) &&
      v?.item_id === itemId && v.sellable !== false &&
      (override?.pricing_type ?? v.pricing_type) === "FIXED_PRICING" &&
      price?.currency === "AUD" && price.amount === mondayBbqPromotion.priceCents;
  });
  return matches.length === 1 ? matches[0].id ?? null : null;
}
