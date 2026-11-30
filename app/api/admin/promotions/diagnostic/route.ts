import { verifyAdmin } from "@/app/lib/admin-auth";
import { adultDrinkChoices } from "@/app/data/menu";
import { getSquareConfig, squareRequest, SquareApiError } from "@/app/lib/square/api";
import { mondayBbqSquareItemId, resolveMondayBbqVariation, resolveMondayDrinkModifiers, type CatalogObject } from "@/app/lib/promotions/catalogue";
import { readMondayOnlineEligibility } from "@/app/lib/promotions/service";

export const dynamic = "force-dynamic";
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });

export async function GET() {
  const auth = await verifyAdmin();
  if (!auth.ok) return reply({ error: "Admin access required." }, auth.reason === "unauthenticated" ? 401 : 403);
  const square = getSquareConfig();
  const preferredId = process.env.NBH_MONDAY_BBQ_SQUARE_VARIATION_ID?.trim() || undefined;
  const config = { environment: square.environment, apiVersion: square.apiVersion, tokenConfigured: Boolean(square.accessToken), locationId: square.locationId, preferredVariationId: preferredId ?? null };
  if (!square.accessToken || !square.locationId) return reply({ config, error: "Square configuration incomplete." }, 503);
  try {
    const result = await squareRequest<{ object?: CatalogObject; related_objects?: CatalogObject[] }>(
      "/v2/catalog/object/" + encodeURIComponent(mondayBbqSquareItemId) + "?include_related_objects=true"
    );
    const item = result.object;
    const related = result.related_objects ?? [];
    const location = square.locationId;
    const presence = (object: CatalogObject) => ({
      deleted: object.is_deleted ?? null,
      allLocations: object.present_at_all_locations ?? null,
      explicitlyPresent: object.present_at_location_ids?.includes(location) ?? false,
      explicitlyAbsent: object.absent_at_location_ids?.includes(location) ?? false,
    });
    const variationId = resolveMondayBbqVariation(item, mondayBbqSquareItemId, location, preferredId);
    const drinks = item ? resolveMondayDrinkModifiers(item, related, location, adultDrinkChoices) : null;
    const eligibility = await readMondayOnlineEligibility();
    return reply({
      checkedAt: new Date().toISOString(), config, api: { ok: true },
      expected: { itemId: mondayBbqSquareItemId, name: "BBQ BEAST COMBO", priceCents: 1899, currency: "AUD", drinks: adultDrinkChoices },
      item: item ? { id: item.id, type: item.type, name: item.item_data?.name, ...presence(item),
        variations: (item.item_data?.variations ?? []).map(v => ({
          id: v.id, type: v.type, parentId: v.item_variation_data?.item_id, ...presence(v),
          sellable: v.item_variation_data?.sellable ?? null,
          pricingType: v.item_variation_data?.pricing_type ?? null,
          price: v.item_variation_data?.price_money ?? null,
          locationOverride: v.item_variation_data?.location_overrides?.find(o => o.location_id === location) ?? null,
        })),
        attachedModifierLists: (item.item_data?.modifier_list_info ?? []).map(m => ({ id: m.modifier_list_id, enabled: m.enabled ?? null, overrides: m.modifier_overrides ?? [] })),
      } : null,
      relatedObjectTypes: related.map(o => ({ id: o.id, type: o.type })),
      modifierLists: related.filter(o => o.type === "MODIFIER_LIST").map(o => ({
        id: o.id, name: o.modifier_list_data?.name, ...presence(o),
        modifiers: (o.modifier_list_data?.modifiers ?? []).map(m => ({
          id: m.id, type: m.type, name: m.modifier_data?.name, listId: m.modifier_data?.modifier_list_id ?? null, ...presence(m),
          hiddenOnline: m.modifier_data?.hidden_online ?? null, price: m.modifier_data?.price_money ?? null,
          locationOverride: m.modifier_data?.location_overrides?.find(x => x.location_id === location) ?? null,
        })),
      })),
      checks: { variationVerified: Boolean(variationId), variationId, drinksVerified: Boolean(drinks), drinkMapping: drinks, eligibility: { reason: eligibility.reason, purchasable: eligibility.purchasable } },
    });
  } catch (error) {
    return reply({ config, api: { ok: false, status: error instanceof SquareApiError ? error.status : null, codes: error instanceof SquareApiError ? error.errors.map(e => e.code) : [], requestId: error instanceof SquareApiError ? error.requestId : null }, error: "Catalogue diagnostic request failed." }, 503);
  }
}
