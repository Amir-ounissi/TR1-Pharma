/** Public report snapshots, consulted 2026-11-30. No live TikTok API or sales estimates.
 * Counts are provider samples, not exhaustive platform totals. Keep periods immutable.
 * Product associations require an explicit product identification; brand counts never
 * propagate to products. Cumulative video views are not views earned during the period.
 */
export type TikTokVideoEvidence = {
  creator: string;
  url: string;
  description: string;
  reportedViews?: number;
  sponsorship: "Contenu sponsorisé signalé" | "Statut commercial non établi";
  productEans?: string[];
};
export type TikTokVisibilitySnapshot = {
  provider: "Syncly" | "Pozto";
  sourceUrl: string;
  methodologyUrl: string;
  periodStart: string;
  periodEnd: string;
  consultedOn: string;
  geography: string;
  tiktokVideos: number;
  sponsoredVideos?: number;
  scope: string;
  videos: TikTokVideoEvidence[];
  officialProfile?: { url: string; verificationUrl: string };
};
const syncly = {
  provider: "Syncly" as const,
  methodologyUrl: "https://syncly.app/social-index/methodology",
  periodStart: "2026-10-01", periodEnd: "2026-10-31", consultedOn: "2026-11-30",
  geography: "International · audience française non isolée",
  scope: "Vidéos TikTok mentionnant la marque dans le corpus Syncly. Les contenus Instagram et YouTube sont exclus de ces compteurs. Une mention peut concerner plusieurs marques ou produits.",
};
export const tiktokVisibility: Record<string, TikTokVisibilitySnapshot> = {
  "beauty-of-joseon": {
    ...syncly, sourceUrl: "https://syncly.app/social-index/brands/beauty-of-joseon-2026-10",
    tiktokVideos: 1685, sponsoredVideos: 987,
    videos: [
      {creator: "@katyscart", url: "https://www.tiktok.com/@katyscart/video/7701671188728204547", description: "Présentation du contour des yeux Revive Eye Serum au rétinal.", reportedViews: 4500000, sponsorship: "Contenu sponsorisé signalé", productEans: ["8809738316146"]},
      {creator: "@nextstopwitheden", url: "https://www.tiktok.com/@nextstopwitheden/video/7698895080572210463", description: "Mention du solaire Relief Sun Aqua-Fresh : Rice + B5.", reportedViews: 26000, sponsorship: "Statut commercial non établi", productEans: ["8809968130277"]},
    ],
  },
  medicube: {
    ...syncly, sourceUrl: "https://syncly.app/social-index/brands/medicube-2026-10",
    tiktokVideos: 6232, sponsoredVideos: 4268,
    videos: [{creator: "@kaydabosse", url: "https://www.tiktok.com/@kaydabosse/video/7693273932794793247", description: "Routine comprenant Zero Pore Pads et PDRN Pink Peptide Serum.", reportedViews: 29900000, sponsorship: "Statut commercial non établi"}],
  },
  cosrx: {
    ...syncly, sourceUrl: "https://syncly.app/social-index/brands/cosrx-2026-10",
    tiktokVideos: 1160, sponsoredVideos: 647,
    videos: [{creator: "@sasainseoul", url: "https://www.tiktok.com/@sasainseoul/video/7699768160588762388", description: "Présentation d’une routine en quatre étapes autour des points noirs.", reportedViews: 1900000, sponsorship: "Statut commercial non établi"}],
  },
  "dr-althea": {
    ...syncly, sourceUrl: "https://syncly.app/social-index/brands/dr-althea-2026-10",
    tiktokVideos: 1127, sponsoredVideos: 377,
    videos: [{creator: "@dr.althea_ar", url: "https://www.tiktok.com/@dr.althea_ar/video/7699399003267517703", description: "Présentation de l’univers de la marque avec Jang Wonyoung.", reportedViews: 3400000, sponsorship: "Statut commercial non établi"}],
  },
  biodance: {
    provider: "Pozto", sourceUrl: "https://pozto.co/brands/biodance", methodologyUrl: "https://pozto.co/brands/biodance",
    periodStart: "2026-10-29", periodEnd: "2026-11-28", consultedOn: "2026-11-30",
    geography: "Zone géographique non précisée par la source",
    tiktokVideos: 24,
    scope: "Échantillon Pozto : 24 vidéos TikTok dont la légende cite la marque ou un de ses produits. Les autres réseaux sont exclus de ce compteur. Période et méthode différentes des rapports Syncly : ces volumes ne constituent pas un classement entre marques.",
    officialProfile: {url: "https://www.tiktok.com/@biodance_global", verificationUrl: "https://biodance.com/"},
    videos: [
      {creator: "@mysistersskin", url: "https://www.tiktok.com/@mysistersskin/video/7707702905754733838", description: "Vidéo citant Biodance dans sa légende ; référence exacte non confirmée.", reportedViews: 593900, sponsorship: "Statut commercial non établi"},
      {creator: "@sunis.beauty.musings", url: "https://www.tiktok.com/@sunis.beauty.musings/video/7710660148934495518", description: "Vidéo citant Biodance dans sa légende ; référence exacte non confirmée.", reportedViews: 14200, sponsorship: "Statut commercial non établi"},
    ],
  },
};
export function productTikTokEvidence(slug: string, ean: string | null) {
  const snapshot = tiktokVisibility[slug];
  if (!snapshot || !ean) return [];
  return snapshot.videos.filter(video => video.productEans?.includes(ean));
}
