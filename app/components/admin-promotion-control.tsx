"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Settings = { enabled: boolean; updatedAt: string };

export default function AdminPromotionControl({ initial }: { initial: Settings | null }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function toggle() {
    if (!settings || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/promotions", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !settings.enabled, updatedAt: settings.updatedAt }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to save settings.");
      setSettings({ enabled: data.enabled, updatedAt: data.updatedAt });
      setMessage("Campaign preference saved. Online checkout remains locked.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save settings.");
    } finally { setBusy(false); }
  }
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Campaign preference</h3>
          <p className="text-sm text-muted-foreground">{settings ? (settings.enabled ? "Enabled" : "Disabled") : "Database setup required"}</p>
        </div>
        <Button type="button" variant={settings?.enabled ? "outline" : "default"} disabled={!settings || busy} onClick={toggle} className="min-h-11">
          {busy ? "Saving…" : settings?.enabled ? "Disable campaign" : "Enable campaign"}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">This preference does not override the release safety lock or Monday trading hours.</p>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
