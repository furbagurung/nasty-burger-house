"use client";

import { BadgeDollarSign, ReceiptText, ShoppingBag, Users, Utensils, Store, Megaphone, ArrowUpRight, LayoutDashboard } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { ServiceStatus } from "@/app/lib/service";
import AdminOfferTip from "@/app/components/admin-offer-tip";
import { menuItems } from "@/app/data/menu";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { AdminAnalyticsData } from "@/app/lib/admin-analytics";
import type { SalesRange } from "@/app/lib/admin-sales-range";
import { AdminPeriodFilter } from "@/components/admin/shared/admin-period-filter";
import { AdminMetricCard } from "@/components/admin/shared/admin-metric-card";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from "@/components/ui/chart";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const normalizeItemName = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");
const productImages = new Map(menuItems.filter(item => item.image).map(item => [normalizeItemName(item.name), item.image]));

function ProductThumbnail({ name }: { name: string }) {
  const image = productImages.get(normalizeItemName(name));
  return (
    <span className="admin-sales-product-thumbnail" aria-hidden="true">
      {image ? <Image src={image} alt="" width={44} height={44} sizes="44px" loading="lazy" /> : <Utensils size={18} />}
    </span>
  );
}

const revenueChartConfig = {
  revenue: {
    label: "Revenue",
    color: "var(--admin-sales-accent)",
  },
} satisfies ChartConfig;

function formatCurrency(value: number, currency: string, compact = false) {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency,
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 1 : 2,
    ...(compact ? { notation: "compact" as const } : {}),
  }).format(value);
}

function DashboardHeading({selection}:{selection:SalesRange}) {
 return <header className="admin-analytics-intro">
   <div className="flex min-w-0 items-center gap-3"><span className="nb-dashboard-heading-icon"><LayoutDashboard size={24} aria-hidden="true"/></span><div><h1 className="text-xl font-bold">Dashboard</h1><p className="flex items-center gap-1 text-sm text-muted-foreground">Business overview <AdminOfferTip text="Completed Square orders, grouped by Sydney time. Customers counts identified buyers."/></p></div></div>
   <AdminPeriodFilter pathname="/admin" selection={selection}/>
 </header>;
}
function ShopOverview({shop}:{shop:ServiceStatus}) {
 return <Card className="admin-analytics-card nb-dashboard-shop"><CardContent className="flex flex-wrap items-center justify-between gap-3">
   <div className="flex min-w-0 flex-1 items-center gap-3"><span className="nb-dashboard-action-icon"><Store size={22} aria-hidden="true"/></span><div className="min-w-0"><h2 className="font-semibold">{shop.statusLabel}</h2><p className="text-sm text-muted-foreground">{shop.tradingHours} · Sydney time</p></div></div>
   <span className="nb-dashboard-shop-state" data-tone={shop.statusTone}>{shop.statusTone==="preview"?"Preview":shop.acceptingOrders?"Open":"Not accepting orders"}</span>
   <Link href="/admin/shop" className={buttonVariants({variant:"outline",className:"min-h-11"})}>Manage shop <ArrowUpRight aria-hidden="true"/></Link>
 </CardContent></Card>;
}
function QuickActions(){
 const actions=[{name:"Orders",href:"/admin/orders",icon:ShoppingBag},{name:"Offers",href:"/admin/promotions",icon:Megaphone},{name:"Shop",href:"/admin/shop",icon:Store},{name:"Menu",href:"/admin/menu",icon:Utensils},{name:"Customers",href:"/admin/customers",icon:Users}];
 return <section aria-labelledby="dashboard-actions-heading" className="space-y-3"><h2 id="dashboard-actions-heading" className="font-semibold">Quick actions</h2><div className="nb-dashboard-actions">{actions.map(({name,href,icon:Icon})=><Link key={href} href={href} className="nb-dashboard-action"><span className="nb-dashboard-action-icon"><Icon size={22} aria-hidden="true"/></span><span>{name}</span><ArrowUpRight size={15} className="nb-dashboard-action-arrow" aria-hidden="true"/></Link>)}</div></section>;
}
export default function SalesOverview({ data, selection, shop }: { data: AdminAnalyticsData; selection: SalesRange; shop:ServiceStatus }) {
  if (!data.available) {
    return (
      <main className="admin-main admin-analytics-main admin-sales-main nb-dashboard">
        <DashboardHeading selection={selection} />
        <ShopOverview shop={shop} />
        <Card className="admin-analytics-unavailable">
          <CardHeader>
            <CardTitle>Sales analytics unavailable</CardTitle>
            <CardDescription>{data.error}</CardDescription>
          </CardHeader>
        </Card>
        <QuickActions />
      </main>
    );
  }

  const currency = data.currency;
  const totalChannelRevenue = data.sourceBreakdown.reduce(
    (sum, channel) => sum + channel.revenue,
    0,
  );
  const channels = data.sourceBreakdown.map((entry) => ({
    ...entry,
    key: entry.source === "Website" ? "website" : "square",
    share: totalChannelRevenue > 0 ? (entry.revenue / totalChannelRevenue) * 100 : 0,
  }));
  const websiteShare = channels.find((entry) => entry.key === "website")?.share ?? 0;
  const squareShare = channels.find((entry) => entry.key === "square")?.share ?? 0;
  const maxQuantity = Math.max(1, ...data.topItems.map((item) => item.quantity));

  return (
    <main className="admin-main admin-analytics-main admin-sales-main nb-dashboard">
      <DashboardHeading selection={selection} />
        <ShopOverview shop={shop} />

      <section className="admin-summary-grid admin-sales-metrics admin-kpi-grid" aria-label="Sales summary">
        <AdminMetricCard
          label="Revenue"
          value={formatCurrency(data.metrics.revenue, currency)}
          icon={<BadgeDollarSign size={20} />}
          trend={data.metrics.revenueChange}
          comparisonLabel={selection.mode === "24h" ? "vs prior 24 hours" : `vs prior ${data.periodDays} days`}
          tone="brand"
          index={0}
        />
        <AdminMetricCard
          label="Orders"
          tone="comparison"
          value={data.metrics.orders}
          icon={<ShoppingBag size={20} />}
          trend={data.metrics.ordersChange}
          comparisonLabel={selection.mode === "24h" ? "vs prior 24 hours" : `vs prior ${data.periodDays} days`}
          index={1}
        />
        <AdminMetricCard
          label="Average order"
          value={formatCurrency(data.metrics.averageOrderValue, currency)}
          icon={<ReceiptText size={20} />}
          trend={data.metrics.averageOrderValueChange}
          comparisonLabel={selection.mode === "24h" ? "vs prior 24 hours" : `vs prior ${data.periodDays} days`}
          index={2}
        />
        <AdminMetricCard
          label="Customers"
          value={data.metrics.customers}
          icon={<Users size={20} />}
          trend={data.metrics.customersChange}
          comparisonLabel={selection.mode === "24h" ? "vs prior 24 hours" : `vs prior ${data.periodDays} days`}
          hint="Identified buyers"
          index={3}
        />
      </section>

      <section className="admin-sales-charts" aria-label="Sales performance">
        <Card className="admin-analytics-card admin-sales-revenue-card">
          <CardHeader>
            <div className="admin-sales-card-heading">
              <div>
                <CardTitle>Sales performance</CardTitle>
                <CardDescription>{selection.mode === "24h" ? "Hourly sales" : selection.mode === "1y" ? "Monthly sales" : selection.mode === "3m" ? "Weekly sales" : "Daily sales"}</CardDescription>
              </div>
              <span className="admin-sales-card-period">{data.periodLabel}</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-2xl font-bold tabular-nums">{formatCurrency(data.metrics.revenue,currency)}</p>
            <ChartContainer
              config={revenueChartConfig}
              className="admin-sales-revenue-chart h-[18rem] w-full aspect-auto"
            >
              <AreaChart
                accessibilityLayer
                data={data.dailySales}
                margin={{ left: 0, right: 12, top: 14, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="admin-sales-revenue-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-revenue)" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="var(--color-revenue)" stopOpacity={0.015} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.65} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={26}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={58}
                  tickFormatter={(value) => formatCurrency(Number(value), currency, true)}
                />
                <ChartTooltip
                  cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
                  content={
                    <ChartTooltipContent
                      indicator="line"
                      formatter={(value) => (
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatCurrency(Number(value), currency)}
                        </span>
                      )}
                    />
                  }
                />
                <Area
                  dataKey="revenue"
                  type="monotone"
                  fill="url(#admin-sales-revenue-fill)"
                  stroke="var(--color-revenue)"
                  isAnimationActive={false}
                  strokeWidth={2.5}
                  activeDot={{ r: 4, fill: "var(--color-revenue)", stroke: "var(--card)", strokeWidth: 2 }}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="admin-analytics-card admin-sales-channels-card">
          <CardHeader>
            <CardTitle>Sales channels</CardTitle>
            <CardDescription>Website vs Square / POS</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="admin-sales-channel-total">
              <span>Channel revenue</span>
              <strong>{formatCurrency(totalChannelRevenue, currency)}</strong>
            </div>

            <div
              className="admin-sales-channel-track"
              role="img"
              aria-label={`Website ${websiteShare.toFixed(1)} percent, Square / POS ${squareShare.toFixed(1)} percent of revenue`}
            >
              <span
                className="admin-sales-channel-fill"
                style={{ width: `${websiteShare}%` }}
              />
            </div>

            <div className="admin-sales-channel-list">
              {channels.map((entry) => (
                <div key={entry.key} className="admin-sales-channel-row">
                  <div className="admin-sales-channel-identity">
                    <span
                      className={`admin-sales-channel-dot is-${entry.key}`}
                      aria-hidden="true"
                    />
                    <span>{entry.source}</span>
                    <small>{entry.orders.toLocaleString("en-AU")} orders</small>
                  </div>
                  <div className="admin-sales-channel-amount">
                    <strong>{formatCurrency(entry.revenue, currency)}</strong>
                    <span>{entry.share.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <QuickActions />
      <Card className="admin-analytics-card admin-sales-products-card">
        <CardHeader>
          <div className="admin-sales-card-heading">
            <div>
              <CardTitle>Top-selling items</CardTitle>
              <CardDescription>By units sold</CardDescription>
            </div>
            <span className="admin-sales-card-period">{data.periodLabel}</span>
          </div>
        </CardHeader>
        <CardContent>
          {data.topItems.length === 0 ? (
            <div className="admin-analytics-empty">
              No item sales this period.
            </div>
          ) : (
            <Table className="admin-sales-products-table" aria-label="Top-selling items">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Item</TableHead>
                  <TableHead scope="col" className="admin-sales-numeric">Units</TableHead>
                  <TableHead scope="col" className="admin-sales-numeric">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topItems.map((item) => (
                  <TableRow key={item.name}>
                    <TableCell>
                      <div className="admin-sales-product-identity">
                        <ProductThumbnail name={item.name} />
                        <div className="admin-sales-product-details">
                          <strong title={item.name}>{item.name}</strong>
                          <div className="admin-sales-product-track" aria-hidden="true">
                            <span
                              style={{ width: `${(item.quantity / maxQuantity) * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="admin-sales-numeric admin-sales-units">
                      {item.quantity.toLocaleString("en-AU")}
                    </TableCell>
                    <TableCell className="admin-sales-numeric admin-sales-item-revenue">
                      {formatCurrency(item.revenue, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
