import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { monthlyBeastId } from "../data/menu";

export const metadata: Metadata = {
  title: "Beast of the Month — Nashville Chicken Burger Combo | Nasty Burger House",
  description: "Nashville Chicken Burger, fries and a drink for A$17.99.",
};

export default function BeastOfTheMonthPage() {
  redirect(`/product/${monthlyBeastId}`);
}
