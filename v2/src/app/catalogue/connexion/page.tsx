import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import {InvitationLogin} from "@/components/auth/invitation-login";
import {getViewer} from "@/lib/auth";
import {redirect} from "next/navigation";

export default async function CatalogueLogin() {
  if ((await getViewer())?.role === "pharmacy") redirect("/catalogue");
  return <section className="mx-auto max-w-md px-5 py-16">
    <Link href="/vitrine/officines" className="text-xs font-bold text-[#ad4b08]">← Retour aux marques</Link>
    <h1 className="mt-6 text-3xl font-bold">Catalogue professionnel</h1>
    <p className="mt-2 text-sm text-[#69717d]">Connectez-vous avec votre compte officine validé pour consulter les tarifs d’achat HT et préparer une commande.</p>
    <p className="mt-4 rounded-lg bg-[#edf3e9] p-3 text-sm leading-6 text-[#254237]"><strong>Vous avez reçu un lien privé TR1 ?</strong> Ouvrez-le directement pour consulter vos tarifs sans compte jusqu’à l’activation ou l’expiration du lien.</p>
    <InvitationLogin token="" signedIn={false}/><details className="mt-6"><summary className="cursor-pointer text-sm font-semibold underline">Connexion avec mot de passe (compte existant)</summary><LoginForm /></details>
    <p className="mt-6 text-sm">Pas encore de compte ? <Link href="/catalogue/demander-acces" className="font-semibold underline">Demander l’accès</Link></p>
  </section>;
}
