type Item={ean?:string|null;retail_ttc?:number|string|null;requestable?:boolean};
const vk:Record<string,number>={"7629999810969":29.9,"7629999601949":32.9,"7629999608559":31.9,"7629999637191":34.9,"7629999731837":31.9,"7629999149366":34.9};
const notoSupplements=new Set(["3770019227558","3770019227541","3770019227572","3770019227565"]);
export function nutritionRangePvc(slug:string,products:Item[]){
 if(!["vitalora","bloomster","noto","vk-swiss"].includes(slug))return null;
 const eligible=products.filter(p=>p.requestable!==false&&(slug!=="noto"||notoSupplements.has(p.ean??"")));
 const values=eligible.map(p=>Number(p.retail_ttc)|| (slug==="vk-swiss"?vk[p.ean??""]:0)).filter(v=>Number.isFinite(v)&&v>0);
 if(!values.length)return null;
 return {average:values.reduce((sum,v)=>sum+v,0)/values.length,count:values.length,total:eligible.length,source:slug==="vk-swiss"?"PVC indicatifs du référentiel VK Swiss repris au bon de commande du 22/09/2026, à confirmer auprès du fournisseur.":"PVC TTC conseillés renseignés dans le catalogue fournisseur.",scope:slug==="noto"?"Compléments alimentaires commercialisables uniquement.":""};
}
