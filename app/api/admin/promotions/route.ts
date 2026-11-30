import { verifyAdmin } from "@/app/lib/admin-auth";
import { mondayBbqPromotion, getWeeklyPromotion } from "@/app/lib/promotions/schedule";
import { readPromotionSettings } from "@/app/lib/promotions/settings";

const headers = { "Cache-Control": "no-store" };
const reply = (body: object, status = 200) => Response.json(body, { status, headers });

export async function GET(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.ok) return reply({ error: "Admin access required." }, auth.reason === "unauthenticated" ? 401 : 403);
  const id = new URL(request.url).searchParams.get("id") ?? mondayBbqPromotion.id;
  const promotion = getWeeklyPromotion(id);
  if (!promotion) return reply({error:"Unknown offer."},422);
  const settings = await readPromotionSettings(promotion.id);
  return settings ? reply(settings) : reply({ error: "Promotion database setup required." }, 503);
}

export async function PATCH(request: Request) {
  const auth = await verifyAdmin();
  if (!auth.ok) return reply({ error: "Admin access required." }, auth.reason === "unauthenticated" ? 401 : 403);
  if (request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Invalid request origin." }, 403);
  let input: { id?: unknown; enabled?: unknown; updatedAt?: unknown } | null;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return reply({ error: "Request too large." }, 413);
    input = JSON.parse(raw);
  } catch { return reply({ error: "Invalid request." }, 400); }
  if (!input || typeof input.enabled !== "boolean" || typeof input.updatedAt !== "string" || !Number.isFinite(Date.parse(input.updatedAt))) return reply({ error: "Invalid promotion settings." }, 422);
  const promotion = getWeeklyPromotion(input.id ?? mondayBbqPromotion.id);
  if (!promotion) return reply({error:"Unknown offer."},422);
  const current = await readPromotionSettings(promotion.id);
  if (!current) return reply({ error: "Promotion database setup required." }, 503);
  if (current.updatedAt !== input.updatedAt) return reply({ error: "Settings changed. Reload and retry." }, 409);
  const { data, error } = await auth.admin.from("promotion_settings")
    .update({ enabled: input.enabled, updated_at: new Date().toISOString(), updated_by: auth.user.id })
    .eq("id", promotion.id).eq("updated_at", current.updatedAt)
    .select("enabled,updated_at").maybeSingle();
  if (error) return reply({ error: "Could not save promotion settings." }, 503);
  if (!data) return reply({ error: "Settings changed. Reload and retry." }, 409);
  return reply({ enabled: data.enabled, updatedAt: data.updated_at });
}
