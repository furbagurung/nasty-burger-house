export const campaignDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type CampaignDay = typeof campaignDays[number];
export type BannerContent = { day: CampaignDay; headline: string; accent: string; priceCents: number; image: string; enabled: boolean; updatedAt: string };
export const mondayBanner: BannerContent = { day: "Monday", headline: "BBQ Beast", accent: "Combo", priceCents: 1899, image: "/images/monday-bbq-beast-promo.webp", enabled: true, updatedAt: "" };
export function campaignDay(value: unknown): value is CampaignDay { return typeof value === "string" && (campaignDays as readonly string[]).includes(value); }
export function validBannerText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max && !/[\x00-\x1f\x7f]/.test(value);
}
export function campaignPrice(cents: number) { return "A$" + (cents / 100).toFixed(2); }
export function todayCampaignDay(now = new Date()) { return new Intl.DateTimeFormat("en-AU", { weekday: "long", timeZone: "Australia/Sydney" }).format(now); }
