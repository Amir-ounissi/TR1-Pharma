"use server";

import { requireActiveBrand } from "@/lib/auth";
import { lookup } from "@/lib/veille-officine";

export async function fichePublique(siret: string) {
  await requireActiveBrand();
  return lookup(siret);
}
