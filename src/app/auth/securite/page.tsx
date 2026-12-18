import Link from "next/link";
import { getAuthorizedMfaClient } from "@/lib/security/admin-mfa-account";
import { AdminMfaForm } from "./form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sécurité du compte · TR1 PHARMA", robots: { index: false, follow: false } };

export default async function AdminSecurityPage() {
  const db = await getAuthorizedMfaClient();
  const [{ data: factors, error: factorError }, { data: assurance, error: sessionError }] = await Promise.all([
    db.auth.mfa.listFactors(), db.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);
  const verified = (factors?.totp ?? []).filter((factor) => factor.status === "verified")
    .map((factor, index) => ({ id: factor.id, label: factor.friendly_name ?? `Application ${index + 1}` }));
  return (
    <main className="mx-auto max-w-xl space-y-5 px-5 py-12">
      <h1 className="text-2xl font-bold">Double authentification</h1>
      {factorError || sessionError ? <p role="alert">La vérification est indisponible. Réessaie dans un instant.</p>
        : assurance?.currentLevel === "aal2" ? <>
          <p>Cette connexion est vérifiée avec un deuxième facteur.</p>
          <Link className="underline" href={"/dashboard"}>Retour au cockpit</Link>
        </> : <>
          <p>{verified.length ? "Confirme ta connexion avec le code de ton application." : "Protège le cockpit avec un code temporaire, en plus de ton mot de passe."}</p>
          <AdminMfaForm factors={verified} />
        </>}
    </main>
  );
}
