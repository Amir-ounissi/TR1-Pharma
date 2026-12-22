"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";

const name = z.string().trim().min(2).max(180);
export async function createBrandAction(form: FormData) {
  const parsed = z.object({ name, slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) })
    .parse({ name: form.get("name"), slug: form.get("slug") });
  const { db } = await requireOwner();
  const { error } = await db.from("brands").insert(parsed);
  if (error) throw new Error("Impossible de créer la marque.");
  revalidatePath("/app/marques");
}
export async function createPharmacyAction(form: FormData) {
  const parsed = z.object({
    name, city: z.string().trim().max(120),
    siret: z.union([z.string().regex(/^[0-9]{14}$/), z.literal("")]),
  }).parse({ name: form.get("name"), city: form.get("city") ?? "", siret: form.get("siret") ?? "" });
  const { db } = await requireOwner();
  const { error } = await db.from("pharmacies").insert({ name: parsed.name, city: parsed.city || null, siret: parsed.siret || null });
  if (error) throw new Error("Impossible de créer la pharmacie.");
  revalidatePath("/app/pharmacies");
}
export async function createProductAction(form: FormData) {
  const parsed = z.object({
    brand_id: z.uuid(), sku: z.string().trim().min(1).max(80), name,
    price_ht: z.coerce.number().nonnegative().max(999999),
    min_qty: z.coerce.number().int().positive(), qty_step: z.coerce.number().int().positive(),
  }).parse({
    brand_id: form.get("brand_id"), sku: form.get("sku"), name: form.get("name"),
    price_ht: form.get("price_ht"), min_qty: form.get("min_qty"), qty_step: form.get("qty_step"),
  });
  const { db } = await requireOwner();
  const { error } = await db.from("products").insert({ ...parsed, published: false });
  if (error) throw new Error("Impossible de créer le produit.");
  revalidatePath("/app/produits");
}

export async function setBrandActiveAction(form: FormData) {
  const brandId = z.uuid().parse(form.get("brand_id"));
  const active = form.get("active") === "true";
  const { db } = await requireOwner();
  const { error } = await db.from("brands").update({ active }).eq("id", brandId);
  if (error) throw new Error("Impossible de modifier la publication de cette marque.");
  revalidatePath("/app/marques");
  revalidatePath("/catalogue");
}
export async function setProductPublishedAction(form: FormData) {
  const productId = z.uuid().parse(form.get("product_id"));
  const published = form.get("published") === "true";
  const { db } = await requireOwner();
  if(published){
    const evidence=z.string().trim().min(6).max(400).parse(form.get("supplier_reference"));
    if(form.get("confirm_availability")!=="yes")throw new Error("Confirme la disponibilité et les conditions auprès du fournisseur.");
    const {error}=await db.rpc("release_catalogue_product",{p_product_id:productId,p_supplier_reference:evidence,p_activate_brand:form.get("activate_brand")==="yes"});
    if(error)throw new Error("Publication refusée : "+error.message);
  }else{const {error}=await db.from("products").update({published:false}).eq("id",productId);if(error)throw new Error("Impossible de retirer le produit.");}
  revalidatePath("/app/produits/"+productId);revalidatePath("/app/qualite");revalidatePath("/app/marques");
  revalidatePath("/app/produits");
  revalidatePath("/catalogue");
}
export async function authorizeBrandAction(form: FormData) {
  const value = z.object({ pharmacy_id: z.uuid(), brand_id: z.uuid() })
    .parse({ pharmacy_id: form.get("pharmacy_id"), brand_id: form.get("brand_id") });
  const { db } = await requireOwner();
  const { error } = await db.from("pharmacy_brand_access").upsert(
    { ...value, active: true }, { onConflict: "pharmacy_id,brand_id" },
  );
  if (error) throw new Error("Impossible d'autoriser cette marque.");
  revalidatePath("/app/acces");
  revalidatePath("/catalogue");
}
export async function setBrandAccessActiveAction(form: FormData) {
  const value = z.object({ pharmacy_id: z.uuid(), brand_id: z.uuid() })
    .parse({ pharmacy_id: form.get("pharmacy_id"), brand_id: form.get("brand_id") });
  const active = form.get("active") === "true";
  const { db } = await requireOwner();
  const { error } = await db.from("pharmacy_brand_access").update({ active })
    .eq("pharmacy_id", value.pharmacy_id).eq("brand_id", value.brand_id);
  if (error) throw new Error("Impossible de modifier cet accès.");
  revalidatePath("/app/acces");
  revalidatePath("/catalogue");
}

export async function setQuoteDisplayAction(form:FormData){
 const {db}=await requireOwner();
 const parsed=z.object({p_pharmacy:z.uuid(),p_brand:z.uuid(),p_enabled:z.enum(["on","off"])}).parse({
  p_pharmacy:form.get("pharmacy"),p_brand:form.get("brand"),p_enabled:form.get("enabled")
 });
 const result=await db.rpc("set_officine_quote_enabled",{...parsed,p_enabled:parsed.p_enabled==="on"});
 if(result.error||!result.data)throw new Error("Impossible de modifier cet accès indicatif.");
 revalidatePath("/app/acces");
 revalidatePath("/catalogue");
}
