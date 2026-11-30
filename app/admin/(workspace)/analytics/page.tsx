import { Suspense } from "react";
import { BarChart3 } from "lucide-react";
import { AdminPeriodFilter } from "@/components/admin/shared/admin-period-filter";
import AdminOfferTip from "@/app/components/admin-offer-tip";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { SalesRange } from "@/app/lib/admin-sales-range";
import { redirect } from "next/navigation";
import TrafficAnalyticsSection from "@/features/admin/analytics/components/traffic-analytics-section";
import { verifyAdmin } from "@/app/lib/admin-auth";
import { loadAdminTrafficAnalytics } from "@/app/lib/admin-traffic-analytics";
import { resolveCustomDays, resolveReportPeriod } from "@/app/lib/admin-report-period";
import { resolveSalesRange } from "@/app/lib/admin-sales-range";

export const dynamic = "force-dynamic";
async function TrafficReport({selection}:{selection:SalesRange}) {
  return <TrafficAnalyticsSection data={await loadAdminTrafficAnalytics(selection)} />;
}
function TrafficLoading(){return <div role="status" className="space-y-4"><p className="text-sm text-muted-foreground">Loading traffic report…</p><div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-hidden="true">{Array.from({length:4},(_,i)=><Card key={i} className="shadow-none"><CardContent className="space-y-3"><Skeleton className="h-4 w-2/3 motion-reduce:animate-none"/><Skeleton className="h-8 w-4/5 motion-reduce:animate-none"/></CardContent></Card>)}</div><Skeleton className="h-64 w-full motion-reduce:animate-none" aria-hidden="true"/></div>;}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[]; days?: string | string[] }>;
}) {
  const auth = await verifyAdmin();
  if (!auth.ok) {
    redirect("/admin/login?return=/admin/analytics");
  }

  const params = await searchParams;
  const selection = resolveSalesRange(
    resolveReportPeriod(typeof params.range === "string" ? params.range : undefined),
    new Date(),
    resolveCustomDays(typeof params.days === "string" ? params.days : undefined),
  );

  return (
    <main className="admin-main admin-analytics-main admin-traffic-main nb-dashboard nb-traffic-refresh">
      <header className="admin-analytics-intro"><div className="flex min-w-0 items-center gap-3"><span className="nb-dashboard-heading-icon"><BarChart3 size={24} aria-hidden="true"/></span><div><h1 className="text-xl font-bold">Analytics</h1><p className="flex items-center gap-1 text-sm text-muted-foreground">Website traffic <AdminOfferTip text="Website visits from Vercel Analytics, excluding admin pages. Data availability depends on your analytics plan."/></p></div></div><AdminPeriodFilter pathname="/admin/analytics" selection={selection}/></header>
      <Suspense key={selection.mode+selection.from+selection.to} fallback={<TrafficLoading/>}><TrafficReport selection={selection}/></Suspense>
    </main>
  );
}
