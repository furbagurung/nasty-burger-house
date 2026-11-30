import { readBanner } from "../../lib/promotions/banner-settings";
import { campaignDay, todayCampaignDay } from "../../lib/promotions/banner-content";
import { readPublicMondayBbqPromotion, readPublicWednesdayPromotion } from "../../lib/promotions/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const day = todayCampaignDay();
  const [promotion, wednesday, banner] = await Promise.all([readPublicMondayBbqPromotion(), day === "Wednesday" ? readPublicWednesdayPromotion() : Promise.resolve(null), campaignDay(day) ? readBanner(day) : Promise.resolve(null)]);
  const display = banner?.day === "Monday" ? (promotion && banner.enabled ? banner : null) : banner?.day === "Wednesday" ? (wednesday && banner.enabled ? banner : null) : banner?.enabled && banner.image ? banner : null;
  return Response.json(
    { promotions: [promotion,wednesday].filter(Boolean), banner: display, bannerConfigured: banner !== null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
