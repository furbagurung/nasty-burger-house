import AdminBannerEditor from "@/app/components/admin-banner-editor";
import { readBanner } from "@/app/lib/promotions/banner-settings";
import { campaignDays, type BannerContent } from "@/app/lib/promotions/banner-content";
import AdminPromotionControl from "@/app/components/admin-promotion-control";
import { readPromotionSettings } from "@/app/lib/promotions/settings";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { verifyAdmin } from "@/app/lib/admin-auth";
import { mondayBbqPromotion } from "@/app/lib/promotions/schedule";
import { readMondayStandardCheckoutEligibility } from "@/app/lib/promotions/service";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const auth = await verifyAdmin();
  if (!auth.ok) redirect("/admin/login?return=/admin/promotions");
  const [status, settings] = await Promise.all([readMondayStandardCheckoutEligibility(), readPromotionSettings()]);
  const banners = (await Promise.all(campaignDays.map(readBanner))).filter((b): b is BannerContent => b !== null);
  const labels = {
    active: "Scheduled and eligible",
    disabled: "Disabled",
    "configuration-required": "Configuration required",
    scheduled: "Scheduled for Monday",
    "shop-closed": "Shop closed",
    "invalid-time": "Unavailable",
  };
  return (
    <main className="admin-main space-y-4" aria-label="Promotions">
      <header>
        <h1 className="text-2xl font-semibold">Promotions</h1>
        <p className="text-sm text-muted-foreground">Manage weekly offers and review their availability.</p>
      </header>
      <Card className="nb-theme-surface">
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{mondayBbqPromotion.name}</h2>
              <p className="text-sm text-muted-foreground">Every Monday · Australia/Sydney</p>
            </div>
            <p className="text-xl font-semibold tabular-nums">A$18.99</p>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-sm text-muted-foreground">Schedule status</dt><dd>{labels[status.reason]}</dd></div>
            <div><dt className="text-sm text-muted-foreground">Promotion eligibility</dt><dd>{status.visible ? "Visible on scheduled day" : "Not visible"}</dd></div><div><dt className="text-sm text-muted-foreground">Online checkout</dt><dd>{status.purchasable ? "Available" : "Unavailable"}</dd></div>
            <div><dt className="text-sm text-muted-foreground">Trading hours</dt><dd>Follow shop settings</dd></div>
            <div><dt className="text-sm text-muted-foreground">Drip Points</dt><dd>Normal earning rules</dd></div>
          </dl>
          <AdminPromotionControl key={settings?.updatedAt ?? "unconfigured"} initial={settings} />
          <p className="rounded-md border p-3 text-sm">The offer uses the standard website checkout. New promotional orders are accepted only on Monday during trading hours. Existing Square payment links can be paid later.</p>
        </CardContent>
      </Card>
      <Card className="nb-theme-surface"><CardContent className="space-y-4"><h2 className="text-lg font-semibold">Weekly banner editor</h2><p className="text-sm text-muted-foreground">Prepare each day separately. Changes publish on the selected Sydney weekday when enabled.</p><AdminBannerEditor initial={banners}/></CardContent></Card>
    </main>
  );
}
