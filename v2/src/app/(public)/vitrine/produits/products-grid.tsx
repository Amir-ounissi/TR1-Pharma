"use client";
import Link from "next/link";
import {Heart,Search} from "lucide-react";
import {useMemo,useState} from "react";
import {useFavorites} from "../shop-storage";
import {productHref,type ShopBrand,type ShopProduct} from "../shop-header";
import {normalize} from "../brands/[slug]/brand-product-table";
import {ProductImage} from "../product-image";
import {formatRecommendedRetailPrice} from "@/lib/public-catalogue";
import styles from "../catalogue-design.module.css";
import {ImplantationLink} from "../implantation-link";
import {ObservedRetail} from "../observed-retail";
export function AllProductsGrid({products,brands,initialQuery}:{products:ShopProduct[];brands:ShopBrand[];initialQuery:string}){
 const [query,setQuery]=useState(initialQuery),[brand,setBrand]=useState(""),[category,setCategory]=useState(""),[sort,setSort]=useState("featured"),[onlyFav,setOnlyFav]=useState(false),[limit,setLimit]=useState(24);
 const {ids}=useFavorites();
 const names=useMemo(()=>Object.fromEntries(brands.map(b=>[b.slug,b.name])),[brands]);
 const families=useMemo(()=>Array.from(new Set(products.filter(p=>!brand||p.brand_slug===brand).map(p=>p.category).filter((s):s is string=>Boolean(s)))).sort((a,b)=>a.localeCompare(b,"fr")),[products,brand]);
 const items=useMemo(()=>products.filter(p=>(!brand||p.brand_slug===brand)&&(!category||p.category===category)&&(!onlyFav||ids.includes(p.id))&&normalize([p.name,p.ean,p.sku,p.format,p.category,names[p.brand_slug],p.benefits,p.actives].filter(Boolean).join(" ")).includes(normalize(query.trim()))).sort((a,b)=>sort==="name"?a.name.localeCompare(b.name,"fr"):Number(!a.image_url)-Number(!b.image_url)||Number(a.requestable===false)-Number(b.requestable===false)),[products,brand,category,onlyFav,ids,names,query,sort]);
 return <section className="mt-6"><div className="rounded-2xl border border-[#e2e5e1] bg-white p-4"><div className="grid grid-cols-2 gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr]"><label className="col-span-2 grid min-w-0 gap-1 text-xs font-semibold lg:col-span-1">Recherche<div className="flex items-center gap-2 rounded-xl border px-3"><Search size={17}/><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(24);}} placeholder="Produit, marque, EAN, besoin…" className="min-h-11 min-w-0 flex-1 bg-transparent text-base font-normal outline-none sm:text-sm"/></div></label><label className="grid gap-1 text-xs font-semibold">Marque<select className="min-h-11 w-full min-w-0 rounded-xl border bg-white px-2 text-base sm:text-sm" value={brand} onChange={e=>{setBrand(e.target.value);setCategory("");setLimit(24);}}><option value="">Toutes</option>{brands.map(b=><option key={b.id} value={b.slug}>{b.name}</option>)}</select></label><label className="grid gap-1 text-xs font-semibold">Famille<select className="min-h-11 w-full min-w-0 rounded-xl border bg-white px-2 text-base sm:text-sm" value={category} onChange={e=>{setCategory(e.target.value);setLimit(24);}}><option value="">Toutes</option>{families.map(c=><option key={c}>{c}</option>)}</select></label><label className="grid gap-1 text-xs font-semibold">Trier<select className="min-h-11 w-full min-w-0 rounded-xl border bg-white px-2 text-base sm:text-sm" value={sort} onChange={e=>{setSort(e.target.value);setLimit(24);}}><option value="featured">Notre sélection</option><option value="name">Nom A–Z</option></select></label></div><div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64747c]"><span>{items.length} {items.length===1?"référence":"références"}</span><button type="button" aria-pressed={onlyFav} onClick={()=>{setOnlyFav(x=>!x);setLimit(24);}} className="inline-flex items-center gap-2 rounded-full border px-3 py-2"><Heart size={15} fill={onlyFav?"currentColor":"none"}/> Mes favoris</button></div></div>
  <div className="mt-5"><ShopProductGrid products={items.slice(0,limit)} brandNames={names}/></div>
  {!items.length&&<div className="mt-5 rounded-2xl border bg-white p-8 text-center"><p>Aucune référence trouvée.</p><button type="button" onClick={()=>{setQuery("");setBrand("");setCategory("");setOnlyFav(false);}} className="mt-3 text-sm underline">Réinitialiser</button></div>}
  {items.length>limit&&<button type="button" onClick={()=>setLimit(x=>x+24)} className="mx-auto mt-7 block rounded-full border border-[#253e37] px-8 py-3 text-sm font-semibold">Voir plus de produits ({items.length-limit})</button>}
 </section>;
}

export function ShopProductGrid({products,brandNames}:{products:ShopProduct[];brandNames:Record<string,string>}){
 const {ids,toggle}=useFavorites();
 return <div className={styles.shopProductGrid}>
  {products.map(product=>{
    const href=productHref(product.brand_slug,product.id);
    const brand=brandNames[product.brand_slug]||product.brand_slug;
    const favorite=ids.includes(product.id);
    return <article key={product.id} className={styles.shopProduct}>
      <div className={styles.shopPhoto}>
        <Link href={href} aria-label={"Voir "+product.name} className={styles.shopPhotoLink}>
          <ProductImage src={product.image_url} name={product.name} format={product.format} brand={brand} className={styles.shopPhotoImage}/>
        </Link>
        <button type="button" onClick={()=>toggle(product.id)} aria-pressed={favorite} aria-label={"Favori : "+product.name} className={styles.shopFavorite}><Heart size={17} fill={favorite?"currentColor":"none"} aria-hidden="true"/></button>
      </div>
      <div className={styles.shopProductBody}>
        <p className={styles.brandTag}>{brand}</p>
        <h3 className={styles.shopProductName}><Link href={href}>{product.name}</Link></h3>
        {(product.format||product.category)&&<p className={styles.shopProductFormat}>{product.format||product.category}</p>}
        {product.recommended_retail_ttc!=null&&<p className={styles.shopRetail}><span>Prix de vente conseillé</span><strong>{formatRecommendedRetailPrice(product.recommended_retail_ttc)} <small>TTC</small></strong></p>}
        <ObservedRetail product={product}/>
        <div className={styles.shopProductAction}><ImplantationLink slug={product.brand_slug} productId={product.id}/></div>
      </div>
    </article>;
  })}
 </div>;
}
