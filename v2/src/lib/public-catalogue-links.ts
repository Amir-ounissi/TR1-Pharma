export const publicCatalogueUrl = "https://pro.tr1pharma.com/vitrine";
export const shareCodePattern = /^[a-f0-9]{64}$/;

export function makePublicCatalogueShareUrl(code:string) {
  return publicCatalogueUrl + "?lien=" + encodeURIComponent(code);
}
