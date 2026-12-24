import Link from "next/link";
import {orderDirectory} from "./directory";
import {Checkout} from "./checkout";
import styles from "../catalogue-design.module.css";
import ui from "../order.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Mon panier officine | TR1 PHARMA",robots:{index:false,follow:false}};
export default async function Basket(){
 const source=await orderDirectory();
 return <main id="contenu" className={styles.page}><div className={ui.checkout}>
  <Link href="/vitrine/officines" className="inline-flex min-h-11 items-center text-sm font-bold">← Marques et implantations</Link>
  {source?<Checkout products={source.items}/>:<p role="alert" className={ui.error}>Le catalogue est momentanément indisponible. Votre sélection est conservée. <a href="/vitrine/panier">Réessayer</a></p>}
 </div></main>;
}
