import "server-only";
import { requireOwnerIdentity } from "@/lib/auth";

export async function getAuthorizedMfaClient() {
  const { db } = await requireOwnerIdentity();
  return db;
}
