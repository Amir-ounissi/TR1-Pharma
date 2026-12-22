"use client";
import {useState} from "react";
import {ProductImage} from "./product-image";
import styles from "./catalogue-design.module.css";

export function ProductVisualGallery({cover,photos,name,brand,format,productId}:{
 productId?:string; cover:string|null; photos:string[]; name:string; brand:string; format:string|null;
}) {
 const images=[...new Set([cover,...photos].filter((src):src is string=>Boolean(src)))];
 const [selected,setSelected]=useState(0);
 return <section className={styles.productMedia} aria-label="Visuels du produit">
  <div className={styles.mainPhoto}>
   <ProductImage productId={productId} key={images[selected]??"placeholder"} src={images[selected]??null} name={name} brand={brand} format={format} className="h-full w-full object-contain"/>
  </div>
  {images.length>1&&<div className={styles.thumbs} aria-label="Choisir le visuel du produit">
   {images.map((src,i)=><button type="button" className={styles.thumb} aria-label={"Afficher la photo "+(i+1)+" sur "+images.length} aria-pressed={i===selected} key={src} onClick={()=>setSelected(i)}>
    <ProductImage src={src} name={"Miniature "+(i+1)} className="h-full w-full object-contain"/>
   </button>)}
  </div>}
 </section>;
}
