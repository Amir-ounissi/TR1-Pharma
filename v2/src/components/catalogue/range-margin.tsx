"use client";

import { useState } from "react";
import type { RangeMargin } from "@/lib/althesia-range-margin";

const fr = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
function tierLabel(tier: RangeMargin["tiers"][number]) {
  const paid = tier.paid + (tier.paid === 1 ? " unité achetée" : " unités achetées");
  if (!tier.free) return paid;
  return paid + " + " + tier.free + (tier.free === 1 ? " offerte" : " offertes");
}

function RangeMarginCard({ range }: { range: RangeMargin }) {
  const [selected, setSelected] = useState(0);
  const tier = range.tiers[selected] ?? range.tiers[0];
  return <article className="min-w-0 rounded-xl border border-[#dce6dd] bg-white p-4 sm:p-5">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h3 className="text-lg font-bold text-[#1b3a31]">{range.name}</h3>
      <span className="text-xs text-[#52675a]">{range.referenceCount} références dans la simulation</span>
    </div>
    <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
      <label className="grid min-w-0 flex-1 basis-44 gap-1 text-xs font-semibold text-[#43574f]">
        Palier par référence
        <select value={selected} onChange={event => setSelected(Number(event.target.value))}
          className="min-h-11 w-full min-w-0 rounded-lg border border-[#ccd9ce] bg-white px-2 text-base text-[#1b3a31] sm:text-sm">
          {range.tiers.map((item, index) => <option key={item.paid + ":" + item.free} value={index}>{tierLabel(item)}</option>)}
        </select>
      </label>
      <div role="status" aria-atomic="true" className="rounded-lg bg-[#edf4eb] px-3 py-2 text-[#1b3a31]">
        <p className="text-xl font-extrabold tabular-nums">{fr.format(tier.marginPercent)} %</p>
        <p className="text-xs">du chiffre d’affaires HT</p>
      </div>
    </div>
  </article>;
}

export function AlthesiaRangeMargins({ ranges }: { ranges: RangeMargin[] }) {
  if (!ranges.length) return null;
  return <section id="marges-gammes" aria-labelledby="titre-marges-gammes"
    className="scroll-mt-32 rounded-2xl border border-[#dce6dd] bg-[#f3f7f1] p-4 sm:scroll-mt-24 sm:p-6">
    <h2 id="titre-marges-gammes" className="text-xl font-extrabold text-[#1b3a31]">Marge brute par gamme</h2>
    <p className="mt-1 text-sm leading-6 text-[#43574f]">Choisissez un palier. Le calcul porte sur la gamme, pas sur un produit ni sur votre panier.</p>
    <div className={"mt-3 grid gap-3" + (ranges.length > 1 ? " md:grid-cols-2" : "")}>
      {ranges.map(range => <RangeMarginCard key={range.slug} range={range}/>)}
    </div>
    <p className="mt-3 max-w-3xl text-xs leading-5 text-[#52675a]">
      Simulation indicative, hors frais et remises hors palier, si toutes les unités reçues sont vendues au prix conseillé.
      Barèmes et unités offertes à confirmer auprès du fournisseur. Ce n’est ni une marge nette ni une offre ferme.
    </p>
  </section>;
}
