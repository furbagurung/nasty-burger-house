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
      <Card className="overflow-hidden gap-0 rounded-2xl border border-border bg-card p-0 shadow-none">
        <Link href="/product/monday-bbq-beast" className="grid min-h-36 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--nb-promo-charcoal)] via-[var(--nb-promo-charcoal)] to-[var(--nb-promo-red)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-ring sm:min-h-44 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)]">
          <span className="relative z-10 flex min-w-0 flex-col items-start gap-1 py-3 pl-4 pr-1 sm:gap-1.5 sm:py-4 sm:pl-7">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nb-promo-ink)]">Monday only</span>
            <span className="text-base font-extrabold leading-tight text-[var(--nb-promo-ink)] sm:text-2xl">BBQ Beast Combo</span>
            <span className="text-xs leading-snug text-[var(--nb-promo-ink)] sm:text-sm">Burger + fries + drink</span>
            <span className="text-2xl font-extrabold leading-none tabular-nums text-[var(--nb-promo-ink)] sm:text-3xl">{price}</span>
            <span className="mt-1 inline-flex min-h-9 items-center rounded-full bg-[var(--nb-promo-ink)] px-3 py-2 text-xs font-semibold leading-tight text-[var(--nb-promo-charcoal)] sm:px-4 sm:text-sm">{pending ? "View deal" : purchasable ? "Order now" : "View offer"} <span aria-hidden="true" className="ml-1.5">→</span></span>
          </span>
          <span className="relative mr-2 h-32 overflow-hidden sm:h-44">
            <Image src="/images/monday-bbq-beast-promo.webp" alt="" fill sizes="(max-width: 640px) 45vw, 420px" className="object-contain object-center" />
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
