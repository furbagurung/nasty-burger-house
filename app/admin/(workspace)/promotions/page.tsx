import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import AdminPromotionSales from "@/app/components/admin-promotion-sales";
import { loadPromotionSales } from "@/app/lib/promotions/admin-sales";
import AdminPromotionsGuide from "@/app/components/admin-promotions-guide";
import { Megaphone, Tag } from "lucide-react";
import AdminBannerEditor from "@/app/components/admin-banner-editor";
import { readBanner } from "@/app/lib/promotions/banner-settings";
import { campaignDays, todayCampaignDay, type BannerContent } from "@/app/lib/promotions/banner-content";
import { readPromotionSettings } from "@/app/lib/promotions/settings";
import { redirect } from "next/navigation";
import { verifyAdmin } from "@/app/lib/admin-auth";
import { wednesdayPeriPromotion } from "@/app/lib/promotions/schedule";
import { readMondayStandardCheckoutEligibility, readWednesdayStandardCheckoutEligibility } from "@/app/lib/promotions/service";
export const dynamic = "force-dynamic";
async function OfferSalesSection({sales}:{sales:ReturnType<typeof loadPromotionSales>}) { return <AdminPromotionSales data={await sales}/>; }
export default async function AdminPromotionsPage({searchParams}:{searchParams:Promise<{salesDays?:string|string[]}>}) {
 const auth=await verifyAdmin();
 if(!auth.ok) redirect("/admin/login?return=/admin/promotions");
 const params=await searchParams;
 const salesDays=params.salesDays==="7"?7:30;
 const sales=loadPromotionSales(salesDays);
 const [monday,wednesday,mondaySettings,wednesdaySettings,rows]=await Promise.all([readMondayStandardCheckoutEligibility(),readWednesdayStandardCheckoutEligibility(),readPromotionSettings(),readPromotionSettings(wednesdayPeriPromotion.id),Promise.all(campaignDays.map(readBanner))]);
 const banners=rows.filter((row):row is BannerContent=>row!==null);
 return <main className="admin-main nb-promotions-admin space-y-5" aria-label="Promotions">
 <header className="nb-promotions-header flex items-center gap-4"><span className="nb-promotions-heading-icon"><Megaphone size={26} aria-hidden="true"/></span><div className="min-w-0"><h1>Offers</h1></div><AdminPromotionsGuide/><div className="nb-promotions-decoration" aria-hidden="true"><Megaphone/><Tag/></div></header>
 <AdminBannerEditor initial={banners} today={todayCampaignDay()} statuses={{Monday:monday,Wednesday:wednesday}} orderSettings={{Monday:mondaySettings,Wednesday:wednesdaySettings}}/>
 <section id="offer-sales"><Suspense fallback={<div role="status" className="space-y-3"><p className="text-sm text-muted-foreground">Loading offer sales…</p><Skeleton className="h-40 w-full motion-reduce:animate-none"/></div>}><OfferSalesSection sales={sales}/></Suspense></section>
 </main>;
}
