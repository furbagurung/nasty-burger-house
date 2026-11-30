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
  assert.equal(calculateCartSubtotal([{ ...line, promotionId: undefined }]), 25.99);
  assert.equal(calculateCartSubtotal([{ ...line, promotionId: undefined, combo: false, drink: undefined }]), 19);
});
test("promotion pricing and mixed cart", () => {
  assert.equal(calculateCartSubtotal([line]), 18.99);
  assert.equal(calculateCartSubtotal([{ ...line, quantity: 2 }]), 37.98);
  assert.equal(calculateCartSubtotal([line, { ...line, lineId: "regular", promotionId: undefined }]), 44.98);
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
  assert.equal(calculateCartSubtotal(merged), 63.97);
});
