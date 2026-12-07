import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, CalendarCheck, ChartNoAxesCombined, ClipboardList, Layers3 } from "lucide-react";
import { LeadForm } from "@/components/marketing/lead-form";
import styles from "../vitrine/catalogue-design.module.css";

export const metadata: Metadata = {
  title: "TR1 Partner | Développer vos marques en officine",
  description: "Le programme officinal TR1 PHARMA : sélection des gammes, formation des équipes, suivi de la rotation et développement multimarque.",
};

const steps = [
  { title: "Implantation", when: "Au premier rendez-vous", text: "On choisit les références adaptées à votre clientèle, leur emplacement et les actions prévues pour les lancer.", icon: ClipboardList },
  { title: "Premières rotations", when: "Point à J+30", text: "On regarde ce qui sort, ce que l’équipe conseille et ce qui reste en rayon. On ajuste avant de réassortir.", icon: ChartNoAxesCombined },
  { title: "Développement", when: "Chaque trimestre", text: "Une formation d’équipe et une revue des gammes. Puis une décision concrète : réassort, mise en avant, animation ou ajustement.", icon: CalendarCheck },
];

const faq = [
  { q: "Dois-je implanter plusieurs marques dès le départ ?", a: "Non. Vous pouvez commencer avec une seule marque. L’accompagnement multimarque se construit quand au moins deux marques sont implantées et réassorties. Une commande d’ouverture seule ne suffit pas." },
  { q: "Que peut apporter le programme à mon officine ?", a: "Un calendrier commun, des formations mutualisées et, selon les marques participantes et le plan convenu, des supports, des mises en avant ou des animations. Un éventuel avantage commercial est défini par écrit pour l’officine. Aucun montant ni avantage automatique n’est promis." },
  { q: "Comment voir les prix d’achat et les conditions ?", a: "Les gammes sont consultables sans compte. TR1 peut ensuite vous transmettre un lien privé nominatif, valable 30 jours avant activation, pour consulter les conditions disponibles pour votre officine. Les marques confirment les conditions définitives et assurent la facturation et la livraison." },
];

const primary = styles.primary+" min-h-12";
const secondary = "inline-flex min-h-12 items-center justify-center gap-2 rounded-[5px] border border-[var(--catalogue-control)] bg-white px-5 py-3 text-sm font-bold text-[var(--catalogue-ink)] transition hover:bg-[var(--catalogue-surface)]";

export default function PartnersPage() {
  return (
    <main id="contenu" className={styles.theme+" bg-[var(--catalogue-canvas)] text-[var(--catalogue-ink)]"}>
      <div className="mx-auto max-w-[1250px] px-4 py-6 sm:px-8 sm:py-10 lg:px-11">
        <section aria-labelledby="titre-partner" className="grid gap-8 overflow-hidden rounded-[26px] bg-[var(--catalogue-surface)] p-6 sm:p-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:p-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-[var(--catalogue-accent-text)]">TR1 Partner · Programme pilote officines</p>
            <h1 id="titre-partner" className="mt-4 max-w-3xl font-sans font-semibold text-4xl leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Implanter les bonnes marques. Puis les faire tourner.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[var(--catalogue-muted)]">Un seul interlocuteur, un plan de développement défini dès l’implantation et un suivi des gammes en rayon. Vous pouvez commencer avec une marque et élargir selon ses résultats.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a className={primary} href="#candidature">Parler de mon officine <ArrowRight size={17} aria-hidden="true" /></a>
              <Link className={secondary} href="/vitrine#marques">Découvrir les marques</Link>
            </div>
          </div>
          <div className="rounded-3xl bg-[var(--catalogue-ink)] p-6 text-white sm:p-8">
            <Layers3 className="mb-5 text-[var(--catalogue-on-ink-accent)]" size={28} aria-hidden="true" />
            <p className="font-sans font-semibold text-3xl leading-tight">Vos gammes suivies dans un seul plan.</p>
            <ul className="mt-6 grid gap-3 border-t border-white/25 pt-5 text-sm leading-6 text-[var(--catalogue-on-ink)]">
              <li>Assortiment adapté à votre clientèle</li>
              <li>Formation et décisions rayon au fil des ventes</li>
              <li>Avantages liés aux marques réellement travaillées</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="titre-calendrier" className="py-12 sm:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.17em] text-[var(--catalogue-accent-text)]">Le plan de développement</p>
          <h2 id="titre-calendrier" className="mt-3 font-sans font-semibold text-3xl sm:text-4xl">Trois rendez-vous pour faire vivre les gammes</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {steps.map(({ title, when, text, icon: Icon }) => (
              <li key={title} className="rounded-[22px] border border-[var(--catalogue-line)] bg-white p-6">
                <Icon size={23} className="text-[var(--catalogue-accent-text)]" aria-hidden="true" />
                <p className="mt-5 text-xs font-bold uppercase tracking-wider text-[var(--catalogue-muted)]">{when}</p>
                <h3 className="mt-2 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">Le merchandising se décide ensemble : emplacement de rayon, intercomptoir ou tête de gondole selon votre espace. Une animation se prévoit si elle sert la gamme et si les moyens sont confirmés.</p>
        </section>

        <section aria-labelledby="titre-multimarque" className="rounded-[26px] border border-[var(--catalogue-line)] bg-[var(--catalogue-soft-accent)] p-6 sm:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.17em] text-[var(--catalogue-accent-text)]">Les avantages multimarques</p>
          <h2 id="titre-multimarque" className="mt-3 font-sans font-semibold text-3xl sm:text-4xl">Le réassort compte plus que le stock de départ</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-white/80 p-5"><h3 className="font-bold">Une première marque</h3><p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">Testez un assortiment cohérent, avec un plan de lancement et un premier point sur les ventes.</p></div>
            <div className="rounded-2xl bg-white/80 p-5"><h3 className="font-bold">Deux marques actives ou plus</h3><p className="mt-2 text-sm leading-6 text-[var(--catalogue-muted)]">Une revue commune, des formations regroupées et, selon le plan validé, des moyens de visibilité ou d’animation supplémentaires.</p></div>
          </div>
          <p className="mt-5 max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">Une marque active est une marque implantée et réassortie. Les avantages éventuels dépendent des marques participantes et des conditions convenues avec votre officine.</p>
        </section>

        <section aria-labelledby="titre-questions" className="py-12 sm:py-16">
          <h2 id="titre-questions" className="font-sans font-semibold text-3xl sm:text-4xl">Questions fréquentes</h2>
          <div className="mt-5 divide-y divide-[var(--catalogue-line)] border-y border-[var(--catalogue-line)]">
            {faq.map(({ q, a }) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 rounded font-semibold">{q}<ArrowDown size={17} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="candidature" aria-labelledby="titre-candidature" className="scroll-mt-24 rounded-[26px] border border-[var(--catalogue-line)] bg-white p-6 sm:p-10 lg:grid lg:grid-cols-2 lg:gap-12">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.17em] text-[var(--catalogue-accent-text)]">Premier échange · Sans engagement</p>
            <h2 id="titre-candidature" className="mt-3 font-sans font-semibold text-3xl sm:text-4xl">Parlons de votre officine</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[var(--catalogue-muted)]">Indiquez-nous vos priorités ou les marques qui vous intéressent. Si vous avez déjà des références en tête, vous pouvez aussi commencer par le catalogue public.</p>
            <Link href="/vitrine#marques" className="mt-5 inline-flex items-center gap-2 text-sm font-bold underline underline-offset-4">Voir les gammes <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <LeadForm audience="pharmacy" purpose="tr1-partner" />
        </section>
      </div>
    </main>
  );
}
