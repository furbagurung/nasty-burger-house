import type { Metadata } from "next";
import MenuCategoryPage from "../../components/menu-category-page";
import { readPublicMondayBbqPromotion } from "../../lib/promotions/service";
import { mondayDealCategory } from "../../data/menu-pages";

export const metadata: Metadata = {
  title: "Monday Deal | Nasty Burger House",
  description: mondayDealCategory.description,
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function MondayDealPage() {
  const offer = await readPublicMondayBbqPromotion();
  return <MenuCategoryPage category={mondayDealCategory} items={[]} initialMondayOffer={offer} />;
}
