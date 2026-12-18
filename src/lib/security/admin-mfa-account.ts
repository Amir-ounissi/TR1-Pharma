import "server-only";
import { requirePlatformAdminIdentity } from "@/lib/auth";

export async function getAuthorizedMfaClient() {
  const { supabase } = await requirePlatformAdminIdentity();
  return supabase;
}
