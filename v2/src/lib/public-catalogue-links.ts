export const publicCatalogueUrl = "https://tr1-pharma-v2.vercel.app/vitrine";
export const shareCodePattern = /^[a-f0-9]{64}$/;

export function makePublicCatalogueShareUrl(code:string) {
  return publicCatalogueUrl + "?lien=" + encodeURIComponent(code);
}
