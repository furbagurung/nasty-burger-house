"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";

type Offer = { id: string; name: string; priceCents: number; purchasable: boolean };

export default function MondayPromotionBanner() {
  const [offer, setOffer] = useState<Offer | null>(null);
  useEffect(() => {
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
        if (!stopped && !request.signal.aborted) setOffer(item ?? null);
      } catch {
        if (!stopped && !request.signal.aborted) setOffer(null);
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { stopped = true; controller?.abort(); window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, []);
  if (!offer) return null;
  return (
    <section aria-label="Monday deal" className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
      <Card className="nb-theme-surface overflow-hidden p-0">
        <CardContent className="grid gap-0 p-0 sm:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden bg-white sm:aspect-auto sm:min-h-64">
            <Image src="/images/monday-bbq-beast-combo.webp" alt="BBQ Beast burger with seasoned fries and a can of Coke" fill sizes="(max-width: 640px) 100vw, 50vw" className="object-contain" />
          </div>
          <div className="flex flex-col justify-center gap-3 p-5 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-wide">Monday deal</p>
            <h2 className="text-2xl font-bold leading-tight">{offer.name}</h2>
            <p className="text-sm text-muted-foreground">BBQ Beast burger, fries and your choice of standard drink.</p>
            <p className="text-3xl font-bold tabular-nums">{new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" }).format(offer.priceCents / 100)}</p>
            <p className="text-sm text-muted-foreground">Online ordering for this offer is not available yet.</p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
