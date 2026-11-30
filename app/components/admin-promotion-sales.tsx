import Link from "next/link";
import { BarChart3,ShoppingBag,Package,Wallet } from "lucide-react";
import { Card,CardContent } from "@/components/ui/card";
import AdminOfferTip from "./admin-offer-tip";
import {campaignPrice} from "../lib/promotions/banner-content";
import type {loadPromotionSales} from "../lib/promotions/admin-sales";
const dateFormat=new Intl.DateTimeFormat("en-AU",{timeZone:"Australia/Sydney",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
export default function AdminPromotionSales({data}:{data:Awaited<ReturnType<typeof loadPromotionSales>>}){
 return <Card className="nb-promotions-card"><CardContent className="space-y-4">
 <header className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="nb-promotions-section-icon"><BarChart3 size={24}/></span><h2 className="text-lg font-bold">Offer Sales</h2><AdminOfferTip text="Completed website orders only, by Sydney closing date. Gross sales before refunds; POS excluded."/></div><div className="flex gap-2">{[7,30].map(days=><Link key={days} href={"/admin/promotions?salesDays="+days+"#offer-sales"} aria-current={data.days===days?"true":undefined} className="rounded-md border px-3 py-2 text-sm font-medium" style={data.days===days?{background:"var(--promo-admin-accent)",color:"var(--promo-admin-on-accent)"}:undefined}>{days} days</Link>)}</div></header>
 <p className="text-xs text-muted-foreground">Website · Completed orders · Before refunds</p>
 {!data.available?<p role="status">Sales unavailable. Try again later.</p>:<>
 <div className="grid gap-3 sm:grid-cols-3">{[{label:"Orders",value:data.totalOrders,icon:ShoppingBag},{label:"Combos sold",value:data.totalQuantity,icon:Package},{label:"Gross sales",value:campaignPrice(data.totalRevenueCents),icon:Wallet}].map(({label,value,icon:Icon})=><div key={label} className="rounded-xl border p-4"><div className="flex items-center gap-2 text-sm text-muted-foreground"><Icon size={18}/>{label}</div><p className="mt-2 text-xl font-bold tabular-nums">{value}</p></div>)}</div>
 <div className="grid gap-3 sm:grid-cols-2">{data.offers.map(offer=><div key={offer.id} className="rounded-xl border p-4"><p className="font-semibold">{offer.name}</p><div className="mt-3 flex flex-wrap justify-between gap-2 text-sm"><span>{offer.quantity} sold · {offer.orders} orders</span><strong>{campaignPrice(offer.revenueCents)}</strong></div></div>)}</div>
 <h3 className="font-semibold">Recent sales</h3>
 {data.recent.length?<div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left text-muted-foreground"><th className="p-2">Order</th><th className="p-2">Date</th><th className="p-2">Offer</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Sales</th></tr></thead><tbody>{data.recent.map(row=><tr key={row.reference+row.name} className="border-b"><td className="p-2">{row.reference}</td><td className="p-2 whitespace-nowrap">{dateFormat.format(new Date(row.date))}</td><td className="p-2">{row.name}</td><td className="p-2 text-right">{row.quantity}</td><td className="p-2 text-right">{campaignPrice(row.revenueCents)}</td></tr>)}</tbody></table></div>:<p className="text-sm text-muted-foreground">No completed offer sales in this period.</p>}
 {data.skippedLines>0&&<p role="status" className="text-sm">Some lines could not be verified and were excluded.</p>}
 </>}
 </CardContent></Card>;
}
