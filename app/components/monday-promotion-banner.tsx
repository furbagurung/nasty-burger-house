"use client";

import Image from "next/image";
import Link from "next/link";
import { menuItems } from "../data/menu";
import { useEffect, useSyncExternalStore } from "react";
import { Card } from "@/components/ui/card";
import { mondayBbqPromotion } from "../lib/promotions/schedule";

type Offer = { id: string; name: string; priceCents: number; purchasable: boolean };
export type MondayOffer = Offer;
type Snapshot = { offer: Offer | null; loading: boolean; failed: boolean };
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
      snapshot = { offer, loading: false, failed: false };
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
  return state === initial && initialOffer !== undefined ? { offer: initialOffer, loading: false, failed: false } : state;
}

export function useMondayPromotion() { return useMondayPromotionState().offer; }

const product = menuItems.find(item => item.id === mondayBbqPromotion.id)!;
const price = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(product.price);

export function MondayPromotionCard({ offer }: { offer: Offer | null }) {
  if (!offer) return null;
  return <CompactMondayOffer purchasable={offer.purchasable} />;
}

function CompactMondayOffer({ purchasable, pending = false }: { purchasable: boolean; pending?: boolean }) {
  return (
    <section aria-label="Monday deal" className="mx-auto w-full max-w-6xl px-3 py-2 sm:px-6">
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border p-0 shadow-none">
        <Link href="/product/monday-bbq-beast" className="nb-promo-banner relative isolate grid min-h-[154px] grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] items-center overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] sm:min-h-52 sm:grid-cols-2">
          <span className="relative z-10 flex min-w-0 flex-col items-start gap-1 py-3 pl-3 pr-1 sm:gap-2 sm:py-5 sm:pl-8">
            <span className="nb-promo-pill inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase leading-tight tracking-wider sm:px-3.5 sm:text-xs">Monday only</span>
            <span className="block text-[clamp(1rem,4.7vw,1.25rem)] font-black leading-[1.05] tracking-tight sm:text-3xl lg:text-4xl">BBQ Beast <span className="sm:whitespace-nowrap">Combo</span></span>
            <span className="nb-promo-description text-xs leading-tight sm:text-sm">Burger + fries + drink</span>
            <span className="text-[clamp(1.7rem,7vw,2.1rem)] font-black leading-none tracking-tight tabular-nums sm:text-5xl">{price}</span>
            <span className="nb-promo-pill mt-1 inline-flex min-h-9 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold leading-tight sm:px-5 sm:text-sm">{pending ? "View deal" : purchasable ? "Order now" : "View offer"} <span aria-hidden="true">→</span></span>
          </span>
          <span className="relative z-0 h-full min-h-[154px] sm:min-h-52">
            <Image src="/images/monday-bbq-beast-promo.webp" alt="" fill sizes="(max-width: 640px) 49vw, (max-width: 1152px) 50vw, 540px" className="object-contain object-right" />
          </span>
        </Link>
      </Card>
    </section>
  );
}

export default function MondayPromotionBanner() {
  const { offer, loading } = useMondayPromotionState();
  // Product content is local; Sydney weekday is only a display hint while live
  // eligibility is pending. No ordering is enabled by this client-side hint.
  const monday = new Intl.DateTimeFormat("en-AU", { timeZone: mondayBbqPromotion.timezone, weekday: "short" }).format(new Date()) === "Mon";
  if (!offer && !(loading && monday)) return null;
  return <CompactMondayOffer purchasable={offer?.purchasable === true} pending={!offer} />;
}
