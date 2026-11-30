"use client";

import { useState } from "react";
import AdminOfferTip from "@/app/components/admin-offer-tip";
import { Button } from "@/components/ui/button";
import { Eye, Layers3, Smartphone, UsersRound } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import type { AdminTrafficAnalyticsData } from "@/app/lib/admin-traffic-analytics";
import { AdminMetricCard } from "@/components/admin/shared/admin-metric-card";
import { CountryFlagIcon, ReferrerFavicon } from "./traffic-rank-icon";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const trafficChartConfig = {
  pageviews: {
    label: "Page views",
    color: "var(--admin-traffic-accent)",
  },
  visitors: {
    label: "Visitors",
    color: "var(--admin-traffic-visitor)",
  },
} satisfies ChartConfig;

const deviceChartConfig = {
  mobile: {
    label: "Mobile",
    color: "var(--admin-traffic-accent)",
  },
  desktop: {
    label: "Desktop",
    color: "var(--admin-traffic-visitor)",
  },
  other: {
    label: "Other",
    color: "var(--admin-traffic-neutral)",
  },
} satisfies ChartConfig;

const regionNames =
  typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en-AU"], { type: "region" })
    : null;

function countryLabel(code: string) {
  if (!code || code === "Unknown") return "Unknown";
  try { return regionNames?.of(code) ?? code; } catch { return code; }
}

function deviceLabel(value: string) {
  if (!value) return "Other";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function compactNumber(value: number) {
  return new Intl.NumberFormat("en-AU", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function RankedList({
  items,
  valueLabel,
  iconType,
}: {
  items: Array<{
    label: string;
    visitors: number;
    pageviews: number;
    countryCode?: string;
  }>;
  valueLabel?: "visitors" | "pageviews";
  iconType?: "referrer" | "country";
}) {
  const metric = valueLabel ?? "pageviews";
  const maxValue = Math.max(1, ...items.map((item) => item[metric]));

  if (items.length === 0) {
    return <div className="admin-analytics-empty">No data yet.</div>;
  }

  return (
    <ul className="admin-traffic-ranked-list">
      {items.map((item, index) => (
        <li key={item.label + "-" + index}>
          <div className="admin-traffic-ranked-copy">
            <div>
              <div className="admin-traffic-ranked-heading">
                {iconType === "referrer" && <ReferrerFavicon source={item.label} />}
                {iconType === "country" && (
                  <CountryFlagIcon countryCode={item.countryCode ?? ""} />
                )}
                <strong title={item.label}>{item.label}</strong>
              </div>
              <span>
                {item.visitors.toLocaleString("en-AU")} visitors ·{" "}
                {item.pageviews.toLocaleString("en-AU")} views
              </span>
            </div>
            <div className="admin-traffic-item-bar" aria-hidden="true">
              <span
                style={{
                  width: (item[metric] > 0 ? (item[metric] / maxValue) * 100 : 0) + "%",
                }}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function TrafficAnalyticsSection({
  data,
}: {
  data: AdminTrafficAnalyticsData;
}) {
  const [series,setSeries]=useState<"both"|"visitors"|"pageviews">("both");
  return (
    <section
      className="admin-traffic-section admin-traffic-dashboard"
      aria-label="Website traffic report"
    >
      {!data.available ? (
        <Card className="admin-analytics-unavailable">
          <CardHeader>
            <CardTitle>Traffic unavailable</CardTitle>
            <CardDescription>{data.error}</CardDescription>
          </CardHeader>
          {data.needsToken && (
            <CardContent>
              <p className="admin-traffic-setup-note">
                Add a server-only Vercel API token to view traffic.
              </p>
            </CardContent>
          )}
        </Card>
      ) : (
        <>
          {data.notice && (
            <p
              role="status"
              className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground"
            >
              {data.notice}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"><span>{data.periodLabel} · Sydney time</span><span>Updated {new Intl.DateTimeFormat("en-AU",{timeZone:"Australia/Sydney",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"}).format(new Date(data.generatedAt))}</span></div>
          <section
            className="admin-summary-grid admin-traffic-metrics admin-kpi-grid"
            aria-label="Website traffic summary"
          >
            <AdminMetricCard
              label="Unique visitors"
              value={data.metrics.visitors}
              icon={<UsersRound size={20} />}
              tone="brand"
              index={0}
            />
            <AdminMetricCard
              label="Page views"
              tone="comparison"
              value={data.metrics.pageviews}
              icon={<Eye size={20} />}
              index={1}
            />
            <AdminMetricCard
              label="Views / visitor"
              value={data.metrics.viewsPerVisitor.toFixed(1)}
              icon={<Layers3 size={20} />}
              index={2}
            />
            <AdminMetricCard
              label="Mobile views"
              value={data.metrics.mobileShare.toFixed(1) + "%"}
              icon={<Smartphone size={20} />}
              hint="Of page views"
              index={3}
            />
          </section>

          <section className="admin-analytics-grid" aria-label="Website traffic charts">
            <Card className="admin-analytics-card admin-traffic-trend-card">
              <CardHeader>
                <div className="admin-traffic-card-heading">
                  <div>
                    <CardTitle>Traffic trends</CardTitle>
                    <CardDescription>{data.trendDescription}</CardDescription>
                  </div>
                  <span className="admin-traffic-card-period">{data.periodLabel}</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Traffic chart series">{(["both","visitors","pageviews"] as const).map(mode=><Button key={mode} type="button" variant={series===mode?"secondary":"outline"} className="min-h-9" aria-pressed={series===mode} onClick={()=>setSeries(mode)}>{mode==="both"?"Both":mode==="visitors"?"Visitors":"Page views"}</Button>)}</div>
                <div className="admin-traffic-chart-legend" aria-label="Line chart series">
                  {series !== "visitors" && <span>
                    <i className="admin-traffic-line-key is-pageviews" aria-hidden="true" />
                    Page views
                  </span>}
                  {series !== "pageviews" && <span>
                    <i className="admin-traffic-line-key is-visitors" aria-hidden="true" />
                    Visitors
                  </span>}
                </div>
                <ChartContainer
                  config={trafficChartConfig}
                  className="admin-traffic-line-chart h-[16rem] w-full aspect-auto"
                >
                  <LineChart
                    accessibilityLayer
                    data={data.dailyTraffic}
                    margin={{ left: 0, right: 10, top: 14, bottom: 0 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="var(--border)"
                      strokeOpacity={0.65}
                    />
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
                      width={44}
                      allowDecimals={false}
                      tickFormatter={(value) => compactNumber(Number(value))}
                    />
                    <ChartTooltip
                      cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
                      content={<ChartTooltipContent indicator="line" />}
                    />
                    <Line
                      dataKey="pageviews"
                      hide={series==="visitors"}
                      isAnimationActive={false}
                      type="monotone"
                      stroke="var(--color-pageviews)"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 4,
                        fill: "var(--color-pageviews)",
                        stroke: "var(--card)",
                        strokeWidth: 2,
                      }}
                    />
                    <Line
                      dataKey="visitors"
                      hide={series==="pageviews"}
                      isAnimationActive={false}
                      type="linear"
                      stroke="var(--color-visitors)"
                      strokeWidth={2.1}
                      strokeDasharray="6 4"
                      dot={false}
                      activeDot={{
                        r: 4,
                        fill: "var(--color-visitors)",
                        stroke: "var(--card)",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="admin-analytics-card admin-traffic-device-card">
              <CardHeader>
                <div className="flex items-center gap-1"><CardTitle>Devices</CardTitle><AdminOfferTip text="Device percentages are based on page views, not unique people."/></div>
                <CardDescription>
                  Share of page views
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="admin-analytics-donut-wrap admin-traffic-donut-wrap">
                  <ChartContainer
                    config={deviceChartConfig}
                    className="admin-analytics-chart admin-traffic-device-chart h-[12.5rem] w-full aspect-auto"
                  >
                    <PieChart accessibilityLayer>
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel nameKey="key" />}
                      />
                      <Pie
                        data={data.devices.map((entry) => {
                          const key = ["mobile", "desktop"].includes(
                            entry.device.toLowerCase(),
                          )
                            ? entry.device.toLowerCase()
                            : "other";

                          return {
                            ...entry,
                            key,
                            fill: "var(--color-" + key + ")",
                          };
                        })}
                        dataKey="pageviews"
                        isAnimationActive={false}
                        nameKey="key"
                        innerRadius={58}
                        outerRadius={82}
                        paddingAngle={3}
                        strokeWidth={0}
                      />
                    </PieChart>
                  </ChartContainer>
                  <div className="admin-analytics-donut-center" aria-hidden="true">
                    <span>Page views</span>
                    <strong>
                      {compactNumber(
                        data.devices.reduce((total, row) => total + row.pageviews, 0),
                      )}
                    </strong>
                    <small>{data.periodLabel}</small>
                  </div>
                </div>

                <div className="admin-traffic-device-legend">
                  {data.devices.map((entry) => {
                    const key = ["mobile", "desktop"].includes(
                      entry.device.toLowerCase(),
                    )
                      ? entry.device.toLowerCase()
                      : "other";


                    return (
                      <div key={entry.device}>
                        <span
                          className={
                            "admin-analytics-source-dot is-traffic-" + key
                          }
                          aria-hidden="true"
                        />
                        <span>{deviceLabel(entry.device)}</span>
                        <strong>{entry.sharePercent.toFixed(1)}%</strong>
                        <small>{entry.pageviews.toLocaleString("en-AU")} views</small>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </section>

          <section className="admin-traffic-lists" aria-label="Website traffic breakdowns">
            <Card className="admin-analytics-card admin-traffic-list-card admin-traffic-list-card--pages">
              <CardHeader>
                <CardTitle>Most visited pages</CardTitle>
                <CardDescription>
                  By page views
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RankedList
                  items={data.topPages.map((entry) => ({
                    label: entry.path,
                    visitors: entry.visitors,
                    pageviews: entry.pageviews,
                  }))}
                />
              </CardContent>
            </Card>

            <Card className="admin-analytics-card admin-traffic-list-card admin-traffic-list-card--sources">
              <CardHeader>
                <div className="flex items-center gap-1"><CardTitle>Traffic sources</CardTitle><AdminOfferTip text="Direct visits have no recorded referrer. Visitors may appear in more than one source."/></div>
                <CardDescription>
                  Referrers and direct visits
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RankedList
                  iconType="referrer"
                  valueLabel="visitors"
                  items={data.referrers.map((entry) => ({
                    label: entry.label,
                    visitors: entry.visitors,
                    pageviews: entry.pageviews,
                  }))}
                />
              </CardContent>
            </Card>

            <Card className="admin-analytics-card admin-traffic-list-card admin-traffic-list-card--countries">
              <CardHeader>
                <CardTitle>Countries</CardTitle>
                <CardDescription>
                  Visitor locations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RankedList
                  iconType="country"
                  valueLabel="visitors"
                  items={data.countries.map((entry) => ({
                    label: countryLabel(entry.code),
                    countryCode: entry.code,
                    visitors: entry.visitors,
                    pageviews: entry.pageviews,
                  }))}
                />
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </section>
  );
}
