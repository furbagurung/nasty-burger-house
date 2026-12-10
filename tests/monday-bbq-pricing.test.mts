import assert from "node:assert/strict";
import test from "node:test";
import { mergeIdenticalCartLines } from "../app/lib/cart-lines";
import { calculateCartSubtotal, validateOrderPayload, type CartLine } from "../app/lib/order";

const line: CartLine = {
  lineId: "test-line", itemId: "bbq-beast", quantity: 1, combo: true,
  drink: "Coke", modifiers: [], removedIngredients: [], boxBurgers: [], boxDrinks: [],
  bun: "regular", promotionId: "monday-bbq-beast",
};
function validate(cart: unknown[], clientSubtotal: number) {
  return validateOrderPayload({
    requestId: "test-order-123", customer: { name: "Test Customer", email: "test@example.com", phone: "0400000000" },
    pickupMethod: "asap", cart, clientSubtotal,
  });
}
test("regular burger and combo retain normal prices", () => {
  assert.equal(calculateCartSubtotal([{ ...line, promotionId: undefined }]), 19.89);
  assert.equal(calculateCartSubtotal([{ ...line, promotionId: undefined, combo: false, drink: undefined }]), 14.90);
});
test("promotion pricing and mixed cart", () => {
  assert.equal(calculateCartSubtotal([line]), 18.99);
  assert.equal(calculateCartSubtotal([{ ...line, quantity: 2 }]), 37.98);
  assert.equal(calculateCartSubtotal([line, { ...line, lineId: "regular", promotionId: undefined }]), 38.88);
  const result = validate([line], 18.99);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.order.cart[0].promotionId, "monday-bbq-beast");
});
test("all standard drinks accepted", () => {
  for (const drink of ["Sprite", "Coke", "Coke No Sugar", "Fanta", "Water"]) assert.equal(validate([{ ...line, drink }], 18.99).ok, true);
});
test("reject tampered promotion, product, combo, drinks, extras and bun", () => {
  for (const change of [
    { promotionId: "fake" }, { itemId: "og-nasty" }, { combo: false, drink: undefined },
    { drink: "Invalid" }, { modifiers: [{ id: "cheese", quantity: 1 }] }, { bun: "gluten-free" },
  ]) assert.equal(validate([{ ...line, ...change }], 18.99).ok, false);
  assert.equal(validate([line], 1).ok, false);
});

test("regular and promotional combos remain separate when merging cart lines", () => {
  const regular = { ...line, lineId: "regular", promotionId: undefined };
  const merged = mergeIdenticalCartLines([regular, line, { ...line, lineId: "another-promo" }]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].quantity, 1);
  assert.equal(merged[1].quantity, 2);
  assert.equal(calculateCartSubtotal(merged), 57.87);
});

import { buildMondaySquareLine } from "../app/lib/promotions/checkout-line";
const mappedLine = { promotionId: "monday-bbq-beast", itemId: "bbq-beast", quantity: 2, unitPrice: 18.99, combo: { selected: true, drink: "Coke" }, extras: [], removedIngredients: [], bun: "regular" };
const mapping = { variationId: "variation-test", drinkModifiers: { Coke: "modifier-test" } };
test("Square promotional line uses catalogue variation and zero-cost drink", () => {
  assert.deepEqual(buildMondaySquareLine(mappedLine, mapping), { catalog_object_id: "variation-test", quantity: "2", base_price_money: { amount: 1899, currency: "AUD" }, modifiers: [{ catalog_object_id: "modifier-test", quantity: "1", base_price_money: { amount: 0, currency: "AUD" } }], note: "Monday BBQ Beast Combo · Coke" });
});
test("Square promotional mapping rejects missing mapping, unknown drink and wrong price", () => {
  assert.throws(() => buildMondaySquareLine(mappedLine, null));
  assert.throws(() => buildMondaySquareLine({ ...mappedLine, combo: { selected: true, drink: "Invalid" } }, mapping));
  assert.throws(() => buildMondaySquareLine({ ...mappedLine, unitPrice: 1 }, mapping));
  assert.equal(buildMondaySquareLine({ ...mappedLine, promotionId: undefined }, null), null);
});

import { resolveMondayDrinkModifiers, type CatalogObject } from "../app/lib/promotions/catalogue";
const drinks = ["Coke", "Coke No Sugar", "Fanta", "Sprite", "Water"];
const catalogueItem: CatalogObject = { item_data: { modifier_list_info: [{ modifier_list_id: "beverages", enabled: true }] } };
function beverages(amount = 0): CatalogObject {
  return { id: "beverages", type: "MODIFIER_LIST", modifier_list_data: { name: "Beverage Selection Beast Bites", modifiers: drinks.map((name, index) => ({ id: "drink-" + index, type: "MODIFIER", modifier_data: { name, modifier_list_id: "beverages", price_money: { amount, currency: "AUD" } } })) } };
}
test("all five drinks map uniquely to their Square modifier IDs", () => {
  assert.deepEqual(resolveMondayDrinkModifiers(catalogueItem, [beverages()], "location", drinks), Object.fromEntries(drinks.map((name, index) => [name, "drink-" + index])));
});
test("paid, hidden, sold-out or duplicate beverage mappings fail closed", () => {
  assert.equal(resolveMondayDrinkModifiers(catalogueItem, [beverages(100)], "location", drinks), null);
  const list = beverages();
  list.modifier_list_data!.modifiers![0].modifier_data!.location_overrides = [{ location_id: "location", sold_out: true }];
  assert.equal(resolveMondayDrinkModifiers(catalogueItem, [list], "location", drinks), null);
  const hidden = beverages();
  hidden.modifier_list_data!.modifiers![0].modifier_data!.hidden_online = true;
  assert.equal(resolveMondayDrinkModifiers(catalogueItem, [hidden], "location", drinks), null);
  const duplicate = beverages();
  duplicate.modifier_list_data!.modifiers!.push({ ...duplicate.modifier_list_data!.modifiers![0], id: "duplicate" });
  assert.equal(resolveMondayDrinkModifiers(catalogueItem, [duplicate], "location", drinks), null);
});

test("native Monday product always has promotional identity, fixed price and required drink", () => {
  const native = { ...line, itemId: "monday-bbq-beast", promotionId: undefined };
  assert.equal(calculateCartSubtotal([native]), 18.99);
  const result = validate([native], 18.99);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.order.cart[0].promotionId, "monday-bbq-beast");
  assert.equal(validate([{ ...native, combo: false, drink: undefined }], 18.99).ok, false);
  assert.equal(validate([{ ...native, drink: "Invalid" }], 18.99).ok, false);
  assert.equal(validate([native], 1).ok, false);
});

import { resolveWednesdayPromotion, weeklyCheckoutRejection } from "../app/lib/promotions/schedule";
test("Wednesday native combo requires its own identity and fixed price",()=>{
 const wed={...line,itemId:"wednesday-peri-beast",promotionId:undefined};
 const result=validate([wed],18.99);
 assert.equal(result.ok,true);
 if(result.ok) assert.equal(result.order.cart[0].promotionId,"wednesday-peri-beast");
 for(const change of [{promotionId:"monday-bbq-beast"},{combo:false,drink:undefined},{drink:"Invalid"},{bun:"gluten-free"}]) assert.equal(validate([{...wed,...change}],18.99).ok,false);
 assert.equal(validate([wed],1).ok,false);
 assert.equal(validate([{...line,itemId:"peri-beast",promotionId:"wednesday-peri-beast"}],18.99).ok,false);
});
test("Wednesday Sydney midnight boundary and closed or disabled campaign",()=>{
 const open={acceptingOrders:true};
 const before=new Date("2026-12-01T12:59:59Z"),start=new Date("2026-12-01T13:00:00Z"),end=new Date("2026-12-02T13:00:00Z");
 assert.equal(resolveWednesdayPromotion(true,open,before).visible,false);
 assert.equal(resolveWednesdayPromotion(true,open,start).reason,"active");
 assert.equal(resolveWednesdayPromotion(true,open,end).visible,false);
 assert.equal(resolveWednesdayPromotion(false,open,start).visible,false);
 const closed=resolveWednesdayPromotion(true,{acceptingOrders:false},start);
 assert.equal(closed.visible,true);
 assert.ok(weeklyCheckoutRejection("wednesday-peri-beast",closed));
 assert.equal(weeklyCheckoutRejection("wednesday-peri-beast",{visible:true,purchasable:true,reason:"active"}),null);
});

import { applyWednesdayOrderControl } from "../app/lib/promotions/schedule";
test("Wednesday order switch independently blocks checkout without hiding the scheduled banner",()=>{
 const scheduled=resolveWednesdayPromotion(true,{acceptingOrders:true},new Date("2026-12-02T01:00:00Z"));
 const off=applyWednesdayOrderControl(scheduled,false,true);
 assert.equal(off.visible,true);assert.equal(off.purchasable,false);
 assert.ok(weeklyCheckoutRejection("wednesday-peri-beast",off));
 assert.equal(applyWednesdayOrderControl(scheduled,true,true).purchasable,true);
 assert.equal(applyWednesdayOrderControl(scheduled,true,false).purchasable,false);
 const closed=resolveWednesdayPromotion(true,{acceptingOrders:false},new Date("2026-12-02T01:00:00Z"));
 assert.equal(applyWednesdayOrderControl(closed,true,true).purchasable,false);
});

import { summarizePromotionSales, type SaleOrder } from "../app/lib/promotions/sales-summary";
test("Promotion sales count completed website orders once and only matching promo lines",()=>{
 const sale:SaleOrder={id:"1",reference_id:"NBH-12345678",state:"COMPLETED",closed_at:"2026-12-02T02:00:00Z",metadata:{nbh_promotion:"wednesday-peri-beast"},line_items:[{name:"Wednesday Peri Beast Combo",quantity:"2",total_money:{amount:3798,currency:"AUD"}},{name:"Nasty Fries",quantity:"1",total_money:{amount:500,currency:"AUD"}}]};
 const report=summarizePromotionSales([sale,sale,{...sale,id:"2",state:"OPEN"},{...sale,id:"3",metadata:{}},{...sale,id:"4",closed_at:"2026-12-03T00:00:00Z"},{...sale,id:"5",reference_id:"POS"}],"2026-12-02T00:00:00Z","2026-12-03T00:00:00Z");
 assert.equal(report.totalOrders,1);assert.equal(report.totalQuantity,2);assert.equal(report.totalRevenueCents,3798);assert.equal(report.offers[0].quantity,0);assert.equal(report.offers[1].quantity,2);
});
