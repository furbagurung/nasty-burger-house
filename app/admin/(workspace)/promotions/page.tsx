import Image from "next/image";
import { CalendarDays, Eye, Megaphone, ShoppingCart, Star, Tag, Image as ImageIcon } from "lucide-react";
import AdminBannerEditor from "@/app/components/admin-banner-editor";
import { readBanner } from "@/app/lib/promotions/banner-settings";
import { campaignDays, type BannerContent } from "@/app/lib/promotions/banner-content";
import AdminPromotionControl from "@/app/components/admin-promotion-control";
import { readPromotionSettings } from "@/app/lib/promotions/settings";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { verifyAdmin } from "@/app/lib/admin-auth";
import { readMondayStandardCheckoutEligibility } from "@/app/lib/promotions/service";
export const dynamic = "force-dynamic";
export default async function AdminPromotionsPage() {
 const auth=await verifyAdmin();
 if(!auth.ok) redirect("/admin/login?return=/admin/promotions");
 const [status,settings,rows]=await Promise.all([readMondayStandardCheckoutEligibility(),readPromotionSettings(),Promise.all(campaignDays.map(readBanner))]);
 const banners=rows.filter((row):row is BannerContent=>row!==null);
 const monday=banners.find(row=>row.day==="Monday");
 const labels={active:"Active",disabled:"Disabled","configuration-required":"Setup needed",scheduled:"Scheduled","shop-closed":"Shop closed","invalid-time":"Unavailable"};
 const stats=[{label:"Scheduled day",value:"Monday",icon:CalendarDays},{label:"Visibility",value:status.visible&&monday?.enabled!==false?"Visible":"Not visible",icon:Eye},{label:"Checkout",value:status.purchasable?"Available":"Unavailable",icon:ShoppingCart},{label:"Status",value:labels[status.reason],icon:Star}];
 return <main className="admin-main nb-promotions-admin space-y-5" aria-label="Promotions">
 <header className="nb-promotions-header flex items-center gap-4"><span className="nb-promotions-heading-icon"><Megaphone size={26} aria-hidden="true"/></span><div className="min-w-0"><h1>Promotions</h1><p className="text-muted-foreground">Manage your weekly offers and banner campaigns.</p></div><div className="nb-promotions-decoration" aria-hidden="true"><Megaphone/><Tag/></div></header>
 <div className="nb-promotions-overview">
 <Card className="nb-promotions-card"><CardContent className="nb-promotions-summary">
 <div className="nb-promotions-thumbnail nb-promo-banner"><Image src={monday?.image||"/images/monday-bbq-beast-promo.webp"} alt="Monday combo artwork" fill unoptimized className="object-contain"/></div>
 <div className="min-w-0 space-y-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-bold text-lg">Monday BBQ Beast Combo</h2><p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={15} aria-hidden="true"/> Every Monday · Australia/Sydney</p></div><span className="nb-promotions-price"><Tag size={16} aria-hidden="true"/> A$18.99</span></div>
 <dl className="nb-promotions-stats">{stats.map(({label,value,icon:Icon})=><div key={label}><Icon size={20} aria-hidden="true"/><div><dt>{label}</dt><dd>{value}</dd></div></div>)}</dl></div>
 </CardContent></Card>
 <Card className="nb-promotions-card"><CardContent className="h-full"><AdminPromotionControl key={settings?.updatedAt??"unconfigured"} initial={settings}/></CardContent></Card>
 </div>
 <Card className="nb-promotions-card"><CardContent className="space-y-5"><header className="flex items-center gap-3"><span className="nb-promotions-section-icon"><ImageIcon size={24} aria-hidden="true"/></span><div><h2 className="text-lg font-bold">Weekly Banner Editor</h2><p className="text-sm text-muted-foreground">Create and manage your promotional banner for each weekday.</p></div></header><AdminBannerEditor initial={banners}/></CardContent></Card>
 </main>;
}
