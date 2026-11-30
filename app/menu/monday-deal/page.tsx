import type { Metadata } from "next";
import MenuCategoryPage from "../../components/menu-category-page";
import { menuItems } from "../../data/menu";
import { mondayDealCategory } from "../../data/menu-pages";

export const metadata: Metadata = {
  title: "Monday Deal | Nasty Burger House",
  description: mondayDealCategory.description,
  robots: { index: false, follow: true },
};

export default function MondayDealPage() {
  return <MenuCategoryPage category={mondayDealCategory} items={menuItems.filter(item => item.category === "monday-deal")} />;
}
