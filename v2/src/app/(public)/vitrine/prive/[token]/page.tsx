import {sanitizePublicProduct} from "@/lib/public-catalogue";
import {createHash} from "node:crypto";
import {transmitRestrictedRequest} from "./restricted-request-action";
import {z} from "zod";
import {catalogueFreightGroups} from "@/lib/catalogue/officine-freight.server";
import type {Metadata} from "next";
import Link from "next/link";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {publicCatalogueUrl} from "@/lib/public-catalogue-links";
import {createServerSupabase} from "@/lib/supabase/server";
import {PublicCatalogueClient,type PublicCatalogueData} from "@/components/catalogue/public-catalogue";
import {SupplierEstimates,type SupplierEstimate} from "@/components/catalogue/supplier-estimates";
import {InvitationLogin} from "@/components/auth/invitation-login";
import {RestrictedCommercialPresentation,type RestrictedPresentationData} from "@/components/catalogue/restricted-commercial-presentation";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Catalogue professionnel privé | TR1 PHARMA",robots:{index:false,follow:false,nocache:true},referrer:"no-referrer"};
export default async function PrivateCatalogue({params,searchParams}:{params:Promise<{token:string}>;searchParams:Promise<{erreur?:string;devis?:string}>}){
 const {token}=await params;const qs=await searchParams;
 const valid=/^[a-f0-9]{64}$/.test(token);
 if(valid&&(await headers()).get("host")==="catalogue.tr1pharma.com"){
   const target=new URL("/vitrine/prive/"+token,publicCatalogueUrl);
   if(typeof qs.erreur==="string")target.searchParams.set("erreur",qs.erreur);
   if(typeof qs.devis==="string")target.searchParams.set("devis",qs.devis);
   redirect(target.href);
 }
 const db=await createServerSupabase();if(!db)throw new Error("Catalogue indisponible.");
 const [result,state,auth]=await Promise.all([valid?db.rpc("catalogue_link_data",{p_token:token}):Promise.resolve({data:null,error:null}),valid?db.rpc("catalogue_invitation_status",{p_token:token}):Promise.resolve({data:null,error:null}),db.auth.getUser()]);
 if(result.error||state.error)throw new Error("Impossible de charger le catalogue privé.");
 const freight=catalogueFreightGroups();
 const user=auth.data.user,activated=state.data==="activated";
 if(state.data==="login_required")return <main className="mx-auto max-w-xl px-5 py-16"><h1 className="text-3xl font-bold">Retrouvez votre catalogue privé</h1><p className="mt-3 text-sm text-[#69717d]">Votre invitation a été activée. Ce même lien reste valable : connectez-vous pour retrouver vos tarifs et votre espace officine.</p>{qs.erreur&&<p className="mt-3 text-sm text-red-800">Connexion échouée. Demandez un nouveau lien de connexion.</p>}<InvitationLogin token={token} signedIn={!!user}/></main>;
 const data=result.data as ((PublicCatalogueData&{pharmacy:{name:string;city:string|null};expires_at:string})|RestrictedPresentationData)|null;
 if(!data||state.data==="legacy")return <main className="mx-auto max-w-xl px-5 py-16"><h1 className="text-2xl font-bold">Ce lien n’est plus disponible</h1><p className="mt-3 text-sm">Demandez un nouveau lien à votre interlocuteur TR1.</p><Link href="/vitrine#contact" className="mt-5 inline-block rounded-lg bg-[#142941] px-4 py-3 text-sm font-bold text-white">Contacter TR1</Link></main>;
 if("mode" in data){
   if(data.mode!=="presentation_without_korean_terms")throw new Error("Mode de présentation indisponible.");
   // Use only the catalogue’s public projection to enrich imagery and show non-orderable ranges.
   const publicResult=await db.rpc("public_catalogue_data");
   const projection=publicResult.data as {products?:unknown[]}|null;
   const storageKey="tr1-basket-v1:"+createHash("sha256").update("tr1-draft:"+token).digest("hex");
   const requestAction=/^[a-f0-9]{64}$/.test(process.env.TR1_RESTRICTED_REQUEST_KEY??"")?transmitRestrictedRequest.bind(null,token):undefined;
   return <><a href={"/vitrine/prive/"+token+"/vog-protect"} className="mx-auto flex min-h-11 max-w-7xl items-center px-5 text-sm font-bold text-[#254237] underline" referrerPolicy="no-referrer">Vog Protect · Produits et barème HT</a><RestrictedCommercialPresentation data={data} freight={freight} publicProducts={Array.isArray(projection?.products)?projection.products:[]}
     storageKey={storageKey} requestAction={requestAction}/></>;
 }
 const estimateResult=await db.rpc("invitation_supplier_estimates",{p_token:token});
 if(estimateResult.error)throw new Error("Impossible de charger les devis indicatifs.");
 const estimates=(estimateResult.data??[]) as SupplierEstimate[];
 const allowed=user?.email?(activated?true:(await db.rpc("catalogue_invitation_email_allowed",{p_token:token,p_email:user.email})).data===true):false;
 const saved=allowed?await db.rpc("invitation_public_selection",{p_token:token}):{data:null,error:null};
 const restoration=z.object({items:z.array(z.object({product_id:z.uuid(),quantity:z.number().int().min(1).max(5000).nullable()})).max(100),unavailable:z.number().int().min(0).max(100)}).safeParse(saved.data);
 const enrichProduct=(p:PublicCatalogueData["products"][number])=>{
   const media=sanitizePublicProduct(p);
   return {...p,image_url:media.image_url,retail_ttc:media.recommended_retail_ttc,observed_retail:media.observed_retail};
 };
 const illustratedProducts=data.products.map(enrichProduct);
 const illustratedPreview=data.price_preview?.map(enrichProduct);
 return <main id="contenu" className="mx-auto max-w-7xl px-4 py-6 sm:px-7"><div className="mb-3 flex flex-wrap justify-between gap-3"><p className="text-xs font-semibold text-[#69717d]">{activated?"Compte officine activé":"Accès privé · Valable jusqu’au "+new Date(data.expires_at).toLocaleDateString("fr-FR")}</p>{activated&&<Link href="/catalogue" className="text-sm font-bold underline">Mon espace officine</Link>}</div><PublicCatalogueClient key={token} legacyCartKey={"tr1-basket-v1:"+createHash("sha256").update("tr1-draft:"+token).digest("hex")} freight={freight} data={{brands:data.brands,products:illustratedProducts,price_preview:illustratedPreview}} error={qs.erreur??""} token={token} pharmacy={data.pharmacy} authEmail={allowed?user?.email??null:null} activated={activated} signedIn={!!user} savedSelection={restoration.success?restoration.data.items:null} unavailableSelectionCount={restoration.success?restoration.data.unavailable:0} selectionUnavailable={!!saved.error}/>{estimates.length>0&&<SupplierEstimates estimates={estimates} token={token} email={allowed?user?.email??"":""} result={qs.devis??""}/>}</main>;
}
