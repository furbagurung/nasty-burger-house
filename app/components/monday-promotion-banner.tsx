"use client";

import Image from "next/image";
import Link from "next/link";
import { campaignPrice, mondayBanner, type BannerContent } from "../lib/promotions/banner-content";
import { useEffect, useSyncExternalStore } from "react";
import { Card } from "@/components/ui/card";
import { mondayBbqPromotion, wednesdayPeriPromotion } from "../lib/promotions/schedule";

type Offer = { id: string; name: string; priceCents: number; purchasable: boolean };
export type MondayOffer = Offer;
type Snapshot = { offer: Offer | null; loading: boolean; failed: boolean; banner?: BannerContent | null; bannerConfigured?: boolean; wednesdayOffer?: Offer | null; productImages?: Record<string,string|null> };
const initial: Snapshot = { offer: null, loading: true, failed: false };
let snapshot = initial;
let checkedAt = 0;
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getSnapshot = () => snapshot;
const getServerSnapshot = () => initial;

function refresh(force = false) {
  if (inFlight) return inFlight;
  if (!force && Date.now() - checkedAt < 15_000) return Promise.resolve();
  inFlight = (async () => {
    try {
      const response = await fetch("/api/promotions", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("Promotion unavailable");
      const data = await response.json();
      if (!Array.isArray(data.promotions)) throw new Error("Invalid promotion response");
      const offer = data.promotions.find((entry: Offer) => entry.id === mondayBbqPromotion.id) ?? null;
      snapshot = { offer, loading: false, failed: false, banner: data.banner ?? null, bannerConfigured: data.bannerConfigured === true, productImages: data.productImages, wednesdayOffer: data.promotions.find((entry: Offer) => entry.id === wednesdayPeriPromotion.id) ?? null };
      checkedAt = Date.now();
    } catch {
      snapshot = { offer: null, loading: false, failed: true };
    } finally {
      listeners.forEach(listener => listener());
    }
  })().finally(() => { inFlight = null; });
  return inFlight;
}

export function useMondayPromotionState(initialOffer?: Offer | null, enabled = true) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const onFocus = () => { if (!document.hidden) void refresh(true); };
    const interval = window.setInterval(onFocus, 15000);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); };
  }, [enabled]);
  return state === initial && initialOffer !== undefined ? { offer: initialOffer, loading: false, failed: false, banner: undefined, bannerConfigured: false, productImages: undefined, wednesdayOffer: undefined } : state;
}

export function useMondayPromotion() { return useMondayPromotionState().offer; }



export function MondayPromotionCard({ offer }: { offer: Offer | null }) {
  const state = useMondayPromotionState();
  if (state.banner?.day === "Wednesday" && state.wednesdayOffer) return <CompactMondayOffer banner={state.banner} purchasable={state.wednesdayOffer.purchasable} />;
  if (!offer || (state.bannerConfigured && !state.banner)) return null;
  return <CompactMondayOffer purchasable={offer.purchasable} banner={state.banner?.day === "Monday" ? state.banner : mondayBanner} />;
}

function CompactMondayOffer({ purchasable, pending = false, banner = mondayBanner }: { purchasable: boolean; pending?: boolean; banner?: BannerContent }) {
  return (
    <section aria-label={banner.day + " deal"} className="mx-auto w-full max-w-6xl px-3 py-2 sm:px-6">
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border p-0 shadow-none">
        <Link href={banner.day === "Monday" ? "/product/monday-bbq-beast" : banner.day === "Wednesday" ? "/product/wednesday-peri-beast" : "/menu/burgers"} className="nb-promo-banner relative isolate grid min-h-[144px] grid-cols-[minmax(0,0.91fr)_minmax(0,1.09fr)] items-center overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] sm:min-h-52 sm:grid-cols-2">
          <span className="relative z-10 flex min-w-0 flex-col items-start gap-1 py-3 pl-3 pr-1 sm:gap-2 sm:py-5 sm:pl-8">
            <span className="nb-promo-day inline-flex rounded-md px-2.5 py-1 text-[11px] font-extrabold uppercase leading-tight tracking-wide sm:px-3.5 sm:text-sm">{banner.day} only</span>
            <span className="nb-promo-title"><span className="nb-promo-title-red">{banner.headline}</span>{" "}<span className="nb-promo-title-gold">{banner.accent}</span></span>
            <span className="text-[clamp(1.15rem,5.2vw,1.45rem)] font-bold leading-none tracking-tight tabular-nums sm:text-3xl">{campaignPrice(banner.priceCents)}</span>
            <span className="nb-promo-pill mt-0.5 inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-tight sm:min-h-8 sm:px-4 sm:text-xs">{banner.day !== "Monday" && banner.day !== "Wednesday" ? "View menu" : pending ? "View deal" : purchasable ? "Order now" : "View offer"} <span aria-hidden="true">→</span></span>{banner.day !== "Monday" && banner.day !== "Wednesday" && <span className="text-[11px] text-white">Online offer not available</span>}
          </span>
          <span className="nb-promo-food relative z-0 self-stretch min-w-0">
            <Image src={banner.image} unoptimized alt="" fill sizes="(max-width: 640px) 57vw, (max-width: 1152px) 50vw, 540px" className="object-contain object-center" />
          </span>
        </Link>
      </Card>
    </section>
  );
}

export default function MondayPromotionBanner() {
  const { offer, loading, banner, bannerConfigured, wednesdayOffer } = useMondayPromotionState();
  if (bannerConfigured) return banner ? <CompactMondayOffer banner={banner} purchasable={banner.day === "Monday" ? offer?.purchasable === true : banner.day === "Wednesday" && wednesdayOffer?.purchasable === true} /> : null;
  // Product content is local; Sydney weekday is only a display hint while live
  // eligibility is pending. No ordering is enabled by this client-side hint.
  const monday = new Intl.DateTimeFormat("en-AU", { timeZone: mondayBbqPromotion.timezone, weekday: "short" }).format(new Date()) === "Mon";
  if (!offer && !(loading && monday)) return null;
  return <CompactMondayOffer purchasable={offer?.purchasable === true} pending={!offer} />;
}
