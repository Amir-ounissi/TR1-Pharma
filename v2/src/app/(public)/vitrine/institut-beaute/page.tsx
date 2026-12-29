import type {Metadata} from "next";
import {createHash,timingSafeEqual} from "node:crypto";
import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {createServerSupabase} from "@/lib/supabase/server";
import styles from "../catalogue-design.module.css";

export const metadata:Metadata={
 title:"Sélection institut de beauté | TR1 PHARMA",
 description:"Sélection cosmétique destinée aux instituts : soins du visage, K-beauty, corps, autobronzants et soins capillaires.",
 robots:{index:false,follow:false},referrer:"no-referrer"
};
export const dynamic="force-dynamic";
type Product={id:string;ean:string|null;brand_name:string;name:string;format:string|null;image_url:string|null;category:string|null;benefits:string|null;usage_advice:string|null;inci:string|null;precautions:string|null};
const selections=[
  {
    "key": "masques",
    "label": "Masques hydrogel",
    "blurb": "Pour enrichir l’expérience soin et proposer un geste beauté à prolonger à domicile.",
    "eans": [
      "8809937361718",
      "8809937361725",
      "8809891184583",
      "8809891184569"
    ]
  },
  {
    "key": "visage",
    "label": "Routines visage coréennes",
    "blurb": "Nettoyants, sérums et crèmes faciles à intégrer dans un assortiment de revente.",
    "eans": [
      "8809738314678",
      "8809657114960",
      "8809782555508",
      "8809447256221",
      "8809447256795",
      "8809576260618",
      "8809416470009",
      "8809937361206",
      "8800256114665",
      "8800289467714"
    ]
  },
  {
    "key": "eclat",
    "label": "Éclat & uniformité du teint",
    "blurb": "Le rituel visage Mel’Uniq, pensé pour les peaux riches en mélanine.",
    "eans": [
      "3770038951304",
      "3770038951410",
      "3770038951427",
      "3770038951441"
    ]
  },
  {
    "key": "corps",
    "label": "Corps, brumes & coffrets",
    "blurb": "Des produits sensoriels à proposer en fin de rendez-vous ou en cadeau.",
    "eans": [
      "3770032468310",
      "3770032468457",
      "3770032468327",
      "3770032468358",
      "3770032468372",
      "3770032468426",
      "3770032468501"
    ]
  },
  {
    "key": "bronzage",
    "label": "Autobronzants & accessoires",
    "blurb": "Une sélection pour les clientes qui souhaitent un effet hâlé sans exposition solaire.",
    "eans": [
      "3770032468020",
      "3770032468082",
      "3770032468006",
      "3770032468013",
      "3770032468037"
    ]
  },
  {
    "key": "capillaire",
    "label": "En complément : cheveux texturés",
    "blurb": "À envisager si l’institut dispose d’un espace beauté capillaire.",
    "eans": [
      "3770038810014",
      "3770038810021",
      "3770038810007",
      "3770038810069"
    ]
  }
] as const;
function safeImage(url:string|null):string|null{
 if(!url)return null;
 try{const u=new URL(url);return u.protocol==="https:"?u.toString():null;}catch{return null;}
}
function validAccess(value:unknown):boolean{
 const expected=process.env.TR1_INSTITUT_SHARE_HASH??"";
 if(typeof value!=="string"||! /^[0-9a-f]{64}$/.test(value)||! /^[0-9a-f]{64}$/.test(expected))return false;
 const hash=createHash("sha256").update(value).digest();
 return timingSafeEqual(hash,Buffer.from(expected,"hex"));
}
const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
export default async function InstitutBeaute({searchParams}:{searchParams:Promise<{acces?:string}>}){
 const {acces}=await searchParams;
 const db=await createServerSupabase();
 const result=db?await db.rpc("public_catalogue_data"):null;
 const data=result?.data as {products?:Product[]}|null;
 if(result?.error||!Array.isArray(data?.products))return <main id="contenu" className={styles.page}><div className={styles.shell}><h1 className={styles.sectionTitle}>Sélection momentanément indisponible</h1><p className="mt-4">Merci de réessayer ou de contacter TR1 PHARMA.</p></div></main>;
 const byEan=new Map(data.products.filter(p=>p.ean).map(p=>[p.ean!,p]));
 const groups=selections.map(s=>({...s,products:s.eans.map(ean=>byEan.get(ean)).filter((p):p is Product=>Boolean(p))})).filter(s=>s.products.length);
 const total=groups.reduce((n,g)=>n+g.products.length,0);
 const allowed=validAccess(acces);
 const internalToken=process.env.TR1_INSTITUT_PRICE_SERVER_TOKEN;
 const priceResult=allowed&&internalToken&&db?await db.rpc("sales_catalogue_data",{p_token:internalToken}):null;
 const grant=priceResult?.error?null:priceResult?.data as {rates?:{id:string;price_ht:number|string|null}[];expires_at?:string}|null|undefined;
 const unlocked=allowed&&Array.isArray(grant?.rates)&&Boolean(grant?.expires_at)&&Date.parse(grant!.expires_at!)>Date.now();
 const selectedIds=new Set(groups.flatMap(g=>g.products.map(p=>p.id)));
 // The internal token and all rates outside this curated selection stay on the server.
 const priceById=new Map<string,number>();
 if(unlocked)for(const r of grant!.rates!){const amount=Number(r.price_ht);if(selectedIds.has(r.id)&&Number.isFinite(amount)&&amount>0)priceById.set(r.id,amount);}
 const showPrices=unlocked&&priceById.size>0;
 return <main id="contenu" className={styles.page+" min-h-screen"}>
 <div className={styles.shell}>
 <section className="overflow-hidden rounded-[26px] border border-[var(--catalogue-line)] bg-white p-6 sm:p-10">
  <p className={styles.brandTag}>TR1 PHARMA · Sélection professionnelle</p>
  <h1 className={styles.brandMastheadTitle+" mt-2"}>Votre institut, vos rituels beauté.</h1>
  <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--catalogue-muted)] sm:text-base">Une sélection pensée pour les instituts de beauté : soins complémentaires à proposer à vos clientes, routines à prolonger à domicile et produits sensoriels à revendre. Choisissez les univers qui correspondent à votre activité.</p>
  <div className="mt-5 flex flex-wrap gap-2"><span className={styles.category}>{total} références sélectionnées</span><span className={styles.category}>{groups.length} univers</span><span className={styles.category}>{showPrices?"Tarifs professionnels HT indicatifs":"Tarifs professionnels sur demande"}</span></div>
  {showPrices&&<p className="mt-3 text-xs leading-5 text-[var(--catalogue-muted)]">Accès tarifs réservé au destinataire du lien, jusqu’au {new Date(grant!.expires_at!).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})}. Prix HT indicatifs par unité ou format affiché, conditions spécifiques à l’institut, quantités et livraison à confirmer sur devis.</p>}
  {acces&&!showPrices&&<p className="mt-3 text-sm text-[var(--catalogue-muted)]">L’accès tarifaire n’est pas disponible ou a expiré. Contactez TR1 PHARMA.</p>}
 </section>
 <nav className="mt-5 flex flex-wrap gap-2" aria-label="Univers de la sélection">{groups.map(g=><a href={"#"+g.key} className={styles.category} key={g.key}>{g.label}</a>)}</nav>
 {groups.map(g=><section key={g.key} id={g.key} className={styles.sectionAnchor+" mt-9"}>
   <p className={styles.brandTag}>{g.products.length} références</p><h2 className={styles.sectionTitle+" mt-2"}>{g.label}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--catalogue-muted)]">{g.blurb}</p>
   <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
   {g.products.map(p=>{const img=safeImage(p.image_url);const price=priceById.get(p.id);const pvc=showPrices?sanitizePublicProduct(p).recommended_retail_ttc:null;return <article key={p.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--catalogue-line)] bg-white">
    <div className="relative aspect-square bg-[var(--catalogue-media)] p-3">{img?<img src={img} alt={p.name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-contain"/>:<div className="flex h-full items-center justify-center p-2 text-center text-xs text-[var(--catalogue-muted)]">Visuel à confirmer</div>}</div>
    <div className="flex flex-1 flex-col p-3 sm:p-4"><p className={styles.brandTag}>{p.brand_name}</p><h3 className="mt-1 break-words text-sm font-bold leading-5 text-[var(--catalogue-ink)] sm:text-base">{p.name}</h3>{p.format&&<p className="mt-1 text-xs leading-5 text-[var(--catalogue-muted)]">{p.format}</p>}
      {g.key==="masques"&&<p className="mt-1 text-[11px] leading-4 text-[var(--catalogue-muted)]">Visuel gamme : vente à l’unité selon le format indiqué.</p>}
      {showPrices&&<div className="mt-3 rounded-xl bg-[var(--catalogue-surface)] px-3 py-2"><p className="text-[11px] font-semibold text-[var(--catalogue-muted)]">Tarif professionnel indicatif</p><p className="text-lg font-extrabold text-[var(--catalogue-ink)]">{price!==undefined?euro.format(price)+" HT":"Sur devis"}</p>{pvc!==null&&pvc>0&&<p className="mt-1 text-xs text-[var(--catalogue-muted)]">PVC conseillé : {euro.format(pvc)} TTC</p>}</div>}
      <details className="mt-3 border-t border-[var(--catalogue-line)] pt-3 text-xs leading-5"><summary className="cursor-pointer font-bold text-[var(--catalogue-link)]">Fiche produit</summary><div className="mt-2 space-y-3 break-words">
       {p.ean&&<p>EAN : {p.ean}</p>}{p.benefits&&<p><strong>Présentation :</strong> {p.benefits}</p>}{p.usage_advice&&<p><strong>Utilisation :</strong> {p.usage_advice}</p>}{p.inci&&<p><strong>Composition déclarée :</strong> {p.inci}</p>}{p.precautions&&<p><strong>Précautions :</strong> {p.precautions}</p>}
       <p>Pour un usage en cabine, confirmer les indications, la notice et le lot du fabricant. Les informations manquantes sont à confirmer.</p>
      </div></details>
    </div>
   </article>})}</div>
 </section>)}
 <section className="mt-10 rounded-[26px] border border-[var(--catalogue-line)] bg-white p-6 sm:p-8">
  <h2 className={styles.sectionTitle}>Composons votre assortiment</h2><p className="mt-3 text-sm leading-6 text-[var(--catalogue-muted)]">Indiquez les références qui vous intéressent et les prestations de votre institut. TR1 PHARMA étudiera les conditions professionnelles, les quantités, la disponibilité et la possibilité de référencement pour votre activité. La présentation de ces gammes n'est pas une offre ferme ni une commande.</p>
  <a className={styles.primary+" mt-5 inline-flex"} href="mailto:contact@tr1pharma.com?subject=Catalogue%20institut%20de%20beaut%C3%A9">Demander une proposition</a>
 </section>
 </div></main>;
}
