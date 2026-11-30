import "server-only";
import { cache } from "react";

import { getAdminClientOrNull } from "./supabase/admin";
import { getServerClientOrNull } from "./supabase/server";

export type AdminAuthResult =
  | {
      ok: true;
      user: { id: string; email?: string };
      admin: NonNullable<ReturnType<typeof getAdminClientOrNull>>;
    }
  | {
      ok: false;
      reason: "not-configured" | "unauthenticated" | "forbidden";
    };

// React cache deduplicates within one server render only; no shared session cache.
export const verifyAdmin = cache(async function verifyAdmin(): Promise<AdminAuthResult> {
  const [supabase, admin] = await Promise.all([
    getServerClientOrNull(),
    Promise.resolve(getAdminClientOrNull()),
  ]);

  if (!supabase || !admin) {
    return { ok: false, reason: "not-configured" };
  }

  const { data, error: claimsError } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (
    claimsError ||
    !claims ||
    typeof claims.sub !== "string" ||
    !claims.sub
  ) {
    return { ok: false, reason: "unauthenticated" };
  }

  const userId = claims.sub;

  const { data: membership, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !membership) {
    return { ok: false, reason: "forbidden" };
  }

  return {
    ok: true,
    user: {
      id: userId,
      email: typeof claims.email === "string" ? claims.email : undefined,
    },
    admin,
  };
});
