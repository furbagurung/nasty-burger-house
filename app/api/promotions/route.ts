import { readBanner } from "../../lib/promotions/banner-settings";
import { campaignDay, todayCampaignDay } from "../../lib/promotions/banner-content";
import { readPublicMondayBbqPromotion } from "../../lib/promotions/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const day = todayCampaignDay();
  const [promotion, banner] = await Promise.all([readPublicMondayBbqPromotion(), campaignDay(day) ? readBanner(day) : Promise.resolve(null)]);
  const display = banner?.day === "Monday" ? (promotion && banner.enabled ? banner : null) : banner?.enabled && banner.image ? banner : null;
  return Response.json(
    { promotions: promotion ? [promotion] : [], banner: display, bannerConfigured: banner !== null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
