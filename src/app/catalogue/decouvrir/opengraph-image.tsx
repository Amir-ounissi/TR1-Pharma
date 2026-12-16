import { ImageResponse } from "next/og";
import { Tr1BrandLogo } from "@/components/brand/tr1-brand-logo";

export const alt = "Catalogue professionnel TR1 PHARMA : produits choisis pour votre officine, accompagnement inclus.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Aperçu affiché quand le lien du catalogue est partagé (WhatsApp, SMS, e-mail, LinkedIn). */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "#0e1d31", color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <Tr1BrandLogo primaryColor="#ffffff" accentColor="#ea7015" width={164} height={96} />
          <div style={{ display: "flex", width: 2, height: 56, background: "rgba(255,255,255,.3)" }} />
          <div style={{ display: "flex", fontSize: 30, fontWeight: 600, color: "#c6cfdb" }}>Catalogue professionnel</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 700, lineHeight: 1.1, letterSpacing: "-0.03em", maxWidth: 1000 }}>
            Des produits choisis pour votre officine, et l’accompagnement avec.
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "#c6cfdb" }}>
            Formation, mise en avant, suivi des ventes. Sans frais pour la pharmacie.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 26, color: "#c6cfdb" }}>
          <div style={{ display: "flex" }}>PACA · Gard · Hérault</div>
          <div style={{ display: "flex", padding: "14px 26px", borderRadius: 8, background: "#ea7015", color: "#0e1d31", fontWeight: 700 }}>Du sell-in au sell-out</div>
        </div>
      </div>
    ),
    size,
  );
}
