import {Ean13Barcode} from "@/components/catalogue/ean13-barcode";
import Link from "next/link";
import {notFound} from "next/navigation";
import {createServerSupabase} from "@/lib/supabase/server";
import {ProductTikTokEvidence} from "@/components/catalogue/tiktok-visibility";
import type {ShopBrand,ShopProduct} from "../../../../shop-header";
import {AddProduct,BasketLink} from "../../../../basket-controls";
import {ObservedRetail,RecommendedRetail} from "../../../../observed-retail";
import {ProductImage} from "../../../../product-image";
import {sanitizePublicProduct,getOfficialProductMedia} from "@/lib/public-catalogue";
import {brandEditorial} from "@/lib/brand-editorial";
import styles from "../../../../catalogue-design.module.css";
import {storefrontFormat,storefrontName} from "../../../../storefront-products";
import {ProductVisualGallery} from "../../../../product-visual-gallery";
export default async function ProductPage({params}:{params:Promise<{slug:string;id:string}>}){
 const {slug,id}=await params,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{},brand=c.brands?.find(b=>b.slug===slug),rawProducts=c.products??[],raw=rawProducts.find(p=>p.id===id&&p.brand_slug===slug);
 if(!raw||!brand)notFound();
 const p=sanitizePublicProduct(raw);
 const name=storefrontName(p.name,p.ean,p.format),format=storefrontFormat(p.format);
 const media=getOfficialProductMedia(p.ean,p.id),photos=[...new Set(media?.photos??[])].filter(x=>x!==p.image_url);
 const presentationOnly=slug==="mel-uniq"||slug==="mayilor"||p.ean==="8809891184606"||p.ean==="8809968132714";
 const editorial=brandEditorial[slug];
 const isSupplement=["vitalora","bloomster","vk-swiss"].includes(slug);
 const recommended=rawProducts.map(sanitizePublicProduct).filter(x=>x.brand_slug===slug&&x.id!==id&&x.image_url&&x.category!==p.category).filter((x,i,a)=>a.findIndex(y=>y.category===x.category)===i).slice(0,4);
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
 <nav aria-label="Fil d’Ariane" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--catalogue-muted)]"><Link href="/vitrine">Catalogue</Link><span aria-hidden="true">/</span><Link href={"/vitrine/brands/"+slug}>{brand.name}</Link><span aria-hidden="true">/</span><span>Fiche produit</span></nav>
 <section className={styles.productGrid}>
 <ProductVisualGallery productId={p.id} cover={p.image_url} photos={photos} name={name} brand={brand.name} format={format}/>
 <div className={styles.productCopy}><Link href={"/vitrine/brands/"+slug} className={styles.brandTag}>{brand.name}</Link><h1 className={styles.productTitle}>{name}</h1><p className={styles.productSpec}>{[p.category,format].filter(Boolean).join(" · ")}</p><div className="mt-3">
   <AddProduct slug={slug} id={p.id} name={name} ean={p.ean} requestable={p.requestable}/><BasketLink floating/>
   <Link href={"/vitrine/brands/"+slug+"#conditions"} className="block mt-3 underline text-sm font-bold">Conditions d’implantation</Link>
   <p className="mt-2 text-xs leading-5 text-[var(--catalogue-muted)]">{presentationOnly||p.requestable===false?"Disponibilité à confirmer":"Tarifs et disponibilité à confirmer par TR1"}</p>
 </div><RecommendedRetail product={p} detail/><ObservedRetail product={p} detail/>{p.description&&<p className="mt-4 text-sm leading-7 text-[var(--catalogue-muted)]">{p.description}</p>}{p.benefits&&p.benefits!==p.description&&<p className="mt-3 text-sm leading-6 text-[var(--catalogue-muted)]">{p.benefits}</p>}</div></section><section aria-label="Fiche technique" className={styles.productDetails}>{[["Actifs",p.actives],["Utilisation",p.usage_advice],["Composition / INCI",p.inci],["Précautions",p.precautions]].filter(([,v])=>Boolean(v)).map(([label,value])=><details key={label} open={label==="Actifs"||label==="Utilisation"} className="rounded-xl border bg-white p-4"><summary className="cursor-pointer font-semibold">{label}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7">{value}</p></details>)}<div className="rounded-xl border bg-white p-4 text-sm"><strong>Informations professionnelles</strong><div className="mt-3"><Ean13Barcode ean={p.ean}/></div>{p.sku&&<p className="mt-1">Référence : {p.sku}</p>}{p.format&&<p className="mt-1">Format : {p.format}</p>}{p.editorial_source_url&&<a href={p.editorial_source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Consulter la fiche officielle de la marque</a>}{!p.editorial_source_url&&editorial&&<a href={editorial.source} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{editorial.sourceLabel}</a>}{isSupplement&&<p className="mt-2 text-xs leading-5 text-[var(--catalogue-muted)]">Vérifiez les indications d’usage et les précautions sur l’étiquetage de cette référence.</p>}</div></section><ProductTikTokEvidence slug={slug} ean={p.ean}/>{!!recommended.length&&<section className="mt-12"><h2 className="text-xl font-semibold">Compléter votre assortiment</h2><div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{recommended.map(x=><Link key={x.id} href={"/vitrine/brands/"+slug+"/produits/"+encodeURIComponent(x.id)} className="rounded-2xl border bg-white p-3"><div className="aspect-square rounded-xl bg-[var(--catalogue-media)]"><ProductImage src={x.image_url} name={storefrontName(x.name,x.ean,x.format)} format={storefrontFormat(x.format)} className="h-full w-full object-contain p-4"/></div><p className="mt-3 text-sm font-semibold">{storefrontName(x.name,x.ean,x.format)}</p><p className="text-xs text-[var(--catalogue-muted)]">{storefrontFormat(x.format)}</p><RecommendedRetail product={x}/><ObservedRetail product={x}/></Link>)}</div></section>}</div></main>;
}
