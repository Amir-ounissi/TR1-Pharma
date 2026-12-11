"use client";

import {useState} from "react";
import {ArrowRight, Check, ChevronDown, Minus, Plus, ShoppingBag, Truck} from "lucide-react";
import {pricePilot, type PilotBrand, type PilotProduct, type PilotSupplier, type Selection} from "@/lib/catalogue/pilot-basket";

const money = (cents: number) => new Intl.NumberFormat("fr-FR", {style: "currency", currency: "EUR"}).format(cents / 100);
const pct = (n: number) => new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 2}).format(n) + " %";
const bonus = (n: number) => n === 1 ? "1 offerte" : n + " offertes";
const tag = "rounded-full bg-[#edf3e9] px-3 py-1 text-[11px] font-bold text-[#234739]";
const muted = "rounded-xl border border-[#dce6e1] bg-[#f7faf6] p-4";
const primary = "inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#244a3b] px-4 py-2 text-sm font-bold text-white hover:bg-[#173a2d]";
const iconButton = "flex size-10 items-center justify-center rounded-full text-[#173c2c] hover:bg-[#e6efe7] disabled:opacity-40";

export function PilotBasket({
  products, brands, suppliers, initial,
}: {
  products: PilotProduct[]; brands: PilotBrand[]; suppliers: PilotSupplier[]; initial: Selection;
}) {
  const [selection, setSelection] = useState(initial);
  const [summary, setSummary] = useState(false);
  const result = pricePilot(products, brands, suppliers, selection);

  function setQuantity(id: string, value: number) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 999) return;
    setSelection(previous => ({...previous, [id]: value}));
    setSummary(false);
  }
  function loadScenario(which: "invalid" | "mixed" | "initial") {
    const next = Object.fromEntries(products.map(p => [p.id, which === "invalid" && p.brand === brands[0]?.id ? 1 : initial[p.id] ?? 0]));
    if (which === "mixed") {
      const firstOther = products.find(p => p.brand === brands[1]?.id);
      if (firstOther) next[firstOther.id] = firstOther.tiers[0].paid;
    }
    setSelection(next);
    setSummary(false);
  }

  return <main className="mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-7">
    <header className="rounded-3xl bg-[#142941] p-6 text-white sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-[#ecc8a2]">TR1 PHARMA · Pilote privé</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">Préparer mon panier</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#e2e8ef] sm:text-base">Un seul panier, des conditions par marque. Comparez les quantités, les remises et le franco avant de préparer votre demande.</p>
      <p className="mt-3 text-xs text-[#e2e8ef]">Simulation uniquement. Aucun paiement, aucune commande envoyée. Conditions à confirmer avant l’implantation.</p>
    </header>

    <nav aria-label="Scénarios du pilote" className="my-4 flex flex-wrap gap-2">
      {([["initial", "Vitalora · 6 réf. × 3"], ["invalid", "Tester 6 réf. × 1"], ["mixed", "Ajouter Bloomster"]] as const).map(([id, label]) =>
        <button type="button" className="min-h-11 rounded-xl border border-[#dce6e1] bg-white px-3 py-2 text-sm font-semibold text-[#163728] hover:bg-[#f1f5ef]" onClick={() => loadScenario(id)} key={id}>{label}</button>)}
    </nav>

    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">
      <div className="space-y-5">
        {result.groups.map(group => <section key={group.id} aria-label={group.name} className="overflow-hidden rounded-3xl border border-[#e1e9e2] bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-[#537065]">Conditions par marque</p>
              <h2 className="mt-1 text-2xl font-bold text-[#142941]">{group.name}</h2>
              <p className="text-sm text-[#526878]">{group.referenceCount} réf. · {group.paid} facturées{group.free ? " · " + bonus(group.free) : ""}</p>
            </div>
            <div className="text-left sm:text-right"><p className="text-xl font-bold text-[#142941]">{money(group.cost)} HT</p>
              {!group.invalid && group.revenue > 0 && <p className="text-xs text-[#526878]">Marge estimée {money(group.margin)} · {pct(100 * group.margin / group.revenue)}</p>}</div>
          </div>

          {group.invalid ? <p className="mt-4 rounded-xl bg-[#fff3dc] p-3 text-sm text-[#664615]">Ajustez les quantités signalées avant de préparer la demande.</p> : group.suggestion && (() => {
            const n = group.suggestion;
            return <div className={"mt-4 " + muted}>
              <p className="text-xs font-bold uppercase tracking-wide text-[#244a3b]">Le prochain palier utile</p>
              <p className="mt-1 font-bold text-[#142941]">{n.product.name} : ajoutez {n.units} unités</p>
              <p className="mt-1 text-sm text-[#405d52]">
                {n.next.free ? n.next.paid + " achetées + " + bonus(n.next.free) : "−" + pct(n.next.savingBps / 100) + " sur cette référence"} ·
                {" "}{money(n.extraCost)} HT de stock en plus · {money(n.extraMargin)} de marge brute en plus si tout est vendu au prix conseillé.
              </p>
              <button type="button" className={"mt-3 " + primary} onClick={() => setQuantity(n.product.id, n.next.paid)}>
                <Plus size={16}/> Ajouter {n.units} unités de {n.product.name}
              </button>
            </div>;
          })()}

          <div className="mt-4 divide-y divide-[#e5ece6]">
            {result.lines.filter(x => x.product.brand === group.id).map(line => {
              const {product, current, max, quantity} = line;
              return <article className="py-4" key={product.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#192d45]">{product.name}</h3>
                    <p className="mt-0.5 text-sm text-[#526878]">{current ? money(current.unitNet) + " HT/unité facturée" : "Dès " + money(product.tiers[0].unitNet) + " HT au palier " + line.minimum}
                      {current?.free ? " · " + bonus(current.free) : ""}</p>
                    <p className="mt-1 text-xs font-semibold text-[#244a3b]">{max.free
                      ? "Offre max. : " + max.paid + " achetées + " + bonus(max.free)
                      : "Remise max. sur cette référence : −" + pct(max.savingBps / 100) + " à " + max.paid + " unités"}</p>
                  </div>
                  <div className="flex items-center rounded-full border border-[#dce6e1] bg-[#f8faf8]">
                    <button className={iconButton} aria-label={"Revenir au palier précédent de " + product.name} type="button" disabled={quantity === 0} onClick={() => setQuantity(product.id, product.tiers.filter(tier => tier.paid < quantity).at(-1)?.paid ?? 0)}><Minus size={16}/></button>
                    <input className="w-10 bg-transparent text-center text-sm font-semibold outline-offset-2 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" type="number" inputMode="numeric" min={0} max={999} aria-label={"Quantité de " + product.name} value={quantity} onChange={event => setQuantity(product.id, Number(event.target.value))}/>
                    <button className={iconButton} aria-label={"Passer au palier suivant de " + product.name} type="button" disabled={!line.next} onClick={() => setQuantity(product.id, line.next?.paid ?? quantity)}><Plus size={16}/></button>
                  </div>
                </div>
                {line.error && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#805300]"><p>{line.error}</p>{quantity < line.minimum && <button className="min-h-9 rounded-lg border border-[#ead4a6] px-2" onClick={() => setQuantity(product.id, line.minimum)}>Passer à {line.minimum}</button>}</div>}
                <details className="mt-2">
                  <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1 text-xs font-bold text-[#244a3b] underline underline-offset-2"><ChevronDown size={14}/> Voir tous les paliers</summary>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {line.options.map(option => <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#dce6e1] px-3 py-2 text-xs" key={option.paid}>
                      <div><p className="font-bold">{option.paid} facturées{option.free ? " + " + bonus(option.free) : ""}</p>
                        <p>{money(option.cost)} HT · {money(option.effectiveUnit)} HT/unité livrée</p></div>
                      <button type="button" aria-label={"Choisir " + option.paid + " unités de " + product.name} className="min-h-9 rounded-lg border border-[#dce6e1] px-2 font-semibold text-[#244a3b] hover:bg-[#e6efe7]" onClick={() => setQuantity(product.id, option.paid)}>{current?.paid === option.paid ? "Actuel" : "Choisir"}</button>
                    </div>)}
                  </div>
                </details>
              </article>;
            })}
          </div>
        </section>)}
      </div>

      <aside className="rounded-3xl border border-[#dce6e1] bg-white p-5 lg:sticky lg:top-5" aria-label="Récapitulatif du panier">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[#142941]"><ShoppingBag size={21}/> Panier multimarque</h2>
        <dl aria-live="polite" className="mt-3 space-y-3">
          {result.groups.filter(g => g.referenceCount > 0).map(g => <div className="flex justify-between gap-3 text-sm" key={g.id}><dt>{g.name}</dt><dd className="font-bold">{money(g.cost)} HT</dd></div>)}
          <div className="flex justify-between gap-3 border-t border-[#e4ece6] pt-3 font-bold text-[#142941]"><dt>{result.invalid ? "Sous-total valide" : "Achat total"}</dt><dd>{money(result.cost)} HT</dd></div>
          {!result.invalid && result.revenue > 0 && <div className="flex justify-between gap-3 text-sm"><dt>Marge brute estimée</dt><dd className="font-bold">{money(result.margin)} · {pct(result.margin / result.revenue * 100)}</dd></div>}
        </dl>
        <p className="mt-2 text-xs leading-5 text-[#526878]">Marge au prix conseillé si tout est vendu, hors frais et remises annuelles non confirmées.</p>
        {result.supplierTotals.map(x => <section className={"mt-4 " + muted} key={x.id} aria-label={"Livraison " + x.name}>
          <div className="flex items-center gap-2"><Truck size={17}/><h3 className="text-sm font-bold text-[#142941]">Franco {x.name}</h3></div>
          <p className="mt-1 text-xs text-[#526878]">{x.brands.join(" + ")}</p>
          {x.invalid ? <p className="mt-2 text-sm">Corrigez les quantités avant de vérifier le franco.</p> : x.threshold === null ? <p className="mt-2 text-sm">Seuil à confirmer.</p> : <>
            <div className="mt-2 flex items-center justify-between gap-2 text-sm"><span>{money(x.amount)} / {money(x.threshold)} HT</span>{x.reached && <span className={tag}><Check className="mr-1 inline" size={12}/>Atteint</span>}</div>
            <progress className="mt-2 h-2 w-full accent-[#244a3b]" max={x.threshold} value={Math.min(x.threshold, x.amount)} aria-label={"Progression vers le franco " + x.name}/>
            {x.remaining !== null && x.remaining > 0 && <p className="mt-1 text-xs">Encore {money(x.remaining)} HT. {x.shippingFee !== undefined ? "Port : " + money(x.shippingFee) + " HT." : "Frais de port à confirmer."}</p>}
          </>}
          <p className="mt-2 text-xs text-[#526878]">Le franco concerne le port. Ce n’est pas un minimum de commande.</p>
        </section>)}
        <button type="button" className={"mt-4 disabled:cursor-not-allowed disabled:opacity-45 " + primary} disabled={result.invalid || !result.paid} onClick={() => setSummary(true)}>Préparer ma demande <ArrowRight size={16}/></button>
        {summary && <div role="status" className={"mt-4 " + muted}>
          <p className="text-sm font-bold">Sélection prête · simulation</p>
          <p className="mt-1 text-xs">{result.paid} facturées{result.free ? " · " + bonus(result.free) : ""} · {money(result.cost)} HT. Rien n’est transmis depuis ce pilote.</p>
        </div>}
      </aside>
    </div>
  </main>;
}
