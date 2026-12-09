"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getAuthorizedMfaClient } from "@/lib/security/admin-mfa-account";

const friendlyName = "TR1 PHARMA";

type EnrolmentState = { error?: string; factorId?: string; qrCode?: string; secret?: string };
type ChallengeState = { error?: string };

export async function beginAdminMfa(): Promise<EnrolmentState> {
  const db = await getAuthorizedMfaClient();
  const { data, error } = await db.auth.mfa.listFactors();
  if (error || !data) return { error: "Impossible de charger tes méthodes de connexion." };
  if (data.totp.some((factor) => factor.status === "verified")) redirect("/auth/securite");

  // If the user restarts setup, clear only this application's unfinished enrollment.
  for (const factor of data.all) {
    if (factor.factor_type === "totp" && factor.friendly_name === friendlyName && factor.status === "unverified") {
      const cleanup = await db.auth.mfa.unenroll({ factorId: factor.id });
      if (cleanup.error) return { error: "Impossible de reprendre cette configuration. Réessaie depuis ton espace." };
    }
  }

  const result = await db.auth.mfa.enroll({ factorType: "totp", friendlyName });
  if (result.error || !result.data) return { error: "Impossible de configurer l’application d’authentification." };
  const { id, totp } = result.data;
  if (!totp.qr_code.startsWith("data:image/svg+xml")) {
    return { error: "Le QR de configuration n’a pas pu être affiché." };
  }
  return { factorId: id, qrCode: totp.qr_code, secret: totp.secret };
}

export async function verifyAdminMfa(_state: ChallengeState, form: FormData): Promise<ChallengeState> {
  const input = z.object({ factorId: z.uuid(), code: z.string().regex(/^\d{6}$/) })
    .safeParse({ factorId: form.get("factorId"), code: form.get("code") });
  if (!input.success) return { error: "Saisis le code à six chiffres de ton application." };

  const db = await getAuthorizedMfaClient();
  const { data, error } = await db.auth.mfa.listFactors();
  if (error || !data?.all.some((factor) => factor.id === input.data.factorId && factor.factor_type === "totp")) {
    return { error: "Cette méthode d’authentification n’est plus disponible." };
  }

  const verification = await db.auth.mfa.challengeAndVerify(input.data);
  if (verification.error) return { error: "Code incorrect ou expiré. Utilise le nouveau code affiché." };
  redirect("/dashboard");
}
