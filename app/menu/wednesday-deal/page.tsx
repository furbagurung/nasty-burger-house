import type { Metadata } from "next";
import MenuCategoryPage from "../../components/menu-category-page";
import { menuItems } from "../../data/menu";
import { wednesdayDealCategory } from "../../data/menu-pages";
export const metadata: Metadata = { title: "Wednesday Deal | Nasty Burger House", description: wednesdayDealCategory.description, robots: {index:false,follow:true} };
export default function WednesdayDealPage(){return <MenuCategoryPage category={wednesdayDealCategory} items={menuItems.filter(item=>item.category==="wednesday-deal")}/>;}
