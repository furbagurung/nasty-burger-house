export type MenuCategoryId =
  | "monthly-deal"
  | "monday-deal"
  | "wednesday-deal"
  | "featured"
  | "burgers"
  | "loaded-sides"
  | "kids"
  | "beast-boxes"
  | "veg"
  | "sweet"
  | "drinks";

export type DietaryTag = "Halal" | "Vegetarian";
export type BunChoice = "regular" | "gluten-free";
export const glutenFreeBunPrice = 3;

export type ModifierChoice = {
  id: string;
  name: string;
  price: number;
};

export type BeastBoxConfig = {
  burgerCount: number;
  drinkCount: number;
  /** Fixed additional burgers, e.g. Monster Cheese in the Family box. */
  fixedBurgerIds?: string[];
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  category: Exclude<MenuCategoryId, "featured" | "veg">;
  price: number;
  priceConfirmed?: boolean;
  image?: string;
  featured?: boolean;
  /** Server-resolved live availability. Defaults to available when absent. */
  soldOut?: boolean;
  canUpgrade?: boolean;
  includedCombo?: boolean;
  isKidsItem?: boolean;
  dietaryTags?: DietaryTag[];
  modifierIds?: string[];
  removableIngredients?: string[];
  boxConfig?: BeastBoxConfig;
};

export const adultDrinkChoices = [
  "Sprite",
  "Coke",
  "Coke No Sugar",
  "Fanta",
  "Water",
];

export const kidsDrinkChoices = adultDrinkChoices;

const drinkImages: Partial<Record<string, string>> = {
  Sprite: "/images/final-menu-photo/sprite-v2.jpeg",
  Coke: "/images/final-menu-photo/coke-v2.jpeg",
  "Coke No Sugar": "/images/menu/coke no sugar.webp",
  Fanta: "/images/final-menu-photo/fanta-v2.jpeg",
  Water: "/images/final-menu-photo/water-v2.jpg",
};

// Kept in one configuration block so client-approved pricing can be changed safely.
export const comboUpgradePrice = 4.99;
// Other existing combo upgrades were not specified in the v1.4.0 menu.
export function getComboUpgradePrice(item: MenuItem) {
  return item.category === "burgers" || item.id === "monster-cheese" ? comboUpgradePrice : 6.99;
}
export const pricingNotice =
  "Existing item prices updated from menu v1.4.0. Signature burger and Monster Cheese meal upgrades are A$4.99. Other upgrades, drinks and modifiers remain unverified against Square POS.";

export const sauceModifierIds = [
  "signature-sauce",
  "garlic-aioli",
  "jalapeno-mint-mayo",
  "tartare-sauce",
  "tomato-sauce",
] as const;

export const modifierChoices: ModifierChoice[] = [
  { id: "beef-patty", name: "Extra smashed beef patty", price: 4 },
  { id: "chicken-patty", name: "Extra chicken", price: 4 },
  { id: "cheese", name: "Extra American cheese", price: 2 },
  // Legacy modifier retained so existing saved carts still price correctly.
  { id: "house-sauce", name: "Extra house sauce", price: 1.5 },
  { id: "signature-sauce", name: "NBH Signature Sauce", price: 1.5 },
  { id: "garlic-aioli", name: "Garlic Aioli", price: 1.5 },
  { id: "jalapeno-mint-mayo", name: "Jalapeño Mint Mayo", price: 1.5 },
  { id: "tartare-sauce", name: "Tartare Sauce", price: 1.5 },
  { id: "tomato-sauce", name: "Tomato Sauce", price: 1.5 },
];

const sauceAddOns = [...sauceModifierIds];
const burgerModifierIds = ["beef-patty", "cheese", ...sauceAddOns];

export const nashvilleImage = "/images/final-menu-photo/nashville-chicken-v3.avif";
export const nashvilleComboImage = "/images/final-menu-photo/nashville-chicken-combo-v2.avif";
export const nashvilleHeroImage = "/images/hero-slider/nashville-chicken-combo-hd.webp";
export const nashvilleBoxImage = "/images/final-menu-photo/nashville-tenderloin-box-v2.avif";
export const monthlyBeastId = "nashville-chicken-combo";
export const monthlyBeastBaseId = "nashville-chicken-burger";

export const menuItems: MenuItem[] = [
  { id: monthlyBeastId, name: "Nashville Chicken Burger Combo", category: "monthly-deal", description: "Nashville seasoned chicken fillet, house-made OG sauce, green cabbage slaw and pickles. Served with Nasty Fries and your choice of standard drink. Beast of the Month.", price: 17.99, priceConfirmed: true, image: nashvilleComboImage, includedCombo: true },
  { id: monthlyBeastBaseId, name: "Nashville Chicken Burger", category: "burgers", description: "Nashville seasoned chicken fillet, house-made OG sauce, green cabbage slaw and pickles.", price: 13.95, priceConfirmed: true, image: nashvilleImage, canUpgrade: true },
  { id: "nashville-tenderloin-box", name: "Nashville Tenderloin Box", category: "beast-boxes", description: "3 pieces of Nashville seasoned chicken tenderloin, chips, house-made OG sauce and pickles. No drink included.", price: 15.50, priceConfirmed: true, image: nashvilleBoxImage },
  { id:"wednesday-peri-beast", name:"Wednesday Peri Beast Combo", category:"wednesday-deal", description:"Peri Beast burger, Nasty Fries and your choice of standard drink. Wednesdays only.", price:18.99, priceConfirmed:true, image:"/images/final-menu-photo/Peri-Beast-v2.jpg", includedCombo:true },
  { id: "monday-bbq-beast", name: "Monday BBQ Beast Combo", category: "monday-deal", description: "BBQ Beast burger, Nasty Fries and your choice of standard drink. Mondays only.", price: 18.99, priceConfirmed: true, image: "/images/monday-bbq-beast-combo.webp", includedCombo: true },
  {
    id: "og-nasty",
    name: "The OG Nasty",
    description:
      "Our signature flame-grilled beef patty with American cheese, crisp lettuce, pickled onion and our house-made NBH Signature Sauce on a toasted milk bun.",
    category: "burgers",
    price: 14.9,
    image: "/images/final-menu-photo/the-og-nasty-v2.jpg",
    featured: true,
    canUpgrade: true,
    dietaryTags: ["Halal"],
    modifierIds: burgerModifierIds,
    removableIngredients: [
      "American cheese",
      "Lettuce",
      "Pickled onion",
      "NBH Signature Sauce",
    ],
  },
  {
    id: "peri-beast",
    name: "Peri Beast",
    description:
      "Tender flame-grilled peri-peri chicken, marinated in our house-made signature peri-peri sauce, finished with fresh tomato, green cabbage slaw and creamy mayo on a toasted milk bun.",
    category: "burgers",
    price: 14.5,
    image: "/images/final-menu-photo/Peri-Beast-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Halal"],
    modifierIds: ["chicken-patty", ...sauceAddOns],
    removableIngredients: ["Tomato", "Cabbage slaw", "Creamy mayo"],
  },
  {
    id: "hooked",
    name: "Hooked",
    description:
      "Golden beer-battered fish fillet with house-made tartare sauce, American cheese and cos lettuce on a toasted milk bun.",
    category: "burgers",
    price: 16.75,
    image: "/images/final-menu-photo/hooked-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Halal"],
    modifierIds: sauceAddOns,
    removableIngredients: [
      "Tartare sauce",
      "American cheese",
      "Cos lettuce",
    ],
  },
  {
    id: "green-beast",
    name: "Vegi Beast",
    description:
      "House-made vegetable patty with house-made jalapeño mint mayo, pickled onion, fresh cabbage slaw and American cheese on a toasted milk bun.",
    category: "burgers",
    price: 14.5,
    image: "/images/final-menu-photo/green-beast-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Vegetarian"],
    modifierIds: ["cheese", ...sauceAddOns],
    removableIngredients: [
      "Jalapeño mint mayo",
      "Pickled onion",
      "Cabbage slaw",
      "American cheese",
    ],
  },
  {
    id: "bbq-beast",
    name: "BBQ Beast",
    description:
      "Juicy flame-grilled beef patty with smoked pastrami, American cheese, house-made BBQ Sauce and creamy mayo on a toasted milk bun.",
    category: "burgers",
    price: 14.9,
    image: "/images/final-menu-photo/bbq-beast-smoked.jpg",
    featured: true,
    canUpgrade: true,
    dietaryTags: ["Halal"],
    modifierIds: burgerModifierIds,
    removableIngredients: [
      "Smoked pastrami",
      "American cheese",
      "BBQ Sauce",
      "Creamy mayo",
    ],
  },
  {
    id: "dirty-eggplant",
    name: "Dirty Eggplant",
    description:
      "Eight crispy battered eggplant pieces tossed in our house-made Signature NBH Asian dressing, finished with crispy fried onion and fresh coriander.",
    category: "loaded-sides",
    price: 11.95,
    image: "/images/final-menu-photo/dirty-eggplants-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Vegetarian"],
    modifierIds: sauceAddOns,
    removableIngredients: ["Crispy fried onion", "Fresh coriander"],
  },
  {
    id: "buffalo-fury",
    name: "Buffalo Fury",
    description:
      "Four whole chicken wings tossed in our house-made Buffalo Fury sauce, finished with blue cheese sauce.",
    category: "loaded-sides",
    price: 11.95,
    image: "/images/final-menu-photo/buffalo-fury-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Halal"],
    modifierIds: sauceAddOns,
    removableIngredients: ["Buffalo Fury sauce", "Blue cheese sauce"],
  },
  {
    id: "nasty-fries",
    name: "Nasty Fries",
    description:
      "Golden crispy fries tossed in house-made NBH seasoning, served with house-made garlic aioli.",
    category: "loaded-sides",
    price: 10,
    image: "/images/final-menu-photo/nasty-fries-v2.jpg",
    canUpgrade: true,
    dietaryTags: ["Vegetarian"],
    modifierIds: sauceAddOns,
    removableIngredients: ["NBH seasoning", "Garlic aioli"],
  },
  {
    id: "monster-cheese",
    name: "Monster Cheese",
    description:
      "Flame-grilled beef patty with American cheese, tomato sauce and pickles on a soft milk bun.",
    category: "kids",
    price: 10.90,
    image: "/images/final-menu-photo/monster-cheese-nasty-kids-menu.jpg",
    canUpgrade: true,
    isKidsItem: true,
    dietaryTags: ["Halal"],
    modifierIds: ["beef-patty", "cheese", ...sauceAddOns],
    removableIngredients: ["American cheese", "Tomato sauce", "Pickles"],
  },
  {
    id: "dino-nuggets",
    name: "Dino Nuggets & Chips",
    description:
      "Eight crispy chicken dino nuggets served with Nasty Fries and tomato sauce.",
    category: "kids",
    price: 11.99,
    image: "/images/final-menu-photo/dino-nuggets-v2.jpg",
    canUpgrade: true,
    isKidsItem: true,
    dietaryTags: ["Halal"],
    modifierIds: sauceAddOns,
    removableIngredients: ["Tomato sauce"],
  },
  {
    id: "solo-beast-box",
    name: "Solo Beast Box",
    description:
      "Any Beast Burger · Nasty Fries · 2 Buffalo Fury Wings · 2 Dirty Eggplant Pieces · 1 soft drink or water · Mango Pudding with Lychee Granita & Lychee Pearls.",
    category: "beast-boxes",
    price: 29.9,
    image: "/images/final-menu-photo/solo-beast-box-v2.jpeg",
    featured: true,
    boxConfig: { burgerCount: 1, drinkCount: 1 },
  },
  {
    id: "duo-beast-box",
    name: "Duo Beast Box",
    description:
      "Any 2 Beast Burgers · Nasty Fries · 4 Buffalo Fury Wings · 4 Dirty Eggplant Pieces · 2 soft drinks or waters · Mango Pudding with Lychee Granita & Lychee Pearls.",
    category: "beast-boxes",
    price: 49.95,
    image: "/images/final-menu-photo/duo-beast-box-mew-smoked-bbq-beast.jpg",
    boxConfig: { burgerCount: 2, drinkCount: 2 },
  },
  {
    id: "family-beast-box",
    name: "Family Beast Box",
    description:
      "Any 2 Beast Burgers · 1 Monster Cheese · 2 Nasty Fries · 4 Buffalo Fury Wings · 4 Dirty Eggplant Pieces · 6 Dino Nuggets · 3 soft drinks or waters · Mango Pudding with Lychee Granita & Lychee Pearls.",
    category: "beast-boxes",
    price: 79.99,
    image: "/images/final-menu-photo/family-beast-box-v2.jpeg",
    boxConfig: { burgerCount: 2, drinkCount: 3, fixedBurgerIds: ["monster-cheese"] },
  },
  {
    id: "mango-pudding",
    name: "Mango Pudding with Lychee Granita & Lychee Pearls",
    description:
      "A refreshing tropical dessert with silky mango pudding, lychee granita and lychee pearls.",
    category: "sweet",
    price: 9.9,
    image: "/images/final-menu-photo/mango-pudding-v2.jpeg",
    dietaryTags: ["Vegetarian"],
  },
  ...adultDrinkChoices.map((name) => ({
    id: name.toLowerCase().replaceAll(" ", "-"),
    name,
    description: name === "Water" ? "Chilled water bottle." : "Chilled can.",
    category: "drinks" as const,
    price: 4,
    priceConfirmed: false,
    image: drinkImages[name],
  })),
];
