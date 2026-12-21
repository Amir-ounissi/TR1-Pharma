"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Minus, Plus, Printer } from "lucide-react";
import type { PharmacyProductWithVisuals as Product } from "@/lib/catalogue-private-product-visuals";
import type { CommercialQuantityGroup as Group } from "@/lib/catalogue-commercial";
import type { Quantities } from "@/lib/catalogue-tab-cart";
import { availablePlans, completeCart, decimal, simulate } from "@/lib/catalogue-implantation";
import { euroHT, steppedOrderQuantity } from "@/lib/private-catalogue-format";
import { OnlineDemandBadge } from "./online-demand-badge";

const money = (cents: number | null) => cents === null ? "À confirmer" : euroHT(cents / 100);
const number = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const field = "mt-1 block min-h-10 w-full rounded-md border border-[#ccd6df] bg-white px-2 text-sm font-bold text-[#142941]";
const small = "inline-flex size-9 items-center justify-center rounded-md border border-[#ced9de] bg-white hover:bg-[#fff1e6] disabled:opacity-40";
const choice = "rounded-lg border border-[#d6dee1] bg-white p-3 text-left hover:border-[#ad4b08] aria-pressed:border-[#38694e] aria-pressed:bg-[#ecf6ef]";
const start = { rate: "40", weeks: "8", prices: {}, weekly: {} };

export function ImplantationPlanner({ products, groups, cart, apply, pending }: {
  products: Product[]; groups: Group[]; cart: Quantities; apply: (next: Quantities) => void; pending: boolean;
}) {
  const plans = useMemo(() => availablePlans(products), [products]);
  const [picked, setPicked] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Quantities>>({});
  const [rate, setRate] = useState(start.rate);
  const [weeks, setWeeks] = useState(start.weeks);
  const [budget, setBudget] = useState("");
  const [fees, setFees] = useState<Record<string, string>>({});
  const [widths, setWidths] = useState<Record<string, string>>({});
  const [capacity, setCapacity] = useState<Record<string, string>>({});
  const [space, setSpace] = useState("");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [weekly, setWeekly] = useState<Record<string, string>>({});
  const hasCart = Object.values(cart).some(q => q > 0);
  const custom = { name: "Mon panier", rationale: "Simulation de votre panier actuel. Modifiez les quantités dans le catalogue pour comparer une autre sélection.", quantities: cart };
  const options = [...plans, ...(hasCart ? [custom] : [])];
  const active = options.find(p => p.name === picked) ?? options[0];
  useEffect(() => {
    const reveal = () => {
      const panel = document.getElementById("implantation");
      if (panel instanceof HTMLDetailsElement && window.location.hash === "#implantation") {
        panel.open = true;
        panel.scrollIntoView({ block: "start" });
      }
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  if (!active) return null;
  const fromCart = active === custom;
  const quantities = edits[active.name] ?? active.quantities;
  const result = simulate(products, groups, quantities, { rate, weeks, prices, weekly });
  const { lines, units, cost, revenue, margin, timeline, left, shipping } = result;
  const next = completeCart(cart, quantities);
  const additions = next ? Object.keys(next).reduce((n,id) => n + next[id] - (cart[id] ?? 0), 0) : 0;
  const ceiling = decimal(budget);
  const feeValue = fees[active.name] ?? "";
  const fee = decimal(feeValue);
  const extra = fee === null ? null : Math.round(fee * 100);
  const available = decimal(space);
  const occupied = lines.length && lines.every(l => (decimal(widths[l.product.id] ?? "") ?? 0) > 0)
    ? lines.reduce((sum, l) => sum + Math.round(100 * (decimal(widths[l.product.id]) ?? 0)), 0) / 100 : null;
  const reserve = lines.length && lines.every(l => Number.isInteger(decimal(capacity[l.product.id] ?? "")))
    ? lines.reduce((sum, l) => sum + Math.max(0, l.qty - (decimal(capacity[l.product.id]) ?? 0)), 0) : null;
  const percent = margin !== null && revenue ? margin / revenue * 100 : null;
  const adjust = (p: Product, q: number, dir: 1 | -1) => {
    const step = groups.find(g => g.product_ids.includes(p.id))?.quantity_multiple ?? p.quantity_step;
    const updated = steppedOrderQuantity(q, Math.max(step, p.min_quantity), step, dir);
    setEdits({ ...edits, [active.name]: { ...quantities, [p.id]: updated } });
  };
  return (
    <details id="implantation" className="shop-card scroll-mt-4">
      <summary className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-[#142941] p-4 text-white sm:px-6">
        <span><span className="block text-lg font-black">Implanter une gamme</span>
          <span className="text-xs font-medium text-[#d6e0e9]">Tester un assortiment, son coût et sa rotation avant de remplir le panier</span>
        </span>
        <ChevronDown aria-hidden="true" size={21} />
      </summary>
      <div className="space-y-5 p-4 text-sm sm:p-6">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5 print:hidden">
          {options.map(plan => {
            const base = edits[plan.name] ?? plan.quantities;
            const example = simulate(products, groups, base, start);
            return <button key={plan.name} type="button" className={choice}
              aria-pressed={active.name === plan.name} onClick={() => setPicked(plan.name)}>
              <strong className="block">{plan.name}</strong>
              <span className="my-1 block text-xs text-[#526071]">{example.lines.length} réf. · {example.units} u.</span>
              <span className="font-bold text-[#315638]">{example.units ? money(example.cost) + " HT" : "Sélection vide"}</span>
            </button>;
          })}
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black">{active.name} · étude d’implantation</h2>
            {!fromCart && <button type="button" className="text-xs font-bold underline print:hidden"
              onClick={() => setEdits({ ...edits, [active.name]: active.quantities })}>Rétablir les quantités</button>}
          </div>
          <p className="mt-1 text-[#526071]">{active.rationale}</p>
          <p className="mt-2 text-xs text-[#526071]">Exemples modifiables selon vos tarifs. Les prix de vente et prévisions saisis restent dans cette page et ne sont jamais transmis avec la demande.</p>
        </div>
        <div className="grid gap-3 text-xs font-bold sm:grid-cols-2 lg:grid-cols-4">
          <label>Taux de marque visé (%)<input className={field} inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)} /></label>
          <label>Délai pour tout vendre (semaines)<input className={field} inputMode="numeric" value={weeks} onChange={e => setWeeks(e.target.value)} /></label>
          <label>Budget produits HT (€)<input className={field} inputMode="decimal" placeholder="Facultatif" value={budget} onChange={e => setBudget(e.target.value)} /></label>
          <label>Port et frais du test HT (€)<input className={field} inputMode="decimal" placeholder="À confirmer" value={feeValue} onChange={e => setFees({ ...fees, [active.name]: e.target.value })} /></label>
        </div>
        <div aria-live="polite" className="grid grid-cols-2 gap-4 rounded-lg bg-[#edf4ef] p-4 text-xs text-[#315638] lg:grid-cols-4">
          <div>Achat produits HT<strong className="block text-lg">{money(cost)}</strong>{units} unités · {lines.length} réf.</div>
          <div>Ventes nécessaires<strong className="block text-lg">{timeline ? number(units / timeline) + " / sem." : "—"}</strong>Pour écouler le stock</div>
          <div>Marge brute potentielle<strong className="block text-lg">{margin !== null ? money(margin) : "—"}</strong>{percent !== null && number(percent) + " % de marque"}</div>
          <div>Stock restant au coût HT<strong className="block text-lg">{left === null ? "—" : money(left)}</strong>{left === null ? "Saisir chaque prévision" : "À la fin de la période"}</div>
        </div>
        <div className="space-y-1 text-xs font-semibold text-[#904313]" role="status">
          {result.issues.map(issue => <p key={issue}>{issue}</p>)}
          {!lines.length && <p>Rétablissez les quantités pour reprendre ce test.</p>}
          {lines.length > 0 && cost === null && <p>Un prix est absent ou exprimé en fourchette. Demandez un chiffrage avant de retenir la marge.</p>}
          {lines.some(l => l.pv === null && l.threshold !== null) && <p>Vérifiez les prix TTC saisis ou effacez-les pour retrouver les seuils calculés.</p>}
          {lines.some(l => l.invalidForecast) && <p>Les prévisions doivent être positives ou nulles, avec deux décimales au maximum.</p>}
          {feeValue && fee === null && <p>Indiquez les frais HT en euros, avec deux décimales au maximum.</p>}
          {extra !== null && cost !== null && margin !== null &&
            <p className="text-[#315638]">Frais saisis inclus · budget total {money(cost + extra)} HT · marge après ces frais {money(margin - extra)} si tout est vendu.</p>}
          {budget && ceiling === null && <p>Précisez le budget en euros, avec deux décimales au maximum.</p>}
          {ceiling !== null && cost !== null && cost > Math.round(ceiling * 100) && <p>Budget dépassé de {money(cost - Math.round(ceiling * 100))} HT.</p>}
          {percent !== null && result.target !== null && percent + 1e-6 < result.target && <p>Le taux de marque du test est inférieur à votre objectif.</p>}
          {shipping.status === "below" && <p>Il manque {money(shipping.missingMaxCents)} HT pour le franco K-Beauty de cette simulation. Port à confirmer.</p>}
          {shipping.status === "reached" && result.valid && <p className="text-[#315638]">Franco K-Beauty estimé atteint. Vérifiez le panier final.</p>}
          {shipping.status === "uncertain" && <p>Franco à confirmer après chiffrage.</p>}
        </div>
        <p className="text-xs leading-5 text-[#526071]">Le seuil TTC est calculé avec la TVA de la fiche pour atteindre le taux de marque visé. Il sert de prix simulé si vous laissez la case vide. Vous fixez librement vos prix. La marge suppose que tout est vendu, hors frais et promotions.</p>
        <div className="divide-y divide-[#dce3e5] border-y border-[#dce3e5]">
          {lines.map(({ product: p, qty, unit, threshold, cost: lineCost, margin: lineMargin, left: stock }) =>
            <div key={p.id} className="grid break-inside-avoid grid-cols-2 items-center gap-3 py-4 text-xs lg:grid-cols-[minmax(0,2fr)_120px_1fr_1fr_1fr]">
              <div className="col-span-2 min-w-0 lg:col-span-1">
                <p className="font-bold text-[#95501d]">{p.brand_name} · {p.category}</p>
                <p className="mt-1 text-sm font-bold">{p.name} · {p.format}</p>
                <p className="mt-1 break-all">{p.ean ? "EAN " + p.ean : "EAN à obtenir · " + p.sku}</p>
                {p.product_detail_href && <a className="mt-1 inline-block font-bold underline print:hidden" href={p.product_detail_href} target="_blank" rel="noopener noreferrer">Fiche produit ↗</a>}
                <OnlineDemandBadge compact ean={p.ean} productId={p.id} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  {!fromCart && <button type="button" className={small} aria-label={"Réduire le test de " + p.name} onClick={() => adjust(p, qty, -1)}><Minus size={14} /></button>}
                  <strong>{qty} u.</strong>
                  {!fromCart && <button type="button" className={small} aria-label={"Augmenter le test de " + p.name} onClick={() => adjust(p, qty, 1)}><Plus size={14} /></button>}
                </div>
                <p className="mt-1">{money(unit)} HT/u.</p>
                <strong>{money(lineCost)} HT</strong>
              </div>
              <label>Mon prix TTC (€)
                <input className={field} inputMode="decimal" aria-label={"Prix TTC de " + p.name + " " + p.format}
                  placeholder={threshold === null ? "—" : number(threshold / 100)} value={prices[p.id] ?? ""}
                  onChange={e => setPrices({ ...prices, [p.id]: e.target.value })} />
                <span className="mt-1 block">Seuil {money(threshold)}</span>
              </label>
              <label>Ventes prévues / sem.
                <input className={field} inputMode="decimal" aria-label={"Ventes hebdomadaires de " + p.name + " " + p.format}
                  placeholder="À estimer" value={weekly[p.id] ?? ""} onChange={e => setWeekly({ ...weekly, [p.id]: e.target.value })} />
                <span className="mt-1 block">Cible {timeline ? number(qty / timeline) : "—"} / sem.</span>
              </label>
              <div className="col-span-2 lg:col-span-1">
                <p>Marge par unité</p><strong className="text-sm">{lineMargin === null ? "—" : money(lineMargin / qty)}</strong>
                <p className="mt-1">Stock HT {stock === null ? "à estimer" : money(stock)}</p>
              </div>
            </div>)}
        </div>
        {lines.length > 0 && <details className="rounded-lg border border-[#dce3e5] p-3 text-xs">
          <summary className="cursor-pointer font-bold">Vérifier la place en rayon et le stock de réserve</summary>
          <p className="my-2">Entrez vos mesures pour une seule façade par référence, séparateurs compris. La capacité correspond au nombre total d’unités logeant derrière cette façade, première unité comprise.</p>
          <label className="block max-w-xs font-bold">Largeur disponible (cm)
            <input inputMode="decimal" className={field} value={space} onChange={e => setSpace(e.target.value)} />
          </label>
          {lines.map(({ product: p }) => <div key={p.id} className="mt-2 grid grid-cols-2 items-center gap-2 sm:grid-cols-[2fr_1fr_1fr]">
            <span className="col-span-2 font-semibold sm:col-span-1">{p.name} · {p.format}</span>
            <label>Largeur (cm)<input className={field} inputMode="decimal" aria-label={"Largeur de " + p.name} value={widths[p.id] ?? ""} onChange={e => setWidths({ ...widths, [p.id]: e.target.value })} /></label>
            <label>Capacité (unités)<input className={field} inputMode="numeric" aria-label={"Capacité de " + p.name} value={capacity[p.id] ?? ""} onChange={e => setCapacity({ ...capacity, [p.id]: e.target.value })} /></label>
          </div>)}
        </details>}
        {occupied !== null && <p className="text-xs font-bold">Largeur nécessaire · {number(occupied)} cm
          {available !== null && (occupied > available ? " · il manque " + number(occupied - available) + " cm" : " · place suffisante")}
        </p>}
        {reserve !== null && <p className="text-xs font-bold">Stock à ranger en réserve · {reserve} unité(s)</p>}
        <div className="space-y-2 text-xs leading-5 text-[#526071]">
          <p><strong>Avant d’implanter</strong> · Mesurez la place disponible pour {lines.length} références. Comparez les ventes nécessaires à celles du rayon. Les volumes web datés ne mesurent pas la rotation en officine.</p>
          <p>À confirmer avec TR1 selon la marque et votre accès · stock, livraison, port, règlement, dates courtes, reprises, réassort, testeurs, formation et animation. Prévoyez un bilan à mi-parcours.</p>
          {revenue !== null && <p>Si tout est vendu, chiffre d’affaires simulé de {money(revenue)} HT. Stock restant calculé séparément selon vos prévisions.</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          {!fromCart && <button type="button" className="shop-primary-action min-h-11 px-4 text-sm" disabled={!result.valid || !next || !additions || pending}
            onClick={() => { if (next) apply(next); }}>
            {!next ? "Limite du panier dépassée" : !additions ? "Aucune unité à ajouter" : "Compléter le panier · +" + additions + " u."}
          </button>}
          <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-md border px-3 font-bold" onClick={() => window.print()}><Printer size={16}/> Imprimer le test</button>
          <a className="font-bold underline" href="#panier">Voir mon panier</a>
        </div>
        <p className="text-xs text-[#526071] print:hidden">Les lignes déjà présentes sont conservées. Seules les unités manquantes sont ajoutées. Vérifiez ensuite les paliers, le franco et les conditions du panier complet avant transmission.</p>
      </div>
    </details>
  );
}
