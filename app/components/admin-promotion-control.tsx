"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";
import AdminOfferTip from "./admin-offer-tip";
import { Radio, CheckCircle2 } from "lucide-react";

import type { WeeklyPromotionId } from "../lib/promotions/schedule";

type Settings = { enabled: boolean; updatedAt: string };

export default function AdminPromotionControl({ initial, id, day, onWorking }: { initial: Settings | null; id: WeeklyPromotionId; day: string; onWorking: (busy:boolean)=>void }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function toggle() {
    if (!settings || busy) return;
    setBusy(true);onWorking(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/promotions", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, enabled: !settings.enabled, updatedAt: settings.updatedAt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to save settings.");
      setSettings({ enabled: data.enabled, updatedAt: data.updatedAt });
      setMessage("Saved.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save settings.");
    } finally { setBusy(false);onWorking(false); }
  }
  return (
 <div className="nb-promotions-preference">
 <div className="flex items-start gap-3"><span className="nb-promotions-section-icon"><Radio size={24} aria-hidden="true"/></span><div className="flex-1 min-w-0"><h2 className="flex items-center gap-1 text-lg font-bold">{day} Orders <AdminOfferTip text={day==="Monday"?"Allow Monday orders during shop hours. Turning this off also hides the Monday offer.":"Allow Wednesday orders during shop hours. The banner must also be on."}/></h2></div><Switch className="nb-promotions-switch" aria-label={"Enable "+day+" offer ordering"} checked={settings?.enabled??false} disabled={!settings||busy} onCheckedChange={()=>void toggle()}/></div>
 <p className="nb-promotions-state" data-enabled={settings?.enabled===true}><CheckCircle2 size={18} aria-hidden="true"/>{busy?"Saving…":settings?settings.enabled?"On":"Off":"Setup needed"}</p>
 {message&&<p role="status" className="text-sm">{message}</p>}
 </div>);
}
