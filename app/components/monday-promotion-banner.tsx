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
      <Card className="nb-theme-surface gap-0 overflow-hidden p-0">
        <Link href="/product/monday-bbq-beast" className="grid min-h-28 grid-cols-[36%_1fr] items-center gap-3 rounded-xl p-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] sm:grid-cols-[160px_1fr_auto] sm:gap-5 sm:p-3">
          <span className="relative h-24 overflow-hidden rounded-lg bg-white sm:h-28">
            <Image src={product.image!} alt="" fill sizes="(max-width: 640px) 128px, 160px" className="object-contain" />
          </span>
          <span className="min-w-0 space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wide nb-theme-text-secondary">Monday only</span>
            <span className="block text-sm font-bold leading-tight nb-theme-text-primary sm:text-lg">BBQ Beast Combo</span>
            <span className="block text-xs nb-theme-text-secondary">Burger + fries + drink</span>
            <span className="block text-xl font-bold tabular-nums nb-theme-text-primary sm:text-2xl">{price}</span>
          </span>
          <span className="col-start-2 text-xs font-semibold text-foreground sm:col-start-3 sm:row-start-1 sm:pr-3">{pending ? "Check availability →" : purchasable ? "Order now →" : "View offer →"}</span>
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
