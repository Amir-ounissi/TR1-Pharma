import Link from "next/link";
import Image from "next/image";
import {ArrowRight} from "lucide-react";
import styles from "../catalogue-design.module.css";
import {vogHref,vogImages,vogProducts} from "./catalogue-data";

export function VogBrandCard(){
 return <Link href={vogHref} aria-label="Voir la gamme Vog Protect" className={styles.brandCard+" group"}>
  <div className={styles.brandPicture+" grid grid-cols-2 items-center gap-2 bg-[var(--catalogue-media)] p-3 sm:p-5"}>
   <Image unoptimized src={vogImages+"/3667373008681.webp"} alt="" width={330} height={330} className="mx-auto max-h-full min-h-0 w-full max-w-[148px] object-contain mix-blend-multiply"/>
   <Image unoptimized src={vogImages+"/3667373011674.webp"} alt="" width={330} height={330} className="mx-auto max-h-full min-h-0 w-full max-w-[148px] object-contain mix-blend-multiply"/>
  </div>
  <div className={styles.brandCardCopy}>
   <p className={styles.brandTag}>Grossiste · Fournitures</p>
   <h3 className={styles.brandName}>Vog Protect</h3>
   <p className={styles.brandDescription}>Matériel, consommables et parapharmacie.</p>
   <div className="mb-2 mt-3 border-t border-[var(--catalogue-line)] pt-2 text-[11px] leading-5 text-[var(--catalogue-muted)]">Commande et barème HT dans votre espace professionnel. Conditionnements selon les articles.</div>
   <span className={styles.brandMeta}><span>{vogProducts.length} références</span><span className="flex items-center gap-1 text-[10px] sm:text-xs">Voir la gamme <ArrowRight size={13} className="shrink-0" aria-hidden="true"/></span></span>
  </div>
 </Link>;
}
