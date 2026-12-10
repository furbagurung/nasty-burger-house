"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { drawerMotion } from "../lib/drawer-motion";
import { FooterUtilityLinks } from "./footer-legal-links";
import Link from "next/link";
import {
  Check,
  ShoppingBag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  adultDrinkChoices,
  getComboUpgradePrice,
  monthlyBeastId,
  monthlyBeastBaseId,
  glutenFreeBunPrice,
  kidsDrinkChoices,
  menuItems,
  modifierChoices,
  sauceModifierIds,
  type BunChoice,
  type MenuItem,
} from "../data/menu";
import { findMenuPageCategory } from "../data/menu-pages";
import { calculateBunUpgradePrice, type CartLine } from "../lib/order";
import { mergeIdenticalCartLines } from "../lib/cart-lines";
import CatalogueMobileMenu from "./catalogue-mobile-menu";
import MenuItemMedia from "./menu-item-media";
import ButtonWithIcon from "@/components/ui/button-witn-icon";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import BunChoiceSelector from "./bun-choice-selector";
import { getWeeklyPromotion } from "../lib/promotions/schedule";
import { useMondayPromotionState } from "./monday-promotion-banner";
import { useMenuAvailability } from "./use-menu-availability";

type ProductDetailPageProps = {
  item: MenuItem;
};

const CART_STORAGE_KEY = "nasty-burger-cart-v2";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "AUD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const modifierThumbnails: Record<string, string> = {
  "beef-patty": "/images/extras/buff-patty.webp",
  "chicken-patty": "/images/extras/chicken-patty.webp",
  cheese: "/images/extras/american-cheese.webp",
  "house-sauce": "/images/extras/sauce.webp",
  "signature-sauce": "/images/extras/sauce.webp",
  "garlic-aioli": "/images/extras/Garlic aioli.webp",
  "jalapeno-mint-mayo": "/images/extras/Jalapeño mint mayo.webp",
  "tartare-sauce": "/images/extras/tartare-sauce.webp",
  "tomato-sauce": "/images/extras/tomato sauce.webp",
};

const ingredientThumbnails: Record<string, string> = {
  "American cheese": "/images/extras/american-cheese.webp",
  "Cabbage slaw": "/images/extras/cabbage-slaw.webp",
  "Creamy mayo": "/images/extras/mayo.webp",
  "Jalapeño mint mayo": "/images/extras/Jalapeño mint mayo.webp",
  "Garlic aioli": "/images/extras/Garlic aioli.webp",
  "Tartare sauce": "/images/extras/tartare-sauce.webp",
  "NBH Signature Sauce": "/images/extras/sauce.webp",
  "NBH seasoning": "/images/extras/NBH-seasoning.webp",
  "Pickled onion": "/images/extras/pickled-onions.webp",
  "Fresh coriander": "/images/extras/fresh-corriander.webp",
  "Crispy fried onion": "/images/extras/fried-onions.webp",
  "BBQ Sauce": "/images/extras/sauce.webp",
  "Buffalo Fury sauce": "/images/extras/sauce.webp",
  "Blue cheese sauce": "/images/extras/sauce.webp",
  "Tomato sauce": "/images/extras/tomato sauce.webp",
  Tomato: "/images/extras/tomato.webp",
};

const modifierIngredientAliases: Record<string, string[]> = {
  cheese: ["american cheese"],
  "house-sauce": ["nbh signature sauce", "house sauce"],
  "beef-patty": ["beef patty", "smashed beef patty"],
  "chicken-patty": ["chicken patty", "chicken"],
};

const sauceModifierSet = new Set<string>(sauceModifierIds);

function modifierThumbnail(id: string, item: MenuItem) {
  return modifierThumbnails[id] ?? item.image ?? "/images/extras/sauce.webp";
}

function ingredientThumbnail(ingredient: string, item: MenuItem) {
  return ingredientThumbnails[ingredient] ?? item.image ?? "/images/extras/sauce.webp";
}

function modifierRepeatsIngredient(id: string, ingredients: string[]) {
  const aliases = modifierIngredientAliases[id] ?? [];
  const normalizedIngredients = ingredients.map((ingredient) => ingredient.toLowerCase());
  return aliases.some((alias) => normalizedIngredients.includes(alias));
}

function drinkThumbnail(choice: string) {
  return menuItems.find(
    (entry) => entry.category === "drinks" && entry.name === choice,
  )?.image;
}

function drinkInitials(choice: string) {
  if (choice === "Solo Can") return "SOLO";
  return choice
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
}

function readStoredCart(): CartLine[] {
  try {
    const stored = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
}

export default function ProductDetailPage({ item: catalogueItem }: ProductDetailPageProps) {
  const { soldOutIds, ready: availabilityReady } = useMenuAvailability();
  const soldOutSet = new Set(soldOutIds);
  const fixedCombo = catalogueItem.includedCombo === true;
  const promotion = getWeeklyPromotion(catalogueItem.id);
  const { offer: mondayOffer, wednesdayOffer, productImages, loading: promotionLoading } = useMondayPromotionState(undefined, Boolean(promotion));
  const offer = promotion?.weekday === "Wed" ? wednesdayOffer : mondayOffer;
  const item = { ...catalogueItem, image: promotion ? productImages?.[promotion.id] || catalogueItem.image : catalogueItem.image, soldOut: soldOutSet.has(catalogueItem.id) || Boolean(promotion && soldOutSet.has(promotion.baseItemId)) || (catalogueItem.id === monthlyBeastId && soldOutSet.has(monthlyBeastBaseId)) };
  const category = findMenuPageCategory(item.category);
  const drinkSoldOut = (name: string) => soldOutSet.has(name.toLowerCase().replaceAll(" ", "-"));
  const [quantity, setQuantity] = useState(1);
  const [comboUpgrade, setIsCombo] = useState(false);
  const isCombo = fixedCombo || comboUpgrade;
  const reducedMotion = useReducedMotion();
  const transitions = drawerMotion(reducedMotion !== false);
  const press = reducedMotion !== false ? undefined : { scale: 0.97 };
  const [drink, setDrink] = useState("");
  const [isDrinkDrawerOpen, setIsDrinkDrawerOpen] = useState(false);
  const [isExtrasDrawerOpen, setIsExtrasDrawerOpen] = useState(false);
  const [isBoxDrawerOpen, setIsBoxDrawerOpen] = useState(false);
  const [modifierQuantities, setModifierQuantities] = useState<Record<string, number>>({});
  const [removedIngredients, setRemovedIngredients] = useState<string[]>([]);
  const [boxBurgers, setBoxBurgers] = useState<string[]>([]);
  const [boxDrinks, setBoxDrinks] = useState<string[]>([]);
  const [bun, setBun] = useState<BunChoice>("regular");
  const [boxBuns, setBoxBuns] = useState<BunChoice[]>([]);
  const [fixedBoxBuns, setFixedBoxBuns] = useState<BunChoice[]>(
    () => item.boxConfig?.fixedBurgerIds?.map(() => "regular") ?? [],
  );
  const [selectionError, setSelectionError] = useState("");
  const [addedToCart, setAddedToCart] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      setCartCount(
        readStoredCart().reduce(
          (sum, line) => sum + (Number.isFinite(line.quantity) ? Math.max(0, line.quantity) : 0),
          0,
        ),
      );
    };

    updateCount();
    window.addEventListener("nasty-cart-updated", updateCount);
    window.addEventListener("storage", updateCount);
    return () => {
      window.removeEventListener("nasty-cart-updated", updateCount);
      window.removeEventListener("storage", updateCount);
    };
  }, []);

  const availableModifiers = modifierChoices.filter((modifier) =>
    item.modifierIds?.includes(modifier.id),
  );
  const removableIngredients = item.removableIngredients ?? [];
  const foodAddOnModifiers = availableModifiers.filter(
    (modifier) =>
      !sauceModifierSet.has(modifier.id) &&
      !modifierRepeatsIngredient(modifier.id, removableIngredients),
  );
  const sauceAddOnModifiers = availableModifiers.filter((modifier) =>
    sauceModifierSet.has(modifier.id),
  );
  const addOnModifiers = [...foodAddOnModifiers, ...sauceAddOnModifiers];
  const drinks = (item.isKidsItem ? kidsDrinkChoices : adultDrinkChoices).filter((name) => !drinkSoldOut(name));
  const burgerChoices = menuItems.filter((entry) => entry.category === "burgers" && !soldOutSet.has(entry.id));

  useEffect(() => {
    if (!isDrinkDrawerOpen && !isExtrasDrawerOpen && !isBoxDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrinkDrawerOpen(false);
        setIsExtrasDrawerOpen(false);
        setIsBoxDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isDrinkDrawerOpen, isExtrasDrawerOpen, isBoxDrawerOpen]);

  const extrasPrice = addOnModifiers.reduce(
    (total, modifier) => total + modifier.price * (modifierQuantities[modifier.id] ?? 0),
    0,
  );
  const boxBunChoices = [...boxBuns, ...fixedBoxBuns];
  const bunSurcharge = calculateBunUpgradePrice(
    item.category === "burgers" || item.id === "monster-cheese" ? bun : undefined,
    item.boxConfig ? boxBunChoices : undefined,
  );
  const unitPrice = item.price + extrasPrice + (isCombo && !fixedCombo ? getComboUpgradePrice(item) : 0) + bunSurcharge;

  const totalPrice = unitPrice * quantity;
  const selectedExtrasCount = addOnModifiers.reduce(
    (total, modifier) => total + (modifierQuantities[modifier.id] ?? 0),
    0,
  );
  const selectedExtrasPrice = addOnModifiers.reduce(
    (total, modifier) => total + modifier.price * (modifierQuantities[modifier.id] ?? 0),
    0,
  );
  const removedIngredientsCount = removedIngredients.length;
  const hasDrawerOptions = addOnModifiers.length > 0 || removableIngredients.length > 0;

  function changeModifier(id: string, amount: number) {
    setModifierQuantities((current) => ({
      ...current,
      [id]: Math.max(0, Math.min(10, (current[id] ?? 0) + amount)),
    }));
    setAddedToCart(false);
  }

  function toggleIngredient(ingredient: string) {
    setRemovedIngredients((current) =>
      current.includes(ingredient)
        ? current.filter((entry) => entry !== ingredient)
        : [...current, ingredient],
    );
    setAddedToCart(false);
  }

  function changeBoxSelection(type: "burger" | "drink", value: string, amount: number) {
    if (!item.boxConfig) return;
    const source = type === "burger" ? boxBurgers : boxDrinks;
    const maximum = type === "burger" ? item.boxConfig.burgerCount : item.boxConfig.drinkCount;
    const next = [...source];
    const nextBuns = [...boxBuns];

    if (amount > 0 && (type === "burger" ? soldOutSet.has(value) : drinkSoldOut(value))) return;
    if (amount > 0 && next.length < maximum) {
      next.push(value);
      if (type === "burger") nextBuns.push("regular");
    }
    if (amount < 0) {
      const index = next.lastIndexOf(value);
      if (index >= 0) {
        next.splice(index, 1);
        if (type === "burger") nextBuns.splice(index, 1);
      }
    }

    if (type === "burger") {
      setBoxBurgers(next);
      setBoxBuns(nextBuns);
    }
    else setBoxDrinks(next);
    setSelectionError("");
    setAddedToCart(false);
  }

  function countSelection(values: string[], value: string) {
    return values.filter((entry) => entry === value).length;
  }

  function toggleCombo() {
    if (isCombo) {
      setIsCombo(false);
      setDrink("");
      setIsDrinkDrawerOpen(false);
    } else {
      setIsCombo(true);
      setIsExtrasDrawerOpen(false);
      setIsBoxDrawerOpen(false);
      setIsDrinkDrawerOpen(true);
    }
    setSelectionError("");
    setAddedToCart(false);
  }

  function chooseDrink(choice: string) {
    if (drinkSoldOut(choice)) return;
    setDrink(choice);
    setSelectionError("");
    setAddedToCart(false);
    setIsDrinkDrawerOpen(false);
  }

  function openExtrasDrawer() {
    setIsDrinkDrawerOpen(false);
    setIsBoxDrawerOpen(false);
    setIsExtrasDrawerOpen(true);
  }

  function openBoxDrawer() {
    setIsDrinkDrawerOpen(false);
    setIsExtrasDrawerOpen(false);
    setIsBoxDrawerOpen(true);
  }

  function addToCart() {
    if (promotion && !offer?.purchasable) { setSelectionError("The weekly deal is not currently available."); return; }
    if (!availabilityReady) {
      setSelectionError("We could not verify stock yet. Please try again shortly.");
      return;
    }
    if (item.soldOut) {
      setSelectionError("This product is sold out.");
      return;
    }
    if ((isCombo && drink && drinkSoldOut(drink)) ||
        boxBurgers.some((id) => soldOutSet.has(id)) ||
        boxDrinks.some((name) => drinkSoldOut(name))) {
      setSelectionError("A selected item is sold out. Please choose available options.");
      return;
    }
    if (isCombo && !drink) {
      setSelectionError("Choose a drink for your Beast Combo before adding it to the cart.");
      setIsExtrasDrawerOpen(false);
      setIsBoxDrawerOpen(false);
      if (!fixedCombo) setIsDrinkDrawerOpen(true);
      return;
    }

    if (item.boxConfig && boxBurgers.length !== item.boxConfig.burgerCount) {
      setSelectionError(`Choose ${item.boxConfig.burgerCount} burger${item.boxConfig.burgerCount === 1 ? "" : "s"} for this Beast Box.`);
      setIsBoxDrawerOpen(true);
      return;
    }

    if (item.boxConfig && boxDrinks.length !== item.boxConfig.drinkCount) {
      setSelectionError(`Choose ${item.boxConfig.drinkCount} drink${item.boxConfig.drinkCount === 1 ? "" : "s"} for this Beast Box.`);
      setIsBoxDrawerOpen(true);
      return;
    }

    const line: CartLine = {
      lineId: crypto.randomUUID(),
      itemId: item.id,
      ...(promotion ? { promotionId: promotion.id } : {}),
      quantity,
      combo: isCombo,
      drink: isCombo ? drink : undefined,
      modifiers: Object.entries(modifierQuantities)
        .filter(([, selectedQuantity]) => selectedQuantity > 0)
        .map(([id, selectedQuantity]) => ({ id, quantity: selectedQuantity })),
      removedIngredients,
      boxBurgers,
      boxDrinks,
      bun,
      boxBuns: item.boxConfig ? boxBunChoices : [],
    };

    // Merge only when product, extras, removals, combo drink and box choices match.
    const nextCart = mergeIdenticalCartLines([...readStoredCart(), line]);
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextCart));
    window.dispatchEvent(new Event("nasty-cart-updated"));
    setSelectionError("");
    setAddedToCart(true);
  }

  const selectedDrinkImage = drink ? drinkThumbnail(drink) : undefined;

  return (
    <div className="catalogue-shell product-page-shell product-page-premium">
      <header className="catalogue-header product-page-header">
        <CatalogueMobileMenu />
        <Link className="catalogue-logo" href="/" aria-label="Nasty Burger House home">
          <Image src="/logo.webp" alt="" width={256} height={256} priority />
        </Link>

        <nav className="catalogue-desktop-nav" aria-label="Primary navigation">
          <Link href="/">Home</Link>
          <Link className="is-active" href="/menu/burgers">Menu</Link>
          <Link href="/#beast-month">What&apos;s New</Link>
          <Link href="/?loyalty=1">Drip Points</Link>
        </nav>

        <div className="catalogue-header-actions">
          <Link className="product-cart-link" href="/cart">
            <ShoppingBag size={18} strokeWidth={1.8} aria-hidden="true" />
            Cart
          </Link>
        </div>
      </header>

      <main className="product-detail product-detail--premium">
        <div className="product-mobile-topbar">
          <Link className="product-mobile-back" href={`/menu/${item.category}`} aria-label="Back to menu">
            <span aria-hidden="true">←</span>
          </Link>
          <strong>Details</strong>
          <Link className="product-mobile-cart" href="/cart" aria-label={`View cart, ${cartCount} items`}>
            <ShoppingBag size={19} strokeWidth={1.8} aria-hidden="true" />
            {cartCount > 0 && <span className="product-mobile-cart-count" aria-hidden="true">{cartCount > 99 ? "99+" : cartCount}</span>}
          </Link>
        </div>
        <nav className="product-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/menu/burgers">Menu</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/menu/${item.category}`}>{category?.label ?? "Menu"}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{item.name}</span>
        </nav>

        <div className="product-detail__layout product-detail__layout--premium">
          <section className="product-detail__visual" aria-label={`${item.name} image`}>
            <div className="product-detail__media product-detail__media--premium">
              <MenuItemMedia
                item={item}
                sizes="(max-width: 900px) 100vw, 54vw"
                priority
                fit="contain"
              />
            </div>
            <div className="product-detail__visual-note">
              <span>{category?.label ?? "Nasty Burger House"}</span>
              <strong>Made nasty. Served fresh.</strong>
            </div>
          </section>

          <section className="product-detail__content product-detail__content--premium" aria-labelledby="product-title">
            <div className="product-detail__heading-row">
              <div>
                <p className="eyebrow">{category?.label ?? "Nasty Burger House menu"}</p>
                <div className="product-mobile-title-line">
                  <h1 id="product-title">{item.name}</h1>
                  {item.dietaryTags && item.dietaryTags.length > 0 && (
                    <div className="product-mobile-title-tags" aria-label="Dietary information">
                      {item.dietaryTags.map((tag) => (
                        <span key={tag}>
                          {tag === "Halal" ? (
                            <Image src="/images/Halal_logo.svg" alt="" width={19} height={19} aria-hidden="true" />
                          ) : tag === "Vegetarian" ? (
                            <Image src="/images/veg-icon.png" alt="" width={19} height={19} aria-hidden="true" />
                          ) : (
                            <Check size={14} aria-hidden="true" />
                          )}
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="product-mobile-description-card product-description--desktop">
                      <p className="product-detail__description">{item.description}</p>
                </div>
                <p className="product-detail__price">
                  {money.format(item.price)}
                  {item.priceConfirmed === false && <small>Provisional</small>}
                </p>
              </div>
            </div>

            {item.dietaryTags && item.dietaryTags.length > 0 && (
              <div className="product-detail__tags" aria-label="Dietary information">
                {item.dietaryTags.map((tag) => (
                  <span key={tag} className={tag === "Halal" ? "product-detail__tag--halal" : undefined}>
                    {tag === "Halal" ? (
                      <Image src="/images/Halal_logo.svg" alt="" width={19} height={19} aria-hidden="true" />
                    ) : tag === "Vegetarian" ? (
                      <Image src="/images/veg-icon.png" alt="" width={19} height={19} className="product-detail__veg-icon" aria-hidden="true" />
                    ) : (
                      <Check size={14} aria-hidden="true" />
                    )}
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {(item.dietaryTags?.includes("Halal") || item.category === "beast-boxes") &&
              !item.dietaryTags?.includes("Vegetarian") && (
                <p className="product-detail__halal-note">ALL BURGERS MADE WITH 100% HALAL MEAT</p>
              )}

            <div className="product-mobile-description-card product-description--mobile">
              <p className="product-detail__description">{item.description}</p>
            </div>

            {(item.category === "burgers" || item.id === "monster-cheese") && (
              <BunChoiceSelector
                name="product-bun"
                value={bun}
                upgradePriceLabel={`+${money.format(glutenFreeBunPrice)}`}
                onChange={(choice) => { setBun(choice); setAddedToCart(false); }}
              />
            )}

            {fixedCombo && (
              <fieldset className="product-custom-section min-w-0 space-y-2" style={{ order: 4 }}>
                <legend className="mb-2 text-base font-semibold nb-theme-text-primary">Choose your drink</legend>
                {drinks.map(choice => {
                  const image = drinkThumbnail(choice);
                  const selected = drink === choice;
                  return (
                    <label key={choice} className={`relative flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border p-2 focus-within:ring-2 focus-within:ring-ring ${selected ? "border-primary ring-1 ring-primary bg-accent" : "border-border bg-card hover:bg-muted"}`}>
                      <input type="radio" name="included-combo-drink" value={choice} checked={selected} onChange={() => chooseDrink(choice)} className="sr-only" />
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-white" aria-hidden="true">
                        {image ? <Image src={image} alt="" fill sizes="48px" className="object-contain" /> : <span className="product-drink-placeholder">{drinkInitials(choice)}</span>}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <strong className="nb-theme-text-primary text-sm">{choice}</strong>
                        <small className="nb-theme-text-secondary text-xs">Included with combo</small>
                      </span>
                      <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>{selected && <Check size={13} />}</span>
                    </label>
                  );
                })}
                {drinks.length === 0 && <p role="status" className="text-sm text-muted-foreground">No drinks currently available.</p>}
              </fieldset>
            )}

            {item.canUpgrade && !fixedCombo && (
              <section className="product-custom-section">
                <div className="product-custom-section__heading">
                  <div><span>01</span><h2>{fixedCombo ? "Included with your combo" : "Upgrade to the Beast Combo"}</h2></div>
                  {!fixedCombo && <strong>+{money.format(getComboUpgradePrice(item))}</strong>}
                </div>
                {!fixedCombo && <motion.button tabIndex={0} whileTap={press}
                  className={`product-choice-card${isCombo ? " is-selected" : ""}`}
                  type="button"
                  onClick={toggleCombo}
                >
                  <span className="product-choice-card__bag" aria-hidden="true">
                    <ShoppingBag className="product-choice-card__bag-fallback" size={19} strokeWidth={1.8} />
                    <Image
                      src="/images/bag.webp"
                      alt=""
                      width={192}
                      height={192}
                      quality={100}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  </span>
                  <span><strong>Add Nasty Fries + drink</strong></span>
                </motion.button>}

                {isCombo && (
                  <div className="product-combo-includes">
                    <div className="product-combo-includes__fries">
                      <span className="product-combo-drink-trigger__thumb" aria-hidden="true">
                        <Image src="/images/final-menu-photo/nasty-fries-v2.jpg" alt="" width={80} height={80} />
                      </span>
                      <span className="product-combo-drink-trigger__copy">
                        <small>Beast Combo side</small>
                        <strong>Nasty Fries</strong>
                      </span>
                    </div>
                    <span className="product-combo-includes__plus" aria-hidden="true">+</span>
                  <motion.button tabIndex={0} whileTap={press}
                    className={`product-combo-drink-trigger${drink ? " has-selection" : ""}`}
                    type="button"
                    onClick={() => {
                      setIsExtrasDrawerOpen(false);
                      setIsBoxDrawerOpen(false);
                      setIsDrinkDrawerOpen(true);
                    }}
                  >
                    <span className="product-combo-drink-trigger__thumb" aria-hidden="true">
                      {selectedDrinkImage ? (
                        <Image src={selectedDrinkImage} alt="" width={52} height={52} />
                      ) : drink ? (
                        <span className="product-drink-placeholder">{drinkInitials(drink)}</span>
                      ) : (
                        <ShoppingBag size={20} strokeWidth={1.7} />
                      )}
                    </span>
                    <span className="product-combo-drink-trigger__copy">
                      <small>Beast Combo drink</small>
                      <strong>{drink || "Choose your drink"}</strong>
                    </span>
                    <span className="product-combo-drink-trigger__action">
                      {drink ? "Change" : "Choose"} →
                    </span>
                  </motion.button>
                  </div>
                )}
              </section>
            )}

            {item.boxConfig && (
              <section className="product-custom-section product-custom-section--extras">
                <div className="product-custom-section__heading">
                  <div><span>01</span><h2>Build your Beast Box</h2></div>
                </div>
                <motion.button tabIndex={0} whileTap={press} className="product-extras-trigger" type="button" onClick={openBoxDrawer}>
                  Customize
                </motion.button>
              </section>
            )}

            {!item.boxConfig && hasDrawerOptions && (
              <section className="product-custom-section product-custom-section--extras">
                <motion.button tabIndex={0} whileTap={press} className="product-extras-trigger" type="button" onClick={openExtrasDrawer}>
                  Customize your food
                </motion.button>
              </section>
            )}

            {promotion && (promotionLoading || !offer?.purchasable) ? (
              <p role="status" className="rounded-lg bg-muted p-4 text-sm text-foreground">{promotionLoading ? "Checking availability…" : promotion?.weekday === "Wed" ? "Available on Wednesdays during opening hours." : "Available on Mondays during opening hours."}</p>
            ) : !availabilityReady ? (
              <p role="status" className="rounded-lg bg-muted p-4 text-sm font-medium text-foreground">
                Checking current availability…
              </p>
            ) : item.soldOut ? (
              <p role="status" className="rounded-lg bg-destructive/10 p-4 text-sm font-semibold text-destructive">
                Sold out — temporarily unavailable for ordering.
              </p>
            ) : (
            <div className="product-purchase-panel">
              <QuantityStepper
                 label="Product quantity"
                 value={quantity}
                 min={1}
                 max={20}
                 size="regular"
                 onChange={setQuantity}
               />

              <ButtonWithIcon
                tone={addedToCart ? "dark" : "red"}
                fullWidth
                onClick={addToCart}
                disabled={fixedCombo && (!drink || drinkSoldOut(drink))}
              >
                {addedToCart
                  ? "Added to cart"
                  : `Add to cart · ${money.format(totalPrice)}`}
              </ButtonWithIcon>
            </div>
            )}

            {selectionError && <p className="product-selection-error" role="alert">{selectionError}</p>}

            {addedToCart && (
              <div className="product-added-actions">
                <span><Check size={16} /> Your item is in the cart.</span>
                <ButtonWithIcon href="/cart" tone="light">View cart</ButtonWithIcon>
              </div>
            )}


          </section>
        </div>
      </main>

      <AnimatePresence>
        {isDrinkDrawerOpen && (
          <motion.div {...transitions.backdrop} key="isDrinkDrawerOpen" className="product-drink-drawer-backdrop" role="presentation" onMouseDown={() => setIsDrinkDrawerOpen(false)}>
            <motion.aside {...transitions.panel} className="product-drink-drawer" role="dialog" aria-modal="true" aria-labelledby="product-drink-drawer-title" onMouseDown={(event) => event.stopPropagation()}>
              <div className="product-drink-drawer__header">
                <div>
                  <p>Beast Combo</p>
                  <h2 id="product-drink-drawer-title">Choose your drink</h2>
                </div>
                <motion.button tabIndex={0} whileTap={press} type="button" onClick={() => setIsDrinkDrawerOpen(false)} aria-label="Close drink selection">
                  <X size={22} />
                </motion.button>
              </div>

              <div className="product-drink-drawer__options">
                {drinks.map((choice) => {
                  const selected = drink === choice;
                  const choiceImage = drinkThumbnail(choice);
                  return (
                    <motion.button tabIndex={0} whileTap={press} className={`product-drink-drawer__option${selected ? " is-selected" : ""}`} type="button" key={choice} onClick={() => chooseDrink(choice)} aria-pressed={selected}>
                      <span className="product-drink-drawer__thumb" aria-hidden="true">
                        {choiceImage ? (
                          <Image src={choiceImage} alt="" width={68} height={68} />
                        ) : (
                          <span className="product-drink-placeholder">{drinkInitials(choice)}</span>
                        )}
                      </span>
                      <span className="product-drink-drawer__copy">
                        <strong>{choice}</strong>
                        <small>Included with Beast Combo</small>
                      </span>
                      {selected && <Check size={19} aria-hidden="true" />}
                    </motion.button>
                  );
                })}
              </div>
            </motion.aside>
          </motion.div>
        )}

      </AnimatePresence>

      <AnimatePresence>
        {isExtrasDrawerOpen && (
          <motion.div {...transitions.backdrop} key="isExtrasDrawerOpen" className="product-drink-drawer-backdrop" role="presentation" onMouseDown={() => setIsExtrasDrawerOpen(false)}>
            <motion.aside {...transitions.panel} className="product-drink-drawer product-extras-drawer" role="dialog" aria-modal="true" aria-labelledby="product-extras-drawer-title" onMouseDown={(event) => event.stopPropagation()}>
              <div className="product-drink-drawer__header">
                <div>
                  <p>Customize</p>
                  <h2 id="product-extras-drawer-title">Make it yours</h2>
                </div>
                <motion.button tabIndex={0} whileTap={press} type="button" onClick={() => setIsExtrasDrawerOpen(false)} aria-label="Close customization drawer">
                  <X size={22} />
                </motion.button>
              </div>

              <div className="product-drink-drawer__options product-extras-drawer__options">
                {removableIngredients.length > 0 && (
                  <section className="product-drawer-group" aria-labelledby="product-included-group-title">
                    <div className="product-drawer-group__heading">
                      <h3 id="product-included-group-title">What&apos;s included</h3>
                      <p>Use − or + to remove an ingredient or add it back.</p>
                    </div>
                    <div className="product-drawer-group__list">
                      {removableIngredients.map((ingredient) => {
                        const removed = removedIngredients.includes(ingredient);
                        const ingredientQuantity = removed ? 0 : 1;
                        return (
                          <div className={`product-ingredient-drawer__option${removed ? " is-removed" : ""}`} key={ingredient}>
                            <span className="product-drink-drawer__thumb" aria-hidden="true">
                              <Image src={ingredientThumbnail(ingredient, item)} alt="" width={68} height={68} />
                            </span>
                            <span className="product-drink-drawer__copy">
                              <strong>{ingredient}</strong>
                            </span>
                            <QuantityStepper className="product-extra-drawer__stepper" label={`${ingredient} ingredient quantity`} value={ingredientQuantity} min={0} max={1} onChange={(next) => { if (next !== ingredientQuantity) toggleIngredient(ingredient); }} />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {foodAddOnModifiers.length > 0 && (
                  <section className="product-drawer-group product-drawer-group--addons" aria-labelledby="product-addon-group-title">
                    <div className="product-drawer-group__heading">
                      <h3 id="product-addon-group-title">Add it on</h3>
                      <p>Add something extra to build your perfect feed.</p>
                    </div>
                    <div className="product-drawer-group__list">
                      {foodAddOnModifiers.map((modifier) => {
                        const selectedQuantity = modifierQuantities[modifier.id] ?? 0;
                        return (
                          <div className={`product-extra-drawer__option${selectedQuantity > 0 ? " is-selected" : ""}`} key={modifier.id}>
                            <span className="product-drink-drawer__thumb" aria-hidden="true">
                              <Image src={modifierThumbnail(modifier.id, item)} alt="" width={68} height={68} />
                            </span>
                            <span className="product-drink-drawer__copy">
                              <strong>{modifier.name}</strong>
                              <small>+{money.format(modifier.price)} each</small>
                            </span>
                            <QuantityStepper className="product-extra-drawer__stepper" label={`${modifier.name} quantity`} value={selectedQuantity} min={0} max={10} onChange={(next) => changeModifier(modifier.id, next - selectedQuantity)} />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {sauceAddOnModifiers.length > 0 && (
                  <section className="product-drawer-group product-drawer-group--sauces" aria-labelledby="product-sauce-group-title">
                    <div className="product-drawer-group__heading">
                      <h3 id="product-sauce-group-title">Extra sauce</h3>
                      <p>Pick your sauce and add as many extra portions as you like.</p>
                    </div>
                    <div className="product-drawer-group__list">
                      {sauceAddOnModifiers.map((modifier) => {
                        const selectedQuantity = modifierQuantities[modifier.id] ?? 0;
                        return (
                          <div className={`product-extra-drawer__option${selectedQuantity > 0 ? " is-selected" : ""}`} key={modifier.id}>
                            <span className="product-drink-drawer__thumb" aria-hidden="true">
                              <Image src={modifierThumbnail(modifier.id, item)} alt="" width={68} height={68} />
                            </span>
                            <span className="product-drink-drawer__copy">
                              <strong>{modifier.name}</strong>
                              <small>+{money.format(modifier.price)} each</small>
                            </span>
                            <QuantityStepper className="product-extra-drawer__stepper" label={`${modifier.name} quantity`} value={selectedQuantity} min={0} max={10} onChange={(next) => changeModifier(modifier.id, next - selectedQuantity)} />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              <div className="product-extras-drawer__footer">
                <span>
                  <small>
                    {selectedExtrasCount} extra{selectedExtrasCount === 1 ? "" : "s"}
                    {removedIngredientsCount > 0 ? ` · ${removedIngredientsCount} removed` : ""}
                  </small>
                  <strong>+{money.format(selectedExtrasPrice)}</strong>
                </span>
                <motion.button tabIndex={0} whileTap={press} type="button" onClick={() => setIsExtrasDrawerOpen(false)}>Done</motion.button>
              </div>
            </motion.aside>
          </motion.div>
        )}

      </AnimatePresence>

      <AnimatePresence>
        {isBoxDrawerOpen && item.boxConfig && (
          <motion.div {...transitions.backdrop} key="isBoxDrawerOpen" className="product-drink-drawer-backdrop" role="presentation" onMouseDown={() => setIsBoxDrawerOpen(false)}>
            <motion.aside {...transitions.panel} className="product-drink-drawer product-extras-drawer product-box-drawer" role="dialog" aria-modal="true" aria-labelledby="product-box-drawer-title" onMouseDown={(event) => event.stopPropagation()}>
              <div className="product-drink-drawer__header">
                <div>
                  <p>Beast Box</p>
                  <h2 id="product-box-drawer-title">Customize your Beast Box</h2>
                </div>
                <motion.button tabIndex={0} whileTap={press} type="button" onClick={() => setIsBoxDrawerOpen(false)} aria-label="Close Beast Box customization">
                  <X size={22} />
                </motion.button>
              </div>

              <div className="product-drink-drawer__options product-extras-drawer__options">
                <section className="product-drawer-group" aria-labelledby="product-box-burgers-title">
                  <div className="product-drawer-group__heading">
                    <h3 id="product-box-burgers-title">Choose your Beast Burgers</h3>
                    <p>{boxBurgers.length} of {item.boxConfig!.burgerCount} selected.</p>
                  </div>
                  <div className="product-drawer-group__list">
                    {burgerChoices.map((burger) => {
                      const selected = countSelection(boxBurgers, burger.id);
                      return (
                        <div className={`product-extra-drawer__option${selected > 0 ? " is-selected" : ""}`} key={burger.id}>
                          <span className="product-drink-drawer__thumb" aria-hidden="true">
                            <Image src={burger.image ?? "/images/menu/og-nasty.jpg"} alt="" width={68} height={68} />
                          </span>
                          <span className="product-drink-drawer__copy">
                            <strong>{burger.name}</strong>
                            <small>Included in your Beast Box</small>
                          </span>
                          <QuantityStepper className="product-extra-drawer__stepper" label={`${burger.name} quantity`} value={selected} min={0} max={item.boxConfig!.burgerCount} disableIncrement={boxBurgers.length >= item.boxConfig!.burgerCount} onChange={(next) => changeBoxSelection("burger", burger.id, next - selected)} />
                        </div>
                      );
                    })}
                  </div>
                </section>

                {(boxBurgers.length > 0 || (item.boxConfig?.fixedBurgerIds?.length ?? 0) > 0) && (
                  <section className="product-drawer-group" aria-labelledby="product-box-buns-title">
                    <div className="product-drawer-group__heading">
                      <h3 id="product-box-buns-title">Choose a bun for each burger</h3>
                      <p>Gluten-Free Bun +{money.format(glutenFreeBunPrice)} per burger.</p>
                    </div>
                    <div className="product-bun-rows">
                      {boxBurgers.map((burgerId, index) => (
                        <label className="product-bun-row" key={`box-bun-${index}`}>
                          <span>Burger {index + 1}: {menuItems.find((entry) => entry.id === burgerId)?.name ?? burgerId}</span>
                          <select value={boxBuns[index] ?? "regular"} onChange={(event) => {
                            const next = [...boxBuns];
                            next[index] = event.target.value as BunChoice;
                            setBoxBuns(next);
                            setAddedToCart(false);
                          }}>
                            <option value="regular">Regular bun · Included</option>
                            <option value="gluten-free">Gluten-Free Bun · +{money.format(glutenFreeBunPrice)}</option>
                          </select>
                        </label>
                      ))}
                      {(item.boxConfig?.fixedBurgerIds ?? []).map((burgerId, index) => (
                        <label className="product-bun-row" key={`fixed-box-bun-${index}`}>
                          <span>{menuItems.find((entry) => entry.id === burgerId)?.name ?? burgerId} (included)</span>
                          <select value={fixedBoxBuns[index] ?? "regular"} onChange={(event) => {
                            const next = [...fixedBoxBuns];
                            next[index] = event.target.value as BunChoice;
                            setFixedBoxBuns(next);
                            setAddedToCart(false);
                          }}>
                            <option value="regular">Regular bun · Included</option>
                            <option value="gluten-free">Gluten-Free Bun · +{money.format(glutenFreeBunPrice)}</option>
                          </select>
                        </label>
                      ))}
                    </div>
                  </section>
                )}

                <section className="product-drawer-group" aria-labelledby="product-box-drinks-title">
                  <div className="product-drawer-group__heading">
                    <h3 id="product-box-drinks-title">Choose your drinks</h3>
                    <p>{boxDrinks.length} of {item.boxConfig!.drinkCount} selected.</p>
                  </div>
                  <div className="product-drawer-group__list">
                    {adultDrinkChoices.filter((name) => !drinkSoldOut(name)).map((choice) => {
                      const selected = countSelection(boxDrinks, choice);
                      const choiceImage = drinkThumbnail(choice);
                      return (
                        <div className={`product-extra-drawer__option${selected > 0 ? " is-selected" : ""}`} key={choice}>
                          <span className="product-drink-drawer__thumb" aria-hidden="true">
                            {choiceImage ? (
                              <Image src={choiceImage} alt="" width={68} height={68} />
                            ) : (
                              <span className="product-drink-placeholder">{drinkInitials(choice)}</span>
                            )}
                          </span>
                          <span className="product-drink-drawer__copy">
                            <strong>{choice}</strong>
                            <small>Included in your Beast Box</small>
                          </span>
                          <QuantityStepper className="product-extra-drawer__stepper" label={`${choice} quantity`} value={selected} min={0} max={item.boxConfig!.drinkCount} disableIncrement={boxDrinks.length >= item.boxConfig!.drinkCount} onChange={(next) => changeBoxSelection("drink", choice, next - selected)} />
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              <div className="product-extras-drawer__footer">
                <span>
                  <small>{boxBurgers.length}/{item.boxConfig!.burgerCount} burgers · {boxDrinks.length}/{item.boxConfig!.drinkCount} drinks</small>
                  <strong>{money.format(unitPrice)}</strong>
                </span>
                <motion.button tabIndex={0} whileTap={press} type="button" onClick={() => setIsBoxDrawerOpen(false)}>Done</motion.button>
              </div>
            </motion.aside>
          </motion.div>
        )}

      </AnimatePresence>

      <footer className="catalogue-footer product-detail__footer">
        <div>
          <Image src="/logo.webp" alt="Nasty Burger House" width={256} height={256} />
          <p>Big flavour. Zero apologies.</p>
        </div>
        <nav aria-label="Footer navigation">
          <Link href="/">Home</Link>
          <Link href={`/menu/${item.category}`}>Back to {category?.label ?? "menu"}</Link>
          <Link href="/privacy-policy">Privacy Policy</Link>
          <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>
        </nav>
        <FooterUtilityLinks />
        <span className="footer-credit">Made with love by Furba Gurung</span>
      </footer>

      {/* Single-product pages keep the purchase bar, without the mobile tab navigation. */}
    </div>
  );
}
