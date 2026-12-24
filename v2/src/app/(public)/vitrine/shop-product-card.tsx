"use client";
import type {ReactNode} from "react";
import Link from "next/link";
import {Heart} from "lucide-react";
import {AddProduct} from "./basket-controls";
import {productHref} from "./shop-header";
import {ProductImage} from "./product-image";
import {ObservedRetail,RecommendedRetail} from "./observed-retail";

import {storefrontFormat,storefrontName,storefrontNeed} from "./storefront-products";
import type {CatalogueProduct} from "./brands/[slug]/brand-product-table";
import styles from "./catalogue-design.module.css";

export function ShopProductCard({product,slug,brand,eyebrow,showNeed=false,favorite,onToggle,children}:{product:CatalogueProduct;slug:string;brand:string;eyebrow?:string|null;showNeed?:boolean;favorite:boolean;onToggle:()=>void;children?:ReactNode}){
 const href=productHref(slug,product.id);
 const name=storefrontName(product.name,product.ean,product.format);
 const format=storefrontFormat(product.format);
 const need=showNeed?storefrontNeed({...product,brand_slug:slug}):undefined;
 return <article className={styles.shopProduct} data-storefront-brand={slug}>
  <div className={styles.shopPhoto}>
   <Link href={href} aria-label={"Voir "+name} className={styles.shopPhotoLink}>
    <ProductImage productId={product.id} src={product.image_url} name={name} format={format} brand={brand} className={styles.shopPhotoImage}/>
   </Link>
   <button type="button" onClick={onToggle} aria-pressed={favorite} aria-label={"Favori : "+name} className={styles.shopFavorite}><Heart size={17} fill={favorite?"currentColor":"none"} aria-hidden="true"/></button>
  </div>
  <div className={styles.shopProductBody}>
   <p className={styles.shopCardEyebrow}><span>{eyebrow||brand}</span>{need&&<span className={styles.shopNeed}>{need}</span>}</p>
   <h3 className={styles.shopProductName}><Link href={href} title={name}>{name}</Link></h3>
   {format&&<p className={styles.shopProductFormat}>{format}</p>}
   {(product.recommended_retail_ttc||product.observed_retail)?<div className={styles.shopCardPrice}><RecommendedRetail product={product}/><ObservedRetail product={product}/></div>:null}
   {children}
   <div className={styles.shopProductAction}><Link href={href} className={styles.shopCardCta} aria-label={"Voir la fiche de "+name}>Voir la fiche</Link><AddProduct id={product.id} name={name} ean={product.ean} requestable={product.requestable} slug={slug}/></div>
  </div>
 </article>;
}
