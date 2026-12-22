import { redirect } from "next/navigation";
import { PRO_LOGIN } from "@/lib/catalogue-pro";
import Link from "next/link";
import { connectPharmacyCatalogue } from "@/app/catalogue/actions";

export default async function CatalogueConnexion({
  searchParams,
}: { searchParams: Promise<{ erreur?: string; compte?: string }> }) {
  const { erreur, compte } = await searchParams;
  if (!erreur && compte !== "historique") redirect(PRO_LOGIN);
  return (
    <div className="mx-auto max-w-md space-y-6 py-10">
      <div className="space-y-3">
        <p className="text-xs font-extrabold uppercase tracking-[.18em] text-[#994510]">Espace pharmacie</p>
        <h1 className="text-4xl font-black tracking-tight">Connexion professionnelle</h1>
        <p className="leading-7 text-[#69717d]">Tarifs et commandes de l’officine</p>
      </div>
      <form action={connectPharmacyCatalogue} className="space-y-5 rounded-xl border border-[#0e1d31]/10 bg-white p-6 shadow-sm">
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-bold">E-mail professionnel</label>
          <input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-md border border-[#0e1d31]/20 px-4 py-3 outline-offset-2" />
        </div>
        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-bold">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} className="w-full rounded-md border border-[#0e1d31]/20 px-4 py-3 outline-offset-2" />
        </div>
        {erreur ? <p role="alert" className="rounded-md bg-[#fff1e5] p-3 text-sm text-[#803e0d]">{erreur === "acces" ? "Ce compte n’a pas d’accès actif au catalogue. Contactez TR1 PHARMA." : "Connexion impossible. Vérifiez vos identifiants."}</p> : null}
        <button type="submit" className="shop-primary-action w-full px-5 py-3">Accéder au catalogue</button>
        <div className="text-right"><Link href="/forgot-password" className="inline-flex min-h-9 items-center text-xs font-bold text-[#ad4b08] underline underline-offset-4">Mot de passe oublié ?</Link></div>
      </form>
      <div className="space-y-2 text-sm text-[#69717d]">
        <p>Déjà invité ? <Link className="font-extrabold text-[#0e1d31] underline" href="/catalogue/inscription">Activer mon espace</Link>.</p>
        <p>Première visite ? <Link className="font-semibold text-[#142941] underline" href="/catalogue/demander-acces">Demander un accès</Link></p>
      </div>
    </div>
  );
}
