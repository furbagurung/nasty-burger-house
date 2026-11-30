import { readBanner } from "../../lib/promotions/banner-settings";
import { campaignDay, todayCampaignDay } from "../../lib/promotions/banner-content";
import { readPublicMondayBbqPromotion, readPublicWednesdayPromotion } from "../../lib/promotions/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const day = todayCampaignDay();
  const [promotion, wednesday, mondayArtwork, wednesdayArtwork, otherBanner] = await Promise.all([readPublicMondayBbqPromotion(), day === "Wednesday" ? readPublicWednesdayPromotion() : Promise.resolve(null), readBanner("Monday"), readBanner("Wednesday"), campaignDay(day) && day !== "Monday" && day !== "Wednesday" ? readBanner(day) : Promise.resolve(null)]);
  const banner = day === "Monday" ? mondayArtwork : day === "Wednesday" ? wednesdayArtwork : otherBanner;
  const display = banner?.day === "Monday" ? (promotion && banner.enabled ? banner : null) : banner?.day === "Wednesday" ? (wednesday && banner.enabled ? banner : null) : banner?.enabled && banner.image ? banner : null;
  return Response.json(
    { promotions: [promotion,wednesday].filter(Boolean), banner: display, bannerConfigured: banner !== null, productImages: {"monday-bbq-beast":mondayArtwork?.image || null,"wednesday-peri-beast":wednesdayArtwork?.image || null} },
    { headers: { "Cache-Control": "no-store" } },
  );
}
