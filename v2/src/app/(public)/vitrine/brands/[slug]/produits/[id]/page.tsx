import Link from "next/link";
import {notFound} from "next/navigation";
import {createServerSupabase} from "@/lib/supabase/server";
import {ProductTikTokEvidence} from "@/components/catalogue/tiktok-visibility";
import type {ShopBrand,ShopProduct} from "../../../../shop-header";
import {ImplantationLink} from "../../../../implantation-link";
import {ObservedRetail} from "../../../../observed-retail";
import {ProductImage} from "../../../../product-image";
import {sanitizePublicProduct,formatRecommendedRetailPrice,getOfficialProductMedia} from "@/lib/public-catalogue";
import {brandEditorial} from "@/lib/brand-editorial";
import styles from "../../../../catalogue-design.module.css";
import {ProductVisualGallery} from "../../../../product-visual-gallery";
export default async function ProductPage({params}:{params:Promise<{slug:string;id:string}>}){
 const {slug,id}=await params,db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const {data,error}=await db.rpc("public_catalogue_data");if(error)throw new Error("Catalogue indisponible.");
 const c=(data as {brands?:ShopBrand[];products?:ShopProduct[]}|null)??{},brand=c.brands?.find(b=>b.slug===slug),rawProducts=c.products??[],raw=rawProducts.find(p=>p.id===id&&p.brand_slug===slug);
 if(!raw||!brand)notFound();
 const p=sanitizePublicProduct(raw);
 const media=getOfficialProductMedia(p.ean,p.id),photos=[...new Set(media?.photos??[])].filter(x=>x!==p.image_url);
 const presentationOnly=slug==="mel-uniq"||slug==="mayilor";
 const editorial=brandEditorial[slug];
 const isSupplement=["vitalora","bloomster","vk-swiss"].includes(slug);
 const recommended=rawProducts.map(sanitizePublicProduct).filter(x=>x.brand_slug===slug&&x.id!==id&&x.image_url&&x.category!==p.category).filter((x,i,a)=>a.findIndex(y=>y.category===x.category)===i).slice(0,4);
 return <main id="contenu" className={styles.page}><div className={styles.shell}>
 <nav aria-label="Fil d’Ariane" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-[#52675a]"><Link href="/vitrine">Catalogue</Link><span aria-hidden="true">/</span><Link href={"/vitrine/brands/"+slug}>{brand.name}</Link><span aria-hidden="true">/</span><span>Fiche produit</span></nav>
 <section className={styles.productGrid}>
 <ProductVisualGallery cover={p.image_url} photos={photos} name={p.name} brand={brand.name} format={p.format}/>
 <div className={styles.productCopy}><Link href={"/vitrine/brands/"+slug} className={styles.brandTag}>{brand.name}</Link><h1 className={styles.productTitle}>{p.name}</h1><p className={styles.productSpec}>{[p.category,p.format].filter(Boolean).join(" · ")}</p><div className="mt-3">
   <ImplantationLink slug={slug} productId={p.id} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#254638] px-4 py-2 text-center text-sm font-bold text-white hover:bg-[#345847] sm:w-auto"/>
   <p className="mt-2 text-xs leading-5 text-[#52675a]">{presentationOnly||p.requestable===false?"Disponibilité professionnelle à confirmer avec TR1.":"Sans engagement. Cette référence sera jointe à votre demande."}</p>
 </div>{p.recommended_retail_ttc!=null&&<p className={styles.retail}><span>Prix de vente conseillé</span><strong>{formatRecommendedRetailPrice(p.recommended_retail_ttc)} TTC</strong></p>}<ObservedRetail product={p} detail/>{p.description&&<p className="mt-4 text-sm leading-7 text-[#43574f]">{p.description}</p>}{p.benefits&&p.benefits!==p.description&&<p className="mt-3 text-sm leading-6 text-[#43574f]">{p.benefits}</p>}</div></section><section aria-label="Fiche technique" className={styles.productDetails}>{[["Actifs",p.actives],["Utilisation",p.usage_advice],["Composition / INCI",p.inci],["Précautions",p.precautions]].filter(([,v])=>Boolean(v)).map(([label,value])=><details key={label} open={label==="Actifs"||label==="Utilisation"} className="rounded-xl border bg-white p-4"><summary className="cursor-pointer font-semibold">{label}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7">{value}</p></details>)}<div className="rounded-xl border bg-white p-4 text-sm"><strong>Informations professionnelles</strong><p className="mt-2">EAN : {p.ean||"Non renseigné"}</p>{p.sku&&<p className="mt-1">Référence : {p.sku}</p>}{p.format&&<p className="mt-1">Format : {p.format}</p>}{p.editorial_source_url&&<a href={p.editorial_source_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Consulter la fiche officielle de la marque</a>}{!p.editorial_source_url&&editorial&&<a href={editorial.source} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{editorial.sourceLabel}</a>}{isSupplement&&<p className="mt-2 text-xs leading-5 text-[#52645a]">Vérifiez les indications d’usage et les précautions sur l’étiquetage de cette référence.</p>}</div></section><ProductTikTokEvidence slug={slug} ean={p.ean}/>{!!recommended.length&&<section className="mt-12"><h2 className="text-xl font-semibold">Compléter votre assortiment</h2><div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{recommended.map(x=><Link key={x.id} href={"/vitrine/brands/"+slug+"/produits/"+encodeURIComponent(x.id)} className="rounded-2xl border bg-white p-3"><div className="aspect-square rounded-xl bg-[#f5f3ef]"><ProductImage src={x.image_url} name={x.name} format={x.format} className="h-full w-full object-contain p-4"/></div><p className="mt-3 text-sm font-semibold">{x.name}</p><p className="text-xs text-[#64747c]">{x.format}</p>{x.recommended_retail_ttc!=null&&<p className="mt-2 text-xs font-semibold text-[#253e37]">{formatRecommendedRetailPrice(x.recommended_retail_ttc)} TTC</p>}<ObservedRetail product={x}/></Link>)}</div></section>}</div></main>;
}
