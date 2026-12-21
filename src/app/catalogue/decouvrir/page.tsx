import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { PublicProductGrid } from "@/components/catalogue/public-product-grid";

export const metadata: Metadata = {
  title: "Catalogue professionnel multimarque | TR1 PHARMA",
  description: "Les soins de Beauty of Joseon, Dr. Althea et Biodance pour votre officine.",
  robots: { index: false, follow: false },
};

export default function PharmacieStorefront() {
  return (
    <div className="shop-discover">
      <header className="shop-intro">
        <div>
          <h1>Les soins coréens en officine</h1>
          <p>Choisissez une marque ou recherchez directement une référence.</p>
        </div>
        <Link href="/catalogue#implantation" className="shop-simulate">
          <ChartNoAxesCombined size={19} aria-hidden="true" /> Simuler une implantation
        </Link>
      </header>
      <PublicProductGrid />
      <section className="shop-access" aria-labelledby="access-heading">
        <div>
          <h2 id="access-heading">Votre espace pharmacie</h2>
          <p>Consultez vos tarifs, simulez la marge de votre assortiment et préparez un réassort.</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/catalogue/inscription" className="text-sm underline underline-offset-4">Activer mon invitation</Link>
          <Link href="/catalogue/demander-acces" className="shop-secondary-action inline-flex min-h-11 items-center gap-2 px-5 text-sm">
            Demander un accès <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
