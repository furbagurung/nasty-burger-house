"use client";

import Image from "next/image";
import ButtonWithIcon from "@/components/ui/button-witn-icon";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { MenuItem } from "../data/menu";
import {
  menuNavigationCategories,
  type MenuPageCategory,
} from "../data/menu-pages";
import { FooterUtilityLinks } from "./footer-legal-links";
import { MondayPromotionCard, useMondayPromotionState, type MondayOffer } from "./monday-promotion-banner";
import { getWeeklyPromotion } from "../lib/promotions/schedule";
import { mondayDealCategory, wednesdayDealCategory } from "../data/menu-pages";
import MenuItemMedia from "./menu-item-media";
import MobileBottomNav from "./mobile-bottom-nav";
import { useMenuAvailability } from "./use-menu-availability";

type MenuCategoryPageProps = {
  category: MenuPageCategory | typeof mondayDealCategory | typeof wednesdayDealCategory;
  items: MenuItem[];
  initialMondayOffer?: MondayOffer | null;
};

export default function MenuCategoryPage({
  category,
  items,
  initialMondayOffer,
}: MenuCategoryPageProps) {
  const categoryRailRef = useRef<HTMLElement | null>(null);
  const { soldOutIds } = useMenuAvailability();
  const soldOutSet = new Set(soldOutIds);
  const { offer, wednesdayOffer, loading, failed } = useMondayPromotionState(initialMondayOffer);
  const isMondayDeal = category.id === "monday-deal";
  const isWednesdayDeal = category.id === "wednesday-deal";
  const hasOffer = Boolean(offer || wednesdayOffer);
  const navigation = [...(offer || isMondayDeal ? [mondayDealCategory] : []), ...(wednesdayOffer || isWednesdayDeal ? [wednesdayDealCategory] : []), ...menuNavigationCategories];

  useLayoutEffect(() => {
    const rail = categoryRailRef.current;
    if (!rail) return;

    const activeLink = rail.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!activeLink) return;

    const frame = window.requestAnimationFrame(() => {
      const railRect = rail.getBoundingClientRect();
      const activeRect = activeLink.getBoundingClientRect();
      const edgePadding = 10;

      if (activeRect.bottom > railRect.bottom - edgePadding) {
        rail.scrollTo({
          top:
            rail.scrollTop +
            (activeRect.bottom - railRect.bottom) +
            edgePadding,
          behavior: "auto",
        });
      } else if (activeRect.top < railRect.top + edgePadding) {
        rail.scrollTo({
          top:
            rail.scrollTop -
            (railRect.top - activeRect.top) -
            edgePadding,
          behavior: "auto",
        });
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [category.id, hasOffer]);

  return (
    <div className="catalogue-shell menu-catalogue-shell">
      <header className="catalogue-header">
        <Link className="catalogue-logo" href="/" aria-label="Nasty Burger House home">
          <Image src="/logo.webp" alt="" width={456} height={456} priority />
        </Link>

        <nav className="catalogue-desktop-nav" aria-label="Primary navigation">
          <Link href="/">Home</Link>
          <Link className="is-active" href="/menu/burgers">
            Menu
          </Link>
          <Link href="/#beast-month">What&apos;s New</Link>
          <Link href="/?loyalty=1">Drip Points</Link>
        </nav>

        <div className="catalogue-header-actions">
          <ButtonWithIcon href="/menu/burgers" tone="red">
            Order Now
          </ButtonWithIcon>
        </div>
      </header>

      <main className="catalogue-main">
        <aside
          ref={categoryRailRef}
          className="catalogue-categories"
          aria-label="Menu categories"
          tabIndex={0}
        >
          <p>Our menu</p>
          <nav>
            {navigation.map((menuCategory) => (
              <Link
                className={menuCategory.id === category.id ? "is-active" : ""}
                href={`/menu/${menuCategory.id}`}
                key={menuCategory.id}
                aria-current={menuCategory.id === category.id ? "page" : undefined}
              >
                <span className="catalogue-category-mark" aria-hidden="true">
                  <Image
                    className="catalogue-category-image"
                    src={menuCategory.image}
                    alt=""
                    fill
                    sizes="56px"
                  />
                </span>
                <span>{menuCategory.label}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <section className="catalogue-content" aria-labelledby="catalogue-title" tabIndex={0}>
          <div className="catalogue-heading">
            <h1 id="catalogue-title">{category.label}</h1>
          </div>

          {!isMondayDeal && !isWednesdayDeal && <MondayPromotionCard offer={offer} />}
          {(isMondayDeal || isWednesdayDeal) && !loading && !(isWednesdayDeal ? wednesdayOffer : offer) && <div className="nb-theme-surface rounded-lg border p-4"><p className="nb-theme-text-primary">{failed ? "Could not load the weekly deal. Please refresh to try again." : "The weekly deal is currently unavailable."}</p>{!failed && <Link href="/menu/burgers" className="mt-3 inline-block underline">Browse the regular menu</Link>}</div>}
          <div className="catalogue-product-grid catalogue-product-grid--browse">
            {items.map((item) => (
              <Link
                className="catalogue-product catalogue-product--browse"
                href={`/product/${item.id}`}
                key={item.id}
                aria-label={`View ${item.name}`}
              >
                <div className="catalogue-product__media catalogue-product__media--browse">
                  <MenuItemMedia
                    item={item}
                    sizes="(max-width: 680px) calc((100vw - 8rem) / 2), (max-width: 900px) 172px, (max-width: 1120px) 156px, 172px"
                  />
                </div>
                <h2>{item.name}</h2>
                {(soldOutSet.has(item.id) || Boolean(getWeeklyPromotion(item.id) && soldOutSet.has(getWeeklyPromotion(item.id)!.baseItemId))) && <span className="inline-flex w-fit rounded-full bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive" aria-label={`${item.name} is sold out`}>Sold out</span>}
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="catalogue-footer" aria-label="Nasty Burger House footer">
        <div className="footer-brand">
          <Image src="/logo.webp" alt="Nasty Burger House" width={64} height={64} />
        </div>
        <FooterUtilityLinks />
        <div className="footer-bottom">
          <span>© 2026 Nasty Burger House</span>
          <span className="footer-credit">Developed by Furba Gurung</span>
        </div>
      </footer>

      <MobileBottomNav active="menu" />
    </div>
  );
}
