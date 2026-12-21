import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Tr1BrandLogo } from "@/components/brand/tr1-brand-logo";
import "./catalogue-theme.css";

const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-officine",
});

export const metadata: Metadata = {
  title: "Catalogue professionnel | TR1 PHARMA",
  description: "Catalogue B2B multimarque pour pharmacies. Produits, tarifs professionnels et demandes de réassort.",
  robots: { index: false, follow: false, nocache: true },
};

export default function PrivateCatalogueLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={inter.variable + " tr1-catalogue"}>
      <header className="shop-masthead">
        <div className="shop-width shop-bar">
          <Link href="/catalogue/decouvrir" className="shop-brand" aria-label="TR1 PHARMA — Accueil catalogue">
            <Tr1BrandLogo className="h-10 w-[68px] shrink-0" />
            <span>Catalogue pro</span>
          </Link>
          <nav aria-label="Navigation du catalogue">
            <Link href="/catalogue/decouvrir">Découvrir</Link>
            <Link href="/catalogue">Mes produits</Link>
            <Link href="/catalogue/comparer"><span className="hidden lg:inline">Comparer mes achats</span><span className="lg:hidden">Comparer</span></Link>
            <Link href="/catalogue/mes-demandes"><span className="hidden sm:inline">Mes demandes</span><span className="sm:hidden">Demandes</span></Link>
          </nav>
          <Link className="shop-signin" href="/catalogue/connexion"><LockKeyhole size={15} aria-hidden="true" />Connexion pro</Link>
        </div>
      </header>
      <main id="contenu" className="shop-width">{children}</main>
      <footer className="shop-width shop-foot">
        <p>TR1 PHARMA · Catalogue professionnel</p>
        <p>Pharmacies et parapharmacies · Tarifs professionnels hors taxes</p>
      </footer>
    </div>
  );
}
