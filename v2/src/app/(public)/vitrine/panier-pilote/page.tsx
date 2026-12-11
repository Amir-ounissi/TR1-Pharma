import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {z} from "zod";
import {PilotBasket} from "@/components/catalogue/pilot-basket";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Panier pilote privé | TR1 PHARMA",
  robots: {index: false, follow: false, nocache: true},
  referrer: "no-referrer",
};

const id = z.string().regex(/^[a-z0-9-]{1,60}$/);
const cents = z.number().int().min(1).max(10000000);
const label = z.string().trim().min(1).max(120);
const fixtureSchema = z.object({
  products: z.array(z.object({
    id, brand: id, name: label, retailIncludingTax: cents,
    taxBps: z.number().int().min(0).max(10000),
    tiers: z.array(z.object({paid: z.number().int().min(1).max(999), unitNet: cents, free: z.number().int().min(0).max(999)})).min(1).max(12)
      .refine(rows => rows.every((x, i) => i === 0 || x.paid > rows[i - 1].paid)),
  })).min(1).max(30),
  brands: z.array(z.object({id, name: label, supplier: id})).min(1).max(6),
  suppliers: z.array(z.object({id, name: label, freeShipping: z.record(z.string().regex(/^[1-9]$/), cents), shippingFee: cents.optional()})).min(1).max(6),
  initial: z.record(id, z.number().int().min(0).max(999)),
}).refine(data => {
  const b = new Set(data.brands.map(item => item.id));
  const s = new Set(data.suppliers.map(item => item.id));
  const p = new Set(data.products.map(item => item.id));
  return b.size === data.brands.length && s.size === data.suppliers.length && p.size === data.products.length
    && data.brands.every(item => s.has(item.supplier))
    && data.products.every(item => b.has(item.brand))
    && Object.keys(data.initial).every(item => p.has(item));
});

export default function BasketPilotPage() {
  // Not connected to sign-in, ordering, or production data. Publish only under
  // project deployment protection, with a branch-scoped Preview fixture.
  const allowed = process.env.VERCEL_ENV === "preview" ||
    (!process.env.VERCEL_ENV && process.env.NODE_ENV === "development");
  const source = process.env.TR1_PANIER_PILOTE_JSON;
  if (!allowed || !source || source.length > 20000) notFound();
  let raw: unknown;
  try { raw = JSON.parse(source); } catch { notFound(); }
  const fixture = fixtureSchema.safeParse(raw);
  if (!fixture.success) notFound();
  return <PilotBasket {...fixture.data}/>;
}
