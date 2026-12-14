import type { Metadata } from "next";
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
    key: "distribution", title: "Ouvrir les bons comptes",
    description: "On présente votre gamme aux officines où elle répond à un besoin du rayon.",
  },
  {
    key: "formation", title: "Former au comptoir",
    description: "On donne à l’équipe des repères pour savoir quels produits conseiller et dans quelles situations.",
  },
  {
    key: "animation", title: "Organiser les mises en avant",
    description: "On prépare les temps forts avec l’officine selon la gamme et la place disponible en rayon.",
  },
  {
    key: "terrain", title: "Suivre les ventes et les réassorts",
    description: "On regarde ce qui se vend et ce que l’équipe remonte avant d’ajuster le prochain réassort.",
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
            <p className={styles.eyebrow}>Pour les pharmacies et parapharmacies</p>
            <h1 id="hero-title">Du premier référencement aux ventes au comptoir, <span>un partenaire qui reste.</span></h1>
            <p className={styles.heroIntro}>On choisit avec vous les gammes adaptées à votre clientèle. Une fois en rayon, on forme votre équipe, on organise les mises en avant et on suit les ventes avec vous pour ajuster les réassorts.</p>
            <div className={styles.heroActions}>
              <MarketingTrackedLink event="primary_cta_click" href="#contact-pharmacie" properties={{ placement: "hero_pharmacy" }} className={styles.primaryCta}>Échanger pour mon officine</MarketingTrackedLink>
              <a className={styles.secondaryCta} href="#pharmacies">Voir comment on vous accompagne</a>
            </div>
            <p className={styles.heroTerritory}>En PACA, dans le Gard et l’Hérault.</p>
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
            <figcaption>Illustration : une formation au comptoir après l’implantation.</figcaption>
          </figure>
        </div>
      </section>

      <section id="pharmacies" className={styles.pharmacies} aria-labelledby="pharmacy-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <h2 id="pharmacy-title">Du choix de la gamme au réassort</h2>
            <p>Choisissez une étape pour voir ce qu’on fait avec votre équipe.</p>
          </div>
          <PharmacyJourney />
        </div>
      </section>

      <section className={styles.followUp} aria-labelledby="follow-up-title">
        <div className={`${styles.container} ${styles.followUpGrid}`}>
          <div>
            <h2 id="follow-up-title">Le réassort part des ventes</h2>
            <p className={styles.bodyCopy}>Au prochain passage, on regarde avec vous ce qui tourne et ce qui reste en rayon.</p>
          </div>
          <div className={styles.scenario}>
            <dl>
              <div><dt>En rayon</dt><dd>Une référence reste en rayon alors que le reste de la gamme se vend.</dd></div>
              <div><dt>Au comptoir</dt><dd>On demande à l’équipe ce qui bloque et on revoit avec elle comment conseiller le produit.</dd></div>
              <div><dt>Au réassort</dt><dd>On recommande ce qui se vend et on attend d’avoir du recul sur cette référence.</dd></div>
            </dl>
            <small>Exemple illustratif.</small>
          </div>
        </div>
      </section>

      <section id="contact" className={styles.pharmacyFormSection} aria-labelledby="pharmacy-contact-title">
        <div id="contact-pharmacie" className={`${styles.container} ${styles.pharmacyFormGrid}`}>
          <div>
            <h2 id="pharmacy-contact-title">Parlons de vos rayons.</h2>
            <p>Vous cherchez une nouvelle gamme ou voulez relancer un rayon ? Dites-nous ce que vous souhaitez travailler dans votre officine.</p>
          </div>
          <div className={styles.contactCard}><LeadForm audience="pharmacy" /></div>
        </div>
      </section>

      <section id="marques" className={styles.missions} aria-labelledby="missions-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <div>
              <p className={styles.eyebrow}>Pour les marques et laboratoires</p>
              <h2 id="missions-title">Développez votre marque en officine</h2>
            </div>
            <div>
              <p className={styles.bodyCopy}>On présente votre gamme aux officines et on accompagne les équipes après l’implantation.</p>
              <MarketingTrackedLink className={styles.textCta} event="primary_cta_click" href="/marques" properties={{ placement: "brand_section" }}>Découvrir l’accompagnement des marques</MarketingTrackedLink>
            </div>
          </div>
          <ul id="methode" className={styles.serviceList}>
            {services.map((service) => (
              <li id={service.key === "terrain" ? "terrain" : undefined} key={service.key}>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <FieldReferences items={[]} />

      <section id="reseau" className={styles.network} aria-labelledby="network-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <h2 id="network-title">Qui intervient dans votre officine après le référencement ?</h2>
            <p>Amir coordonne les interventions selon les besoins de l’officine.</p>
          </div>
          <dl className={styles.networkRoles}>
            <div><dt>Les agents commerciaux</dt><dd>Ils gardent le contact avec l’officine et font le point sur le rayon et les réassorts.</dd></div>
            <div><dt>Les formateurs</dt><dd>Ils aident l’équipe à connaître les produits et à les conseiller au comptoir.</dd></div>
            <div><dt>Les animateurs</dt><dd>Ils présentent la gamme pendant les temps forts organisés avec l’officine.</dd></div>
          </dl>
        </div>
      </section>

      <section id="amir" className={styles.founder} aria-labelledby="founder-title">
        <div className={`${styles.container} ${styles.founderGrid}`}>
          <h2 id="founder-title">Votre interlocuteur en officine</h2>
          <div>
            <p className={styles.founderRole}>Amir Ounissi, fondateur de TR1 PHARMA</p>
            <p className={styles.bodyCopy}>Je suis votre interlocuteur pour choisir les gammes, organiser les actions en officine et faire le point après leur mise en rayon.</p>
            <a href="https://fr.linkedin.com/in/amirounissi" target="_blank" rel="noopener noreferrer" className={styles.textCta}>Découvrir mon parcours sur LinkedIn</a>
          </div>
        </div>
      </section>

      <section id="contact-marque" className={styles.contact} aria-labelledby="contact-title">
        <div className={styles.container}>
          <div className={styles.contactIntro}><h2 id="contact-title">Parlons de votre développement en pharmacie</h2></div>
          <div className={styles.contactGrid}>
            <div className={styles.contactCard}>
              <p className={styles.cardDescription}>Présentez-nous votre gamme, votre territoire et vos objectifs.</p>
              <LeadForm audience="brand" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
