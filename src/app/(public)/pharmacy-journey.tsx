"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import styles from "./landing-editorial.module.css";

const steps = [
  {
    key: "choisir", label: "Choisir", title: "Les bonnes références pour votre clientèle.",
    body: "On part de vos demandes au comptoir et de ce que vous avez déjà en rayon. On compose un assortiment pour démarrer, plutôt que de référencer une gamme entière par défaut.",
    image: "/marketing/tr1-parcours-implantation.jpg",
    alt: "Illustration : sélection de références au comptoir d’une pharmacie.",
  },
  {
    key: "implanter", label: "Implanter", title: "Une gamme visible et une équipe prête.",
    body: "On travaille la mise en rayon avec vous. On forme votre équipe sur les références à connaître, les besoins auxquels elles répondent et la façon de les présenter au comptoir.",
    image: "/marketing/tr1-parcours-formation.jpg",
    alt: "Illustration : formation d’une équipe officinale.",
  },
  {
    key: "animer", label: "Animer", title: "Donner des occasions de découvrir la gamme.",
    body: "On prépare ensemble les mises en avant et, selon la gamme et vos besoins, une animation. L’équipe a des repères simples pour continuer à conseiller après l’opération.",
    image: "/marketing/tr1-parcours-sellout.jpg",
    alt: "Illustration : conseil au comptoir et mise en avant en rayon.",
  },
  {
    key: "suivre", label: "Suivre", title: "Réassortir sur ce qui se vend vraiment.",
    body: "On fait le point sur les ventes et les retours du comptoir. Vous décidez avec nous quoi réassortir, quoi rendre plus visible et quelles références laisser de côté.",
    image: "/marketing/tr1-parcours-suivi.jpg",
    alt: "Illustration : point sur les ventes et les réassorts.",
  },
] as const;

export function PharmacyJourney() {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = (index + steps.length - 1) % steps.length; break;
      case "ArrowRight": next = (index + 1) % steps.length; break;
      case "Home": next = 0; break;
      case "End": next = steps.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className={styles.journey}>
      <div className={styles.journeyTabs} role="tablist" aria-label="Étapes de l’accompagnement officine">
        {steps.map((step, index) => (
          <button
            key={step.key}
            id={`officine-onglet-${step.key}`}
            ref={(el) => { tabs.current[index] = el; }}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-controls={`officine-etape-${step.key}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => handleKey(event, index)}
          >
            {step.label}
          </button>
        ))}
      </div>
      {steps.map((step, index) => (
        <div
          key={step.key}
          className={styles.journeyPanel}
          id={`officine-etape-${step.key}`}
          aria-labelledby={`officine-onglet-${step.key}`}
          role="tabpanel"
          tabIndex={index === active ? 0 : -1}
          hidden={index !== active}
        >
          <div className={styles.journeyCopy}><h3>{step.title}</h3><p>{step.body}</p></div>
          {/* Les illustrations sont des fichiers statiques ; pas de traitement d’image côté serveur. */}
          <img src={step.image} alt={step.alt} width={1360} height={766} loading="lazy" decoding="async" />
        </div>
      ))}
    </div>
  );
}
