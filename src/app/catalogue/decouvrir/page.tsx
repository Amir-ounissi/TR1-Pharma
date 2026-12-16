import type { Metadata } from "next";
import Link from "next/link";
import { PublicProductGrid } from "@/components/catalogue/public-product-grid";

const title = "Catalogue professionnel TR1 PHARMA";
const description = "Des produits choisis pour votre officine, avec l’accompagnement inclus : formation, mise en avant, suivi des ventes. Sans frais pour la pharmacie.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://www.tr1pharma.com"),
  title: "Catalogue professionnel | TR1 PHARMA",
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, siteName: "TR1 PHARMA", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

const included = [
  { title: "Une sélection pour votre clientèle", text: "On choisit avec vous les références qui répondent aux demandes de votre comptoir, sans vous imposer une gamme entière." },
  { title: "La formation de votre équipe", text: "On forme l’équipe sur place : à qui conseiller chaque produit et comment l’expliquer au comptoir." },
  { title: "La mise en avant en officine", text: "On prépare avec vous la mise en rayon et, selon la gamme, une animation." },
  { title: "Le suivi des ventes et du réassort", text: "On fait le point sur ce qui se vend avant chaque réassort, pour ne recommander que ce qui tourne." },
];

export default function PharmacieStorefront() {
  return (
    <div className="catalogue-storefront">
      <section className="storefront-hero" aria-labelledby="storefront-title">
        <h1 id="storefront-title">Des produits choisis pour votre officine, et l’accompagnement avec.</h1>
        <div>
          <p className="storefront-intro">
            Chaque gamme du catalogue est suivie sur le terrain par TR1 PHARMA en PACA, dans le Gard et l’Hérault : formation de votre équipe, mise en avant et suivi des ventes.
          </p>
          <p className="storefront-free">Sans frais pour votre pharmacie. Les prix sont réservés aux officines autorisées.</p>
          <div className="storefront-actions">
            <Link href="/catalogue/demander-acces" className="shop-primary-action storefront-cta">Demander l’accès au catalogue</Link>
            <Link href="#produits" className="storefront-link">Voir les références</Link>
          </div>
        </div>
      </section>

      <section className="storefront-included" aria-labelledby="included-title">
        <h2 id="included-title">Inclus avec chaque gamme</h2>
        <dl>
          {included.map((item) => (
            <div key={item.title}>
              <dt>{item.title}</dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <PublicProductGrid />
    </div>
  );
}
