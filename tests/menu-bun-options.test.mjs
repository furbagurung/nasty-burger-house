import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(".") && !/\.[a-z]+$/.test(specifier)) {
      specifier += ".ts";
    }
    return next(specifier, context);
  },
});

const { menuItems, modifierChoices, glutenFreeBunPrice } = await import("../app/data/menu.ts");
const { calculateLineUnitPrice, calculateCartSubtotal, validateOrderPayload, describeBoxBurgers } =
  await import("../app/lib/order.ts");
const { cartConfigurationKey, mergeIdenticalCartLines } = await import("../app/lib/cart-lines.ts");

function lineFor(itemId, changes = {}) {
  const item = menuItems.find((candidate) => candidate.id === itemId);
  assert.ok(item, itemId);
  return {
    lineId: "bun-" + itemId,
    itemId,
    quantity: 1,
    combo: false,
    modifiers: [],
    removedIngredients: [],
    boxBurgers: item.boxConfig ? Array(item.boxConfig.burgerCount).fill("og-nasty") : [],
    boxDrinks: item.boxConfig ? Array(item.boxConfig.drinkCount).fill("Coke") : [],
    ...changes,
  };
}

function payload(cart) {
  return {
    requestId: "bun-test-request-123456",
    customer: { name: "Bun Test", email: "test@example.com", phone: "0412345678" },
    notes: "",
    pickupMethod: "asap",
    paymentMethod: "square_checkout",
    cart,
    clientSubtotal: calculateCartSubtotal(cart),
  };
}

test("all burgers, including Monster Cheese, offer a $3 per-burger bun upgrade", () => {
  assert.equal(glutenFreeBunPrice, 3);
  const burgers = menuItems.filter((item) => item.category === "burgers" || item.id === "monster-cheese");
  assert.ok(burgers.length >= 6);
  for (const item of burgers) {
    assert.equal(calculateLineUnitPrice(lineFor(item.id, { bun: "regular" }), item), item.price);
    assert.equal(calculateLineUnitPrice(lineFor(item.id, { bun: "gluten-free" }), item), Math.round((item.price + 3) * 100) / 100);
    assert.equal(validateOrderPayload(payload([lineFor(item.id, { bun: "gluten-free" })])).ok, true);
  }
});

test("solo, duo and family boxes charge for each changed bun, including family kid burger", () => {
  const boxes = menuItems.filter((item) => Boolean(item.boxConfig));
  assert.equal(boxes.length, 3);
  for (const box of boxes) {
    const bunCount = box.boxConfig.burgerCount + (box.boxConfig.fixedBurgerIds?.length ?? 0);
    const allGlutenFree = lineFor(box.id, { boxBuns: Array(bunCount).fill("gluten-free") });
    assert.equal(Math.round(calculateLineUnitPrice(allGlutenFree, box) * 100), Math.round((box.price + bunCount * 3) * 100));
    assert.equal(validateOrderPayload(payload([allGlutenFree])).ok, true);
    assert.equal(describeBoxBurgers(allGlutenFree, box).length, bunCount);
    assert.ok(describeBoxBurgers(allGlutenFree, box).every((name) => name.includes("gluten-free bun")));
  }
  assert.deepEqual(menuItems.find((item) => item.id === "family-beast-box").boxConfig.fixedBurgerIds, ["monster-cheese"]);
});

test("cart totals charge each upgraded bun for every quantity and reject tampering", () => {
  const cart = [
    lineFor("og-nasty", { bun: "gluten-free", quantity: 3 }),
    lineFor("solo-beast-box", { boxBuns: ["gluten-free"], quantity: 2 }),
  ];
  assert.equal(calculateCartSubtotal(cart), 119.50);
  assert.equal(validateOrderPayload(payload(cart)).ok, true);
  const forged = { ...payload(cart), clientSubtotal: 14.90 * 3 + 29.90 * 2 };
  const result = validateOrderPayload(forged);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some((message) => /total changed/i.test(message)));
});

test("legacy regular-bun carts still validate and preserve the base price", () => {
  const line = lineFor("duo-beast-box");
  const item = menuItems.find((candidate) => candidate.id === line.itemId);
  assert.equal(calculateLineUnitPrice(line, item), item.price);
  assert.equal(validateOrderPayload(payload([line])).ok, true);
});

test("server rejects invalid bun counts, unsafe choices and old bacon extras", () => {
  assert.ok(!modifierChoices.some((modifier) => modifier.id === "bacon"));
  for (const badLine of [
    lineFor("og-nasty", { bun: "free" }),
    lineFor("duo-beast-box", { boxBuns: ["gluten-free"] }),
    lineFor("og-nasty", { modifiers: [{ id: "bacon", quantity: 1 }] }),
    lineFor("nasty-fries", { bun: "gluten-free" }),
  ]) {
    const result = validateOrderPayload(payload([badLine]));
    assert.equal(result.ok, false);
  }
});

test("cart merges only identical preparations and keeps box bun order", () => {
  const regular = lineFor("og-nasty", { bun: "regular", lineId: "a" });
  const gf = lineFor("og-nasty", { bun: "gluten-free", lineId: "b" });
  assert.notEqual(cartConfigurationKey(regular), cartConfigurationKey(gf));
  const merged = mergeIdenticalCartLines([gf, { ...gf, lineId: "c" }, regular]);
  assert.equal(merged.length, 2);
  assert.equal(merged.find((entry) => entry.bun === "gluten-free").quantity, 2);
  const box = lineFor("duo-beast-box", { boxBuns: ["regular", "gluten-free"] });
  assert.notEqual(cartConfigurationKey(box), cartConfigurationKey({ ...box, boxBuns: ["gluten-free", "regular"] }));
});

test("Square checkout uses server calculated unit prices and includes bun preparation in its line notes", () => {
  const source = readFileSync(new URL("../app/lib/square/checkout.ts", import.meta.url), "utf8");
  assert.match(source, /toCents\(line\.unitPrice\)/);
  assert.match(source, /line\.bun/);
  assert.match(source, /Gluten-free bun/);
  assert.match(source, /line\.beastBox\.burgers/);
  const paid = readFileSync(new URL("../app/lib/square/paid-order-notifications.ts", import.meta.url), "utf8");
  assert.match(paid, /bun: null/);
});

test("shared bun selector is accessible, compact on mobile, and avoids lengthy footer copy", () => {
  const component = readFileSync(new URL("../app/components/bun-choice-selector.tsx", import.meta.url), "utf8");
  const product = readFileSync(new URL("../app/components/product-detail-page.tsx", import.meta.url), "utf8");
  const homepage = readFileSync(new URL("../app/components/order-experience.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../app/product-customization-groups.css", import.meta.url), "utf8");

  assert.match(component, /<fieldset className="product-bun-section">/);
  assert.match(component, /<legend>Choose your bun<\/legend>/);
  assert.match(component, /type="radio"/);
  assert.match(component, /checked=\{selected\}/);
  assert.match(component, /onChange=\{\(\) => onChange\(choice\)\}/);
  assert.match(component, /Gluten-free bun/);
  assert.doesNotMatch(component, /Bun option only|shared preparation/i);
  assert.match(product, /<BunChoiceSelector/);
  assert.match(homepage, /<BunChoiceSelector/);
  assert.doesNotMatch(product, /Other ingredients or shared preparation may contain gluten/);
  assert.doesNotMatch(homepage, /Other ingredients or shared preparation may contain gluten/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /\.product-bun-options \{ grid-template-columns: minmax\(0, 1fr\)/);
  for (const token of ["--foreground", "--card", "--hot", "--ring"]) {
    assert.ok(css.includes(`var(${token})`), `Missing theme token ${token}`);
  }
});

test("product details show title and description before bun selector on mobile and desktop", () => {
  const css = readFileSync(new URL("../app/product-description-order.css", import.meta.url), "utf8");
  const component = readFileSync(new URL("../app/components/product-detail-page.tsx", import.meta.url), "utf8");
  const bunCss = readFileSync(new URL("../app/product-customization-groups.css", import.meta.url), "utf8");
  const directChildOrder = (className) => {
    const escaped = className.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
    const rule = new RegExp("> \\." + escaped + " \\{\\s*order: (\\d+);");
    const match = css.match(rule);
    assert.ok(match, `Missing order for ${className}`);
    return Number(match[1]);
  };
  assert.ok(directChildOrder("product-detail__heading-row") < directChildOrder("product-bun-section"));
  assert.ok(directChildOrder("product-detail__halal-note") < directChildOrder("product-bun-section"));
  assert.ok(directChildOrder("product-description--mobile") < directChildOrder("product-bun-section"));
  assert.ok(directChildOrder("product-bun-section") < directChildOrder("product-custom-section"));
  assert.ok(directChildOrder("product-custom-section") < directChildOrder("product-purchase-panel"));
  assert.match(css, /\.product-bun-section \+ \.product-custom-section/);
  assert.match(css, /height: clamp\(14rem, 58vw, 17rem\)/);
  assert.match(bunCss, /\.product-bun-option:has\(\.product-bun-option__input:focus-visible\)/);
  assert.ok(component.indexOf('<h1 id="product-title">') < component.indexOf('<BunChoiceSelector'));
});


test("menu v1.4.0 confirmed prices and meal upgrades match server checkout", () => {
  const expected = {"og-nasty":14.9,"peri-beast":14.5,"hooked":16.75,"green-beast":14.5,"bbq-beast":14.9,"dirty-eggplant":11.95,"buffalo-fury":11.95,"monster-cheese":10.90,"dino-nuggets":11.99,"solo-beast-box":29.9,"duo-beast-box":49.95,"mango-pudding":9.9};
  for (const [id, price] of Object.entries(expected)) {
    const item = menuItems.find((entry) => entry.id === id);
    assert.equal(item.price, price, id);
    assert.equal(calculateLineUnitPrice(lineFor(id), item), price, id);
  }
  for (const item of menuItems.filter((entry) => entry.category === "burgers" || entry.id === "monster-cheese")) {
    const line = lineFor(item.id, { combo: true, drink: "Coke" });
    assert.equal(calculateLineUnitPrice(line, item), Math.round((item.price + 4.99) * 100) / 100);
    assert.equal(validateOrderPayload(payload([line])).ok, true);
    assert.equal(validateOrderPayload({ ...payload([line]), clientSubtotal: item.price + 6.99 }).ok, false);
  }
  const fries = menuItems.find((entry) => entry.id === "nasty-fries");
  assert.equal(fries.price, 10);
  assert.equal(calculateLineUnitPrice(lineFor(fries.id, { combo: true, drink: "Coke" }), fries), 16.99);
});


test("Nashville items have confirmed prices and monthly combo requires a drink without a surcharge", () => {
  const burger = menuItems.find(item => item.id === "nashville-chicken-burger");
  const box = menuItems.find(item => item.id === "nashville-tenderloin-box");
  const combo = menuItems.find(item => item.id === "nashville-chicken-combo");
  assert.equal(burger.price, 13.95);
  assert.equal(box.price, 15.50);
  assert.equal(combo.price, 17.99);
  assert.equal(burger.image, "/images/final-menu-photo/nashville-chicken-v3.avif");
  assert.equal(box.image, "/images/final-menu-photo/nashville-tenderloin-box-v2.avif");
  assert.equal(combo.image, "/images/final-menu-photo/nashville-chicken-combo-v2.avif");
  assert.equal(menuItems.find(item => item.id === "green-beast").name, "Vegi Beast");
  const valid = lineFor(combo.id, { combo: true, drink: "Coke" });
  assert.equal(calculateCartSubtotal([valid]), 17.99);
  assert.equal(validateOrderPayload(payload([valid])).ok, true);
  assert.equal(validateOrderPayload(payload([lineFor(combo.id)])).ok, false);
  assert.equal(validateOrderPayload(payload([lineFor(combo.id, { combo: true })])).ok, false);
  assert.equal(validateOrderPayload({ ...payload([valid]), clientSubtotal: 13.95 }).ok, false);
  assert.equal(calculateCartSubtotal([lineFor(burger.id, { combo: true, drink: "Coke" })]), 18.94);
});

test("Nashville Tenderloin Box is a fixed item with no drink", () => {
  const box = menuItems.find(item => item.id === "nashville-tenderloin-box");
  assert.equal(Boolean(box.boxConfig), false);
  assert.equal(Boolean(box.includedCombo), false);
  assert.equal(Boolean(box.canUpgrade), false);
  assert.match(box.description, /No drink included/);
  const valid = lineFor(box.id);
  assert.equal(calculateCartSubtotal([valid]), 15.50);
  assert.equal(validateOrderPayload(payload([valid])).ok, true);
  for (const extra of [{ combo: true, drink: "Coke" }, { drink: "Coke" }, { boxDrinks: ["Coke"] }]) {
    assert.equal(validateOrderPayload(payload([lineFor(box.id, extra)])).ok, false);
  }
});

test("Monster Cheese uses the revised price and unchanged meal upgrade", () => {
  const plain = lineFor("monster-cheese");
  const meal = lineFor("monster-cheese", { combo: true, drink: "Coke" });
  assert.equal(calculateCartSubtotal([plain]), 10.90);
  assert.equal(calculateCartSubtotal([meal]), 15.89);
  assert.equal(validateOrderPayload(payload([plain])).ok, true);
});
