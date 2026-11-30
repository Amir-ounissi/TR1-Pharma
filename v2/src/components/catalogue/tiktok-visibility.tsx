import {productTikTokEvidence, tiktokVisibility} from "@/lib/tiktok-visibility";

const number = (value: number) => new Intl.NumberFormat("fr-FR").format(value);
const date = (value: string) => new Intl.DateTimeFormat("fr-FR", {day: "numeric", month: "long", year: "numeric", timeZone: "UTC"}).format(new Date(value + "T00:00:00Z"));
const linkStyle = "inline-flex min-h-11 items-center rounded-lg border border-[#cbd6d7] px-3 py-2 text-sm font-bold text-[#254b5e] hover:bg-[#edf3f0] focus-visible:outline-2 focus-visible:outline-offset-2";

export function TikTokVisibility({slug, brandName}: {slug: string; brandName: string}) {
  const snapshot = tiktokVisibility[slug];
  if (!snapshot) return null;
  const sponsoredShare = snapshot.sponsoredVideos === undefined ? null : snapshot.sponsoredVideos / snapshot.tiktokVideos * 100;
  return <section id="visibilite-tiktok" aria-labelledby="tiktok-title" className="mt-6 rounded-2xl border border-[#dce4df] bg-white p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-sm font-bold uppercase tracking-wider text-[#a66a43]">Notoriété de la marque</p><h2 id="tiktok-title" className="mt-1 text-2xl font-semibold">Visibilité sur TikTok</h2></div>
      <span className="rounded-full bg-[#edf3f0] px-3 py-2 text-sm font-semibold text-[#31576a]">Relevé documenté · {snapshot.provider}</span>
    </div>
    <p className="mt-3 text-base leading-6 text-[#526a76]">Des repères pour découvrir les contenus autour de {brandName} et préparer le conseil au comptoir.</p>
    <p className="mt-2 text-sm leading-6 text-[#526a76]">Publications du {date(snapshot.periodStart)} au {date(snapshot.periodEnd)} · {snapshot.geography}</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl bg-[#f1f4f0] p-4"><p className="text-3xl font-bold text-[#142941]">{number(snapshot.tiktokVideos)}</p><p className="mt-1 text-sm text-[#526a76]">Vidéos TikTok identifiées par {snapshot.provider}</p></div>
      {sponsoredShare !== null ? <div className="rounded-xl bg-[#f1f4f0] p-4"><p className="text-3xl font-bold text-[#142941]">{sponsoredShare.toLocaleString("fr-FR", {maximumFractionDigits: 1})} %</p><p className="mt-1 text-sm text-[#526a76]">Signalées comme sponsorisées ({number(snapshot.sponsoredVideos!)})</p></div> : <div className="rounded-xl bg-[#f1f4f0] p-4"><p className="text-base font-bold text-[#142941]">Échantillon de publications</p><p className="mt-1 text-sm leading-5 text-[#526a76]">La source ne distingue pas les contenus sponsorisés.</p></div>}
    </div>
    <p className="mt-3 text-sm leading-6 text-[#526a76]">{snapshot.scope}</p>
    <details className="mt-4 border-t border-[#e0e4df] pt-4">
      <summary className="min-h-11 cursor-pointer text-base font-bold">Voir les vidéos et les sources ({snapshot.videos.length})</summary>
      <p className="mt-2 text-sm leading-6 text-[#526a76]">Vidéos référencées dans le rapport. Les vues sont des compteurs cumulés rapportés par {snapshot.provider}, pas des vues acquises sur la seule période ni une mesure en temps réel.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{snapshot.videos.map(video => <article key={video.url} className="rounded-xl border border-[#e0e4df] p-4">
        <p className="text-base font-bold">{video.creator}</p>
        <p className="mt-2 text-sm leading-6 text-[#526a76]">{video.description}</p>
        {video.reportedViews !== undefined && <p className="mt-2 text-lg font-bold">≈ {number(video.reportedViews)} vues cumulées</p>}
        <p className="mt-1 text-sm text-[#526a76]">{video.sponsorship}</p>
        <a href={video.url} target="_blank" rel="noopener noreferrer" className={linkStyle + " mt-3"}>Ouvrir sur TikTok</a>
      </article>)}</div>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={snapshot.sourceUrl} target="_blank" rel="noopener noreferrer" className={linkStyle}>Consulter le rapport {snapshot.provider}</a>
        <a href={snapshot.methodologyUrl} target="_blank" rel="noopener noreferrer" className={linkStyle}>Périmètre et méthode</a>
        {snapshot.officialProfile && <a href={snapshot.officialProfile.url} target="_blank" rel="noopener noreferrer" className={linkStyle}>Compte TikTok de la marque</a>}
      </div>
    </details>
    <p className="mt-4 text-sm leading-6 text-[#64747c]">Source consultée le {date(snapshot.consultedOn)} · Relevé ponctuel. Ces indicateurs de visibilité ne mesurent ni les ventes ni la demande locale en pharmacie. Les quantités suggérées restent indépendantes de ces données.</p>
  </section>;
}

export function ProductTikTokEvidence({slug, ean}: {slug: string; ean: string | null}) {
  const videos = productTikTokEvidence(slug, ean);
  if (!videos.length) return null;
  const snapshot = tiktokVisibility[slug];
  return <details className="mt-3 rounded-lg border border-[#dce4df] p-3 text-sm">
    <summary className="cursor-pointer font-bold text-[#31576a]">Ce produit sur TikTok</summary>
    <p className="mt-2 leading-5 text-[#64747c]">Référence identifiée dans le rapport {snapshot.provider}. Consultation du {date(snapshot.consultedOn)}.</p>
    {videos.map(video => <div key={video.url} className="mt-3"><p className="leading-5">{video.description}</p><a href={video.url} target="_blank" rel="noopener noreferrer" className={linkStyle + " mt-2"}>Voir la vidéo de {video.creator}</a></div>)}
    <a href="#visibilite-tiktok" className="mt-3 inline-flex min-h-11 items-center font-semibold underline">Consulter le contexte et les sources</a>
  </details>;
}
