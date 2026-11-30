import { mondayBbqPromotion } from "./schedule";

export const mondayBbqSquareItemId = "P5KQV3DMUEJGWLUZXE4Z2JRY";

export type CatalogObject = {
  id?: string;
  type?: string;
  is_deleted?: boolean;
  present_at_all_locations?: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
  item_data?: { name?: string; variations?: CatalogObject[]; modifier_list_info?: Array<{ modifier_list_id?: string; enabled?: boolean; modifier_overrides?: Array<{ modifier_id?: string; hidden_online?: boolean }>  }> };
  modifier_list_data?: { name?: string; modifiers?: CatalogObject[] };
  modifier_data?: { hidden_online?: boolean; name?: string; modifier_list_id?: string; price_money?: { amount?: number; currency?: string }; location_overrides?: Array<{ location_id?: string; sold_out?: boolean; price_money?: { amount?: number; currency?: string } }> };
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

/** Resolve one unique, zero-cost Square beverage modifier for each supported drink. */
export function resolveMondayDrinkModifiers(item: CatalogObject, related: CatalogObject[], location: string, drinks: readonly string[]): Record<string, string> | null {
  const attached = item.item_data?.modifier_list_info ?? [];
  const lists = related.filter(object => object.type === "MODIFIER_LIST" && !object.is_deleted &&
    object.modifier_list_data?.name?.trim().toLowerCase() === "beverage selection beast bites" &&
    attached.some(info => info.enabled !== false && info.modifier_list_id === object.id));
  if (lists.length !== 1) return null;
  const list = lists[0];
  if (!list.id) return null;
  const itemOverrides = attached.find(info => info.modifier_list_id === list.id)?.modifier_overrides ?? [];
  const mapping: Record<string, string> = {};
  for (const drink of drinks) {
    const matches = (list.modifier_list_data?.modifiers ?? []).filter(modifier => {
      const data = modifier.modifier_data;
      const locationOverride = data?.location_overrides?.find(entry => entry.location_id === location);
      const price = locationOverride?.price_money ?? data?.price_money;
      const hidden = itemOverrides.find(entry => entry.modifier_id === modifier.id)?.hidden_online ?? data?.hidden_online;
      return modifier.type === "MODIFIER" && !!modifier.id && !modifier.is_deleted && !hidden && !locationOverride?.sold_out &&
        !modifier.absent_at_location_ids?.includes(location) &&
        (modifier.present_at_all_locations !== false || modifier.present_at_location_ids?.includes(location)) &&
        data?.modifier_list_id === list.id && data?.name?.trim().toLowerCase() === drink.toLowerCase() &&
        price?.amount === 0 && price.currency === "AUD";
    });
    if (matches.length !== 1 || !matches[0].id) return null;
    if (Object.values(mapping).includes(matches[0].id)) return null;
    mapping[drink] = matches[0].id;
  }
  return mapping;
}
