import "server-only";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function requireVerifiedAdminFactor(db: SupabaseClient) {
  const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data?.currentLevel) {
    throw new Error("Impossible de vérifier le niveau de sécurité de cette session.");
  }
  // Existing owners are not locked out before enrollment. An enrolled owner
  // must complete the challenge each time their session is only at level 1.
  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    const factors = await db.auth.mfa.listFactors();
    if (factors.error || !factors.data) throw new Error("Impossible de vérifier les méthodes de connexion.");
    if (factors.data.totp.some((factor) => factor.status === "verified")) redirect("/auth/securite");
  }
}
