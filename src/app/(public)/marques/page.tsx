import type { Metadata } from "next";
import { LeadForm } from "@/components/marketing/lead-form";
import styles from "../landing-editorial.module.css";
import brandStyles from "./marques.module.css";

const title = "Lancer sa gamme en pharmacie, du sell-in au sell-out | TR1 PHARMA";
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
    question: "Quelles références répondent à un besoin de ce rayon ?",
  },
  {
    title: "Installer la gamme et former l’équipe",
    detail: "On prépare la mise en rayon avec l’officine. Ensuite, on donne à l’équipe des repères clairs : à qui conseiller chaque référence, ce qui la distingue et comment l’expliquer au comptoir.",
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
        <div className={`${styles.container} ${brandStyles.heroGrid}`}>
          <h1 id="brands-title">Comment lancer ma gamme <span className={styles.heroLine}>en pharmacie&nbsp;?</span></h1>
          <div>
            <p className={brandStyles.heroIntro}>Pour les marques et laboratoires. Le premier référencement, c’est le début. On choisit avec vous les officines où tester votre gamme, puis on accompagne les équipes pour qu’elles sachent la conseiller. Au prochain passage, on regarde ce qui se vend et ce qu’il faut ajuster.</p>
            <div className={styles.heroActions}>
              <a className={styles.primaryCta} href="#contact-marque">Parler de mon implantation</a>
            </div>
            <p className={brandStyles.territory}>En PACA, dans le Gard et l’Hérault.</p>
          </div>
        </div>
      </section>

      <section className={brandStyles.method} aria-labelledby="brand-method-title">
        <div className={`${styles.container} ${styles.splitGrid}`}>
          <div className={styles.sectionHead}>
            <h2 id="brand-method-title">Du choix des officines au premier réassort.</h2>
            <p>La méthode TR1 PHARMA. Les étapes restent les mêmes que vous lanciez votre première gamme ou que vous cherchiez à ouvrir un nouveau secteur.</p>
          </div>
          <ol className={`${styles.rows} ${brandStyles.steps}`}>
            {steps.map((step) => (
              <li key={step.title}>
                <h3 className={styles.rowTitle}>{step.title}</h3>
                <div>
                  <p>{step.detail}</p>
                  <p className={brandStyles.question}><span>La question à trancher</span>{step.question}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="contact-marque" tabIndex={-1} className={styles.contact} aria-labelledby="brand-contact-title">
        <div className={`${styles.container} ${styles.contactPanel}`}>
          <div className={styles.contactCopy}>
            <h2 id="brand-contact-title">Parlons de votre implantation.</h2>
            <p>Présentez votre gamme et la zone que vous souhaitez développer. Si vous êtes déjà en pharmacie, dites-moi ce qui se vend et ce que vous voulez améliorer.</p>
            <p className={brandStyles.signature}>Amir Ounissi, fondateur de TR1 PHARMA</p>
          </div>
          <div className={styles.formShell}><LeadForm audience="brand" /></div>
        </div>
      </section>
    </main>
  );
}
