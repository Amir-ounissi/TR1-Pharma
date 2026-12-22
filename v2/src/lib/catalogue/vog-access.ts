import "server-only";
import {getViewer} from "@/lib/auth";
import {createServerSupabase} from "@/lib/supabase/server";
import {cache} from "react";

// Le contrôle est répété pour chaque document, fiche ou grille. Aucune
// autorisation n’est héritée d'un paramètre, d’un lien expiré ou du navigateur.
export const vogAccess = cache(async (token?:string) => {
  if (token !== undefined) {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const db = await createServerSupabase();
    if (!db) return null;
    const {data:state,error} = await db.rpc("catalogue_invitation_status",{p_token:token});
    if (error || (state !== "invited" && state !== "activated")) return null;
    const {data:catalogue,error:failed} = await db.rpc("catalogue_link_data",{p_token:token});
    if (failed || !catalogue?.pharmacy || !Array.isArray(catalogue.brands)) return null;
    const base="/vitrine/prive/"+token+"/vog-protect";
    return {priced:true, base, documents:base+"/documents", back:"/vitrine/prive/"+token+"#marques"};
  }

  const viewer = await getViewer();
  let priced = viewer?.role === "owner";
  if (viewer?.role === "pharmacy") {
    const {data,error} = await viewer.db.from("pharmacy_memberships")
      .select("pharmacy_id").eq("user_id",viewer.user.id).eq("active",true).limit(1);
    priced = !error && !!data?.length;
  }
  return {priced,base:"/vitrine/vog-protect",documents:"/documents",back:"/vitrine#marques"};
});

export const vogPdfs = {
  illustrated: "vog-protect-catalogue-illustre-decembre-2026.pdf",
  text: "vog-protect-bareme-ht-decembre-2026.pdf",
} as const;
