import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { LeadForm } from "@/components/marketing/lead-form";
import { FieldReferences } from "@/components/marketing/field-references";
import { PharmacyJourney } from "./pharmacy-journey";
import { MarketingPageEvent, MarketingTrackedLink } from "@/components/marketing/marketing-events";
import { RecoveryHashRedirect } from "@/components/auth/recovery-hash-redirect";
import styles from "./landing-editorial.module.css";

const pageTitle = "TR1 PHARMA — Développement commercial en pharmacie";
const pageDescription = "Terrain Pharma accompagne les officines et les marques, du choix des gammes au suivi des ventes : implantation, formation au comptoir, animation et réassort.";
const publicUrl = "https://www.tr1pharma.com/";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: publicUrl },
  openGraph: {
    title: pageTitle, description: pageDescription, siteName: "TR1 PHARMA",
    url: publicUrl, locale: "fr_FR", type: "website",
  },
  twitter: { card: "summary", title: pageTitle, description: pageDescription },
};

const businessStructuredData = {
  "@context": "https://schema.org", "@type": "ProfessionalService",
  name: "TR1 PHARMA", url: publicUrl, description: pageDescription, inLanguage: "fr-FR",
  areaServed: [
    { "@type": "AdministrativeArea", name: "Provence-Alpes-Côte d’Azur" },
    { "@type": "AdministrativeArea", name: "Gard" },
    { "@type": "AdministrativeArea", name: "Hérault" },
  ],
  founder: { "@type": "Person", name: "Amir Ounissi" },
};

const services = [
  {
    number: "01", label: "SELL-IN", title: "Développer la distribution",
    description: "Cibler, prospecter et ouvrir les comptes qui correspondent à votre marque.",
  },
  {
    number: "02", label: "FORMATION", title: "Donner les clés du conseil",
    description: "Former les équipes pour qu’elles connaissent vos produits et sachent les recommander.",
  },
  {
    number: "03", label: "ANIMATION", title: "Faire vivre la marque en officine",
    description: "Créer des temps forts, des mises en avant et des rencontres avec les consommateurs.",
  },
  {
    number: "04", label: "PILOTAGE TERRAIN", title: "Faire progresser les ventes",
    description: "Suivre commandes, réassorts et retours terrain pour définir les prochaines actions.",
  },
];

export default function LandingPage() {
  return (
    <main id="contenu" className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessStructuredData).replace(/</g, "\\u003c") }} />
      <RecoveryHashRedirect />
      <MarketingPageEvent event="landing_view" />
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>POUR LES PHARMACIES ET PARAPHARMACIES</p>
            <h1 id="hero-title">Du premier référencement aux ventes au comptoir, <span>un partenaire qui reste.</span></h1>
            <p className={styles.heroIntro}>On choisit avec vous les gammes adaptées à votre clientèle. Une fois en rayon, on forme votre équipe, on organise les mises en avant et on suit les ventes avec vous pour ajuster les réassorts.</p>
            <div className={styles.heroActions}>
              <MarketingTrackedLink event="primary_cta_click" href="#contact-pharmacie" properties={{ placement: "hero_pharmacy" }} className={styles.primaryCta}>Échanger pour mon officine</MarketingTrackedLink>
              <a className={styles.secondaryCta} href="#pharmacies">Voir comment on vous accompagne</a>
            </div>
            <p className={styles.heroTerritory}>ACCOMPAGNEMENT TERRAIN · SUD-EST</p>
          </div>
          <figure className={styles.heroVisual}>
            <Image
              src="/marketing/tr1-parcours-formation.jpg"
              width={1360}
              height={766}
              alt="Illustration : une équipe officinale apprend à conseiller une gamme."
              sizes="(max-width: 820px) 90vw, (max-width: 1300px) 44vw, 550px"
              fetchPriority="high"
              loading="eager"
            />
            <figcaption><span>APRÈS L’IMPLANTATION</span>Une équipe qui sait quoi conseiller, à qui et pourquoi.</figcaption>
          </figure>
        </div>
      </section>

      <section id="pharmacies" className={styles.pharmacies} aria-labelledby="pharmacy-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <div><p className={styles.eyebrow}>DU SELL-IN AU SELL-OUT</p><h2 id="pharmacy-title">La première commande, <span>c’est le début.</span></h2></div>
            <p>Voilà ce qu’on fait concrètement avec votre équipe, du choix de la gamme au prochain réassort.</p>
          </div>
          <PharmacyJourney />
        </div>
      </section>

      <section className={styles.followUp} aria-labelledby="follow-up-title">
        <div className={`${styles.container} ${styles.followUpGrid}`}>
          <div>
            <p className={styles.eyebrow}>EXEMPLE DE SUIVI</p>
            <h2 id="follow-up-title">On regarde ce qui sort. <span>Puis on ajuste.</span></h2>
            <p className={styles.bodyCopy}>La valeur du suivi, c’est la décision qu’on prend ensemble au prochain passage.</p>
          </div>
          <div className={styles.scenario}>
            <dl>
              <div><dt>En rayon</dt><dd>Deux références tournent bien. Une troisième reste peu conseillée.</dd></div>
              <div><dt>Au comptoir</dt><dd>On demande à l’équipe ce qui freine le conseil et on revoit le repère à donner aux clients.</dd></div>
              <div><dt>Au réassort</dt><dd>On privilégie les références qui se vendent et on attend avant de recommander le reste.</dd></div>
            </dl>
            <small>Exemple illustratif.</small>
          </div>
        </div>
      </section>

      <section id="contact" className={styles.pharmacyFormSection} aria-labelledby="pharmacy-contact-title">
        <div id="contact-pharmacie" className={`${styles.container} ${styles.pharmacyFormGrid}`}>
          <div>
            <p className={styles.eyebrow}>LE PREMIER ÉCHANGE</p>
            <h2 id="pharmacy-contact-title">Parlons de vos rayons.</h2>
            <p>Vous cherchez une nouvelle gamme ou voulez mieux faire vivre un rayon ? Dites-nous ce que vous voulez développer. On part de là.</p>
          </div>
          <div className={styles.contactCard}><LeadForm audience="pharmacy" /></div>
        </div>
      </section>

      <section id="marques" className={styles.missions} aria-labelledby="missions-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <div><p className={styles.eyebrow}>POUR LES MARQUES ET LABORATOIRES</p><h2 id="missions-title">Développez votre marque <span>en officine.</span></h2></div>
            <div><p className={styles.bodyCopy}>On ouvre les bons comptes pour votre gamme et on accompagne les équipes en officine après l’implantation.</p><MarketingTrackedLink className={styles.textCta} event="primary_cta_click" href="#contact-marque" properties={{ placement: "brand_section" }}>Échanger pour ma marque <ArrowUpRight size={17} aria-hidden="true" /></MarketingTrackedLink></div>
          </div>
          <div id="methode" className={styles.serviceGrid}>
            {services.map((service) => (
              <article id={service.number === "04" ? "terrain" : undefined} className={styles.service} key={service.number}>
                <p className={styles.serviceStep}><span>{service.number}</span> {service.label}</p>
                <h3>{service.title}</h3>
                <p className={styles.serviceDescription}>{service.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FieldReferences items={[]} />

      <section id="reseau" className={styles.network} aria-labelledby="network-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <div><p className={styles.eyebrow}>LE RÉSEAU TR1 PHARMA</p><h2 id="network-title">Les bonnes expertises, <span>au bon moment.</span></h2></div>
            <p>Agents commerciaux, formateurs et animateurs interviennent en coordination autour d’un même objectif : faire progresser votre marque en officine.</p>
          </div>
          <div className={styles.networkRoles}>
            <article><p className={styles.networkLabel}>DÉVELOPPER</p><h3>Agents commerciaux</h3><p>Prospection, implantation et relation avec les officines.</p></article>
            <article><p className={styles.networkLabel}>TRANSMETTRE</p><h3>Formateurs</h3><p>Connaissance produit et maîtrise des arguments de conseil.</p></article>
            <article><p className={styles.networkLabel}>ACTIVER</p><h3>Animateurs</h3><p>Mise en avant des gammes et temps forts en point de vente.</p></article>
          </div>
        </div>
      </section>

      <section id="amir" className={styles.founder} aria-labelledby="founder-title">
        <div className={`${styles.container} ${styles.founderGrid}`}>
          <div><p className={styles.eyebrow}>UNE RELATION DIRECTE</p><h2 id="founder-title">Un accompagnement <span>ancré dans le terrain.</span></h2></div>
          <div>
            <p className={styles.founderRole}>Amir Ounissi · Fondateur de TR1 PHARMA</p>
            <p className={styles.bodyCopy}>Mon expérience du développement en pharmacie guide une approche concrète : comprendre les réalités de l’officine, agir sur le terrain et suivre les résultats.</p>
            <a href="https://fr.linkedin.com/in/amirounissi" target="_blank" rel="noopener noreferrer" className={styles.textCta}>Découvrir mon parcours <ArrowUpRight size={18} aria-hidden="true"/></a>
          </div>
        </div>
      </section>

      <section id="contact-marque" className={styles.contact} aria-labelledby="contact-title">
        <div className={styles.container}>
          <div className={styles.contactIntro}><p className={styles.eyebrow}>MARQUES ET LABORATOIRES</p><h2 id="contact-title">Parlons de votre <span>développement en pharmacie.</span></h2></div>
          <div className={styles.contactGrid}>
            <div className={styles.contactCard}>
              <h3>Présentez-nous votre projet.</h3>
              <p className={styles.cardDescription}>Votre gamme, votre territoire et vos objectifs : faisons le point.</p>
              <LeadForm audience="brand" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
