import { mondayBbqPromotion } from "./schedule";

export type MondaySquareMapping = { variationId: string; drinkModifiers: Record<string, string> };
type PromotionLine = { promotionId?: string; itemId: string; quantity: number; unitPrice: number; combo: { selected: boolean; drink?: string }; extras: readonly unknown[]; removedIngredients: readonly string[]; bun: string | null };

export function buildMondaySquareLine(line: PromotionLine, mapping: MondaySquareMapping | null) {
  if (line.promotionId === undefined) return null;
  const drink = line.combo.drink;
  if (!mapping?.variationId || line.promotionId !== mondayBbqPromotion.id ||
      line.itemId !== mondayBbqPromotion.baseItemId || !line.combo.selected ||
      !drink || !Object.prototype.hasOwnProperty.call(mapping.drinkModifiers, drink) ||
      !mapping.drinkModifiers[drink] || Math.round(line.unitPrice * 100) !== mondayBbqPromotion.priceCents ||
      !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20 ||
      line.extras.length || line.removedIngredients.length || line.bun !== "regular") {
    throw new Error("Monday promotion catalogue mapping or configuration is invalid.");
  }
  return {
    catalog_object_id: mapping.variationId,
    quantity: String(line.quantity),
    base_price_money: { amount: mondayBbqPromotion.priceCents, currency: "AUD" },
    modifiers: [{ catalog_object_id: mapping.drinkModifiers[drink], quantity: "1", base_price_money: { amount: 0, currency: "AUD" } }],
    note: "Monday BBQ Beast Combo · " + drink,
  };
}
