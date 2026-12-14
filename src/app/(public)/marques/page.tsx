import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { LeadForm } from "@/components/marketing/lead-form";
import styles from "../landing-editorial.module.css";
import brandStyles from "./marques.module.css";

const title = "Lancer sa gamme en pharmacie | TR1 PHARMA";
const description = "TR1 PHARMA accompagne les marques du choix des premières officines au réassort : assortiment, implantation, formation au comptoir et suivi des ventes.";
const url = "https://www.tr1pharma.com/marques";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, siteName: "TR1 PHARMA", locale: "fr_FR", type: "website" },
  twitter: { card: "summary", title, description },
};

const steps = [
  {
    title: "Choisir où et avec quoi démarrer",
    detail: "On regarde à qui s’adresse votre gamme, la place qu’elle peut prendre dans le rayon et si les conditions commerciales laissent de la marge à chacun. Puis on choisit les officines et les références à tester.",
    question: "Quelles références ont une vraie raison d’être dans ce rayon ?",
  },
  {
    title: "Installer la gamme et former l’équipe",
    detail: "On prépare la mise en rayon avec l’officine. Ensuite, on donne à l’équipe des repères simples : à qui conseiller chaque référence, ce qui la distingue et comment l’expliquer au comptoir.",
    question: "L’équipe sait-elle quand proposer le produit ?",
  },
  {
    title: "Faire le point avant le premier réassort",
    detail: "On revient vers l’équipe. On regarde ce qui s’est vendu, ce qui reste et ce qui freine le conseil. Ça permet d’ajuster le prochain réassort plutôt que de reprendre l’assortiment à l’identique.",
    question: "Quelles références l’officine veut-elle reprendre, et en quelle quantité ?",
  },
];

export default function BrandsPage() {
  return (
    <main id="contenu" className={`${styles.page} ${brandStyles.page}`}>
      <section className={styles.hero} aria-labelledby="brands-title">
        <div className={`${styles.container} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Pour les marques et laboratoires</p>
            <h1 id="brands-title">Comment lancer ma gamme <span>en pharmacie&nbsp;?</span></h1>
            <p className={styles.heroIntro}>Le premier référencement, c’est le début. On choisit avec vous les officines où tester votre gamme, puis on accompagne les équipes pour qu’elles sachent la conseiller. Au prochain passage, on regarde ce qui se vend et ce qu’il faut ajuster.</p>
            <div className={styles.heroActions}>
              <a className={styles.primaryCta} href="#contact-marque">
                Parler de mon implantation <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
            <p className={styles.heroTerritory}>En PACA, dans le Gard et l’Hérault.</p>
          </div>
          <figure className={styles.heroVisual}>
            <Image
              src="/marketing/tr1-parcours-implantation.jpg"
              width={1360}
              height={766}
              alt="Illustration d’une présentation de gamme à une pharmacienne."
              sizes="(max-width: 820px) 90vw, (max-width: 1300px) 44vw, 550px"
              fetchPriority="high"
              loading="eager"
            />
            <figcaption>Illustration : choisir les premières références avec l’officine.</figcaption>
          </figure>
        </div>
      </section>

      <section className={brandStyles.method} aria-labelledby="brand-method-title">
        <div className={styles.container}>
          <div className={styles.sectionIntro}>
            <div>
              <p className={styles.eyebrow}>La méthode TR1 PHARMA</p>
              <h2 id="brand-method-title">Du choix des officines au premier réassort.</h2>
            </div>
            <p>Les étapes restent les mêmes que vous lanciez votre première gamme ou que vous cherchiez à ouvrir un nouveau secteur.</p>
          </div>
          <ol className={brandStyles.steps}>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className={brandStyles.stepIndex} aria-hidden="true">0{index + 1}</span>
                <h3>{step.title}</h3>
                <div>
                  <p>{step.detail}</p>
                  <p className={brandStyles.question}>{step.question}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.followUp} aria-labelledby="brand-example-title">
        <div className={`${styles.container} ${styles.followUpGrid}`}>
          <div>
            <p className={styles.eyebrow}>Un exemple de test</p>
            <h2 id="brand-example-title">Grande ou petite pharmacie&nbsp;?</h2>
            <p className={styles.bodyCopy}>Une grande officine peut vous donner plus de visibilité. Une plus petite peut mieux conseiller votre gamme si l’équipe se l’approprie. Pour comparer, je testerais les mêmes références dans les deux, sur la même durée.</p>
          </div>
          <div className={styles.scenario}>
            <dl>
              <div><dt>Ventes</dt><dd>Quelles références les clients achètent-ils vraiment&nbsp;?</dd></div>
              <div><dt>Marge</dt><dd>Que vous reste-t-il après les remises et les coûts de lancement&nbsp;?</dd></div>
              <div><dt>Réassort</dt><dd>Quelle officine repasse commande, et sur quels produits&nbsp;?</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section id="contact-marque" tabIndex={-1} className={styles.pharmacyFormSection} aria-labelledby="brand-contact-title">
        <div className={`${styles.container} ${styles.pharmacyFormGrid}`}>
          <div>
            <h2 id="brand-contact-title">Parlons de votre implantation.</h2>
            <p>Présentez votre gamme et la zone que vous souhaitez développer. Si vous êtes déjà en pharmacie, dites-moi ce qui se vend et ce que vous voulez améliorer.</p>
            <p className={brandStyles.signature}>Amir Ounissi, fondateur de TR1 PHARMA</p>
          </div>
          <div className={styles.contactCard}><LeadForm audience="brand" /></div>
        </div>
      </section>
    </main>
  );
}
