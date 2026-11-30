import "server-only";
import { getAdminClientOrNull } from "../supabase/admin";
import { mondayBbqPromotion } from "./schedule";

export async function readPromotionSettings() {
  try {
    const admin = getAdminClientOrNull();
    if (!admin) return null;
    const { data, error } = await admin.from("promotion_settings")
      .select("enabled,updated_at").eq("id", mondayBbqPromotion.id).maybeSingle();
    if (error || !data || typeof data.enabled !== "boolean" || typeof data.updated_at !== "string") return null;
    return { enabled: data.enabled, updatedAt: data.updated_at };
  } catch { return null; }
}
