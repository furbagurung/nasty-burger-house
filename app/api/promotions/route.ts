import { readPublicMondayBbqPromotion } from "../../lib/promotions/service";

export const dynamic = "force-dynamic";

export async function GET() {
  const promotion = await readPublicMondayBbqPromotion();
  return Response.json(
    { promotions: promotion ? [promotion] : [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
