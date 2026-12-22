import type {VogProduct} from "./catalogue-data";

// Liste d’affichage explicite. Aucun prix ni palier n’entre dans les
// propriétés envoyées au navigateur en consultation libre.
export function vogItemsForViewer(items: VogProduct[], priced: boolean) {
  return items.map(({name,ean,ref,slug,category,family,photo,pcb,price})=>({
    name,ean,ref,slug,category,family,photo,pcb,...(priced?{price}:{}),
  }));
}
