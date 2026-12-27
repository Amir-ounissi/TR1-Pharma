import Link from "next/link";
import { notFound } from "next/navigation";
import { Tr1BrandLogo } from "@/components/brand/tr1-brand-logo";
import { requireOwner } from "@/lib/auth";
import type { SalesOrder } from "@/lib/catalogue/sales-order";
import { PrintButton } from "./print-button";
import css from "./document.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bon de commande | TR1 PHARMA", robots: { index: false, follow: false, nocache: true } };

const statuses = { pending: "À valider", approved: "Validé en interne", declined: "Refusé en interne" };
const eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const money = (cents: number) => eur.format(cents / 100);
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export default async function SalesDocument({ params }: { params: Promise<{id:string}> }) {
  const { db } = await requireOwner();
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const { data, error } = await db.rpc("sales_order_document", { p_id: id });
  if (error) throw new Error("Impossible de charger le bon de commande.");
  const order = data as SalesOrder | null;
  if (!order || order.id.toLowerCase() !== id.toLowerCase()) notFound();

  const { pharmacy, snapshot: sale } = order;
  const ref = "TR1-" + order.id.slice(0, 8).toUpperCase();
  const shippingKnown = sale.shipping.length > 0 && sale.shipping.every(s => s.feeHtCents != null);
  const fees = sale.shipping.reduce((sum, s) => sum + (s.feeHtCents ?? 0), 0);
  return <div id="tr1-bon" className={css.wrap}>
    <style>{`
      @page { size: A4 portrait; margin: 13mm 14mm 15mm; }
      @media print {
        body:has(#tr1-bon), body:has(#tr1-bon) div:has(#tr1-bon), main:has(#tr1-bon) {
          display:block!important; min-height:0!important; width:auto!important; max-width:none!important;
          padding:0!important; margin:0!important; background:white!important;
        }
        body:has(#tr1-bon) aside, body:has(#tr1-bon) header, body:has(#tr1-bon) nextjs-portal { display:none!important; }
      }
    `}</style>
    <div className={css.tools}>
      <Link href="/app/commerciaux">← Espace commercial</Link>
      <PrintButton />
    </div>
    <article className={css.sheet} aria-labelledby="bon-title">
      <div className={css.heading}>
        <Tr1BrandLogo className={css.logo} />
        <div>
          <h1 id="bon-title">Bon de commande</h1>
          <b>{ref}</b> · <time dateTime={order.created_at}>{date.format(new Date(order.created_at))}</time>
        </div>
      </div>
      <div className={css.parties}>
        <div>
          <span className={css.label}>Officine</span>
          <h2>{pharmacy.name}</h2>
          <p>{pharmacy.city}</p>
          {pharmacy.email && <p>{pharmacy.email}</p>}
        </div>
        <div>
          <span className={css.label}>Contact commercial TR1</span>
          <h2>{order.agent}</h2>
          <p className={css.status} data-status={order.status}>Statut interne · {statuses[order.status]}</p>
        </div>
      </div>
      {sale.brands.map(brand => <table className={css.lines} key={brand.slug} aria-label={brand.name}>
        <thead>
          <tr><th colSpan={5} scope="colgroup" className={css.brand}>
            {brand.name}
            {brand.mode && <span> · {brand.mode === "implantation" ? "Implantation" : "Réassort"}</span>}
          </th></tr>
          <tr>
            <th scope="col">Produit et EAN</th><th scope="col">Qté</th><th scope="col">UG</th>
            <th scope="col">PU HT</th><th scope="col">Montant HT</th>
          </tr>
        </thead>
        <tbody>
          {brand.items.map(item => <tr key={item.id}>
            <td>{item.name}<small>{item.ean ? "EAN " + item.ean : "EAN non renseigné"}</small></td>
            <td data-label="Qté">{item.paid}</td><td data-label="UG">{item.free || "—"}</td>
            <td data-label="PU HT">{money(item.unitHtCents)}</td>
            <td data-label="Montant HT">{money(item.amountHtCents)}</td>
          </tr>)}
          <tr className={css.subtotal}><td colSpan={4}>Sous-total {brand.name} HT</td><td>{money(brand.purchaseHtCents)}</td></tr>
        </tbody>
      </table>)}
      <p className={css.legend}>Qté = unités facturées · UG = unités gratuites · PU HT = prix unitaire hors taxes</p>

      <section className={css.delivery}>
        <h2>Livraison</h2>
        {sale.shipping.map((s, i) => <div key={i} className={css.freight}>
          <div>
            <strong>{s.name}</strong>{s.brands.join(" · ") !== s.name && <> · {s.brands.join(" · ")}</>}
            <small>Achat HT {money(s.amountHtCents)} · {s.thresholdHtCents == null ? "Franco à confirmer" : "Franco à " + money(s.thresholdHtCents) + " HT"}
              {s.leftHtCents === 0 ? " · Seuil atteint" : s.leftHtCents != null ? " · Il manque " + money(s.leftHtCents) + " HT" : ""}
            </small>
          </div>
          <b>{s.feeHtCents == null ? "Port à confirmer" : s.feeHtCents === 0 ? "Port offert" : "Port " + money(s.feeHtCents) + " HT"}</b>
        </div>)}
        {!sale.shipping.length && <p>Franco et frais de port à confirmer.</p>}
      </section>
      {pharmacy.note && <section className={css.note}><h2>Précisions</h2><p>{pharmacy.note}</p></section>}
      <div className={css.end}>
        <div className={css.total}>
          <p>{sale.paid} unités facturées · {sale.free} UG</p>
          <dl>
            <div><dt>Achats hors port HT</dt><dd>{money(sale.purchaseHtCents)}</dd></div>
            <div><dt>Port HT</dt><dd>{shippingKnown ? money(fees) : "À confirmer"}</dd></div>
            <div><dt>{shippingKnown ? "Total HT" : "Total HT hors port"}</dt><dd>{money(sale.purchaseHtCents + (shippingKnown ? fees : 0))}</dd></div>
          </dl>
        </div>
        <p className={css.notice}>Document interne TR1 PHARMA. Les prix, les disponibilités et les conditions de livraison restent à confirmer. La validation interne ne transmet aucune commande au laboratoire.</p>
      </div>
    </article>
  </div>;
}
