"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { adultDrinkChoices, menuItems } from "../data/menu";
import { useMenuAvailability } from "./use-menu-availability";
import { mergeIdenticalCartLines } from "../lib/cart-lines";
import type { CartLine } from "../lib/order";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

type Offer = { id: string; name: string; priceCents: number; purchasable: boolean };

export type MondayOffer = Offer;

export function useMondayPromotionState(initialOffer?: Offer | null, enabled = true) {
  const [offer, setOffer] = useState<Offer | null>(initialOffer ?? null);
  const [loading, setLoading] = useState(initialOffer === undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let controller: AbortController | undefined;
    async function refresh() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const response = await fetch("/api/promotions", { cache: "no-store", signal: request.signal });
        if (!response.ok) throw new Error("Promotion unavailable");
        const data = await response.json();
        const item = Array.isArray(data.promotions) ? data.promotions.find((entry: Offer) => entry.id === "monday-bbq-beast") : null;
        if (!stopped && !request.signal.aborted) { setOffer(item ?? null); setFailed(false); setLoading(false); }
      } catch {
        if (!stopped && !request.signal.aborted) { setOffer(null); setFailed(true); setLoading(false); }
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { stopped = true; controller?.abort(); window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [enabled]);
  return { offer, loading, failed };
}

export function useMondayPromotion() { return useMondayPromotionState().offer; }

export function MondayPromotionCard({ offer, configure = false }: { offer: Offer | null; configure?: boolean }) {
  const [drink, setDrink] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { soldOutIds } = useMenuAvailability();
  const choices = adultDrinkChoices.filter(name => !menuItems.some(item => item.category === "drinks" && item.name === name && soldOutIds.includes(item.id)));
  if (!offer) return null;
  const canAdd = offer.purchasable && choices.some(name => name === drink) && !soldOutIds.includes("bbq-beast");
  async function addToCart() {
    if (!canAdd || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/promotions", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data.promotions?.some((item: Offer) => item.id === offer?.id && item.purchasable)) throw new Error("This offer is no longer available.");
      const raw = window.localStorage.getItem("nasty-burger-cart-v2") ?? window.localStorage.getItem("nasty-burger-phase-one-cart");
      const existing = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(existing)) throw new Error("Please reopen your cart and try again.");
      const line: CartLine = { lineId: crypto.randomUUID(), itemId: "bbq-beast", promotionId: "monday-bbq-beast", quantity, combo: true, drink, modifiers: [], removedIngredients: [], boxBurgers: [], boxDrinks: [], bun: "regular" };
      window.localStorage.setItem("nasty-burger-cart-v2", JSON.stringify(mergeIdenticalCartLines([...existing, line])));
      window.location.assign("/?cart=1");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to add this offer."); } finally { setBusy(false); }
  }
  return (
    <section aria-label="Monday deal" className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
      <Card className="nb-theme-surface overflow-hidden p-0">
        <CardContent className="grid gap-0 p-0 sm:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden bg-white sm:aspect-auto sm:min-h-64">
            <Image src="/images/monday-bbq-beast-combo.webp" alt="BBQ Beast burger with seasoned fries and a can of Coke" fill sizes="(max-width: 640px) 100vw, 50vw" className="object-contain" />
          </div>
          <div className="flex flex-col justify-center gap-3 p-5 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide">Monday deal</p>
            <h2 className="nb-theme-text-primary text-2xl font-bold leading-tight sm:text-3xl">{offer.name}</h2>
            <p className="text-sm text-muted-foreground">BBQ Beast burger, fries and your choice of standard drink.</p>
            <p className="nb-theme-text-primary text-4xl font-bold tabular-nums">{new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(offer.priceCents / 100)}</p>
            {!offer.purchasable && <p className="nb-theme-text-primary text-sm font-semibold">Monday only · Online ordering for this deal is not available yet.</p>}
            {configure && !offer.purchasable && <p className="text-sm text-muted-foreground">Includes one standard drink, subject to availability.</p>}
            {configure && offer.purchasable ? <>
              <fieldset className="space-y-2" disabled={!offer.purchasable || busy}>
                <legend className="text-sm font-semibold">Choose your drink</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{choices.map(name => {
                  const image = menuItems.find(item => item.category === "drinks" && item.name === name)?.image;
                  return <button key={name} type="button" aria-pressed={drink === name} onClick={() => { setDrink(name); setError(""); }} className={`flex min-h-16 items-center gap-2 rounded-xl border p-2 text-left text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${drink === name ? "border-primary ring-1 ring-primary bg-accent" : "border-border bg-muted hover:bg-accent"}`}>
                    {image && <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-white"><Image src={image} alt="" fill sizes="48px" className="object-contain" /></span>}
                    <span className="nb-theme-text-primary">{name}</span>
                  </button>;
                })}</div>
              </fieldset>
              <QuantityStepper label="Combo quantity" value={quantity} min={1} max={20} disabled={!offer.purchasable || busy} onChange={setQuantity} />
              <Button disabled={!canAdd || busy} onClick={addToCart} className="min-h-11">Add to cart · {new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(offer.priceCents * quantity / 100)}</Button>
              {!offer.purchasable && <p className="text-sm text-muted-foreground">Online ordering for this offer is not available yet.</p>}
              {error && <p role="alert" className="text-sm">{error}</p>}
            </> : !configure ? <Link href="/menu/monday-deal" className="inline-flex min-h-11 w-fit items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">View Monday deal</Link> : null}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default function MondayPromotionBanner() {
  const offer = useMondayPromotion();
  return <MondayPromotionCard offer={offer} />;
}
