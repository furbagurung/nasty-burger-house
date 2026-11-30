import "server-only";
import { getAdminClientOrNull } from "../supabase/admin";
import { campaignDay, validBannerText, type BannerContent, type CampaignDay } from "./banner-content";
export function parseBanner(row: Record<string, unknown>): BannerContent | null {
  if (!campaignDay(row.day) || !validBannerText(row.headline, 32) || !validBannerText(row.accent, 20) || typeof row.price_cents !== "number" || !Number.isInteger(row.price_cents) || row.price_cents < 0 || row.price_cents > 100000 || typeof row.enabled !== "boolean" || typeof row.updated_at !== "string") return null;
  const image = row.image_key === null ? (row.day === "Monday" ? "/images/monday-bbq-beast-promo.webp" : "") : typeof row.image_key === "string" && /^[a-f0-9-]{36}\.webp$/.test(row.image_key) ? "/api/promotions/image/" + row.image_key : "";
  return { day: row.day, headline: row.headline, accent: row.accent, priceCents: row.price_cents, image, enabled: row.enabled, updatedAt: row.updated_at };
}
export async function readBanner(day: CampaignDay) {
  try {
    const admin = getAdminClientOrNull();
    if (!admin) return null;
    const { data, error } = await admin.from("promotion_banners").select("day,headline,accent,price_cents,image_key,enabled,updated_at").eq("day",day).maybeSingle();
    return error || !data ? null : parseBanner(data);
  } catch { return null; }
}
