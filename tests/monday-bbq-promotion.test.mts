import assert from "node:assert/strict";
import test from "node:test";
import { mondayBbqPromotion, resolveMondayBbqPromotion, resolveMondayWalkInPromotion } from "../app/lib/promotions/schedule";

const configured = { enabled: true, squareVariationId: "test-variation", catalogueVerified: true };
const open = { acceptingOrders: true };
const monday = new Date("2026-11-30T02:00:00Z");

test("Monday offer price is 1899 AUD cents and earns loyalty", () => {
  assert.equal(mondayBbqPromotion.priceCents, 1899);
  assert.equal(mondayBbqPromotion.earnsLoyalty, true);
});
test("Sydney Monday is active", () => {
  assert.deepEqual(resolveMondayBbqPromotion(configured, open, monday), { visible: true, purchasable: true, reason: "active" });
});
test("Sydney midnight boundary in daylight saving time", () => {
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date("2026-11-29T12:59:59Z")).visible, false);
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date("2026-11-29T13:00:00Z")).visible, true);
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date("2026-11-30T13:00:00Z")).visible, false);
});
test("Sydney midnight boundary in standard time", () => {
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date("2026-07-05T13:59:59Z")).visible, false);
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date("2026-07-05T14:00:00Z")).visible, true);
});
test("shop closure blocks purchases", () => {
  assert.deepEqual(resolveMondayBbqPromotion(configured, { acceptingOrders: false }, monday), { visible: true, purchasable: false, reason: "shop-closed" });
});
test("disabled campaign is hidden", () => {
  assert.equal(resolveMondayBbqPromotion({ ...configured, enabled: false }, open, monday).visible, false);
});
test("catalogue mapping must be verified", () => {
  assert.equal(resolveMondayBbqPromotion({ ...configured, catalogueVerified: false }, open, monday).purchasable, false);
  assert.equal(resolveMondayBbqPromotion({ ...configured, squareVariationId: null }, open, monday).purchasable, false);
});
test("invalid time fails closed", () => {
  assert.equal(resolveMondayBbqPromotion(configured, open, new Date(NaN)).purchasable, false);
});

test("walk-in promotion visible on open Monday without Square mapping but cannot accept online payments", () => {
  assert.deepEqual(resolveMondayWalkInPromotion(true, open, monday), { visible: true, purchasable: false, reason: "active" });
});
test("walk-in promotion hidden when disabled, closed, or outside Monday", () => {
  assert.equal(resolveMondayWalkInPromotion(false, open, monday).visible, false);
  assert.equal(resolveMondayWalkInPromotion(true, { acceptingOrders: false }, monday).visible, false);
  assert.equal(resolveMondayWalkInPromotion(true, open, new Date("2026-11-30T13:00:00Z")).visible, false);
  assert.equal(resolveMondayWalkInPromotion(true, open, new Date(NaN)).visible, false);
});
