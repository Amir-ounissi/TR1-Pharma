type Summary={average:number|string|null;count:number|string;total:number|string}|null|undefined;
type Item={ean:string|null;retail_ttc?:number|string|null;requestable?:boolean};
const supported=["vitalora","bloomster","noto","vk-swiss"];
const notoEans=new Set(["3770019227558","3770019227541","3770019227572","3770019227565"]);
const vkPvc:Record<string,number>={"7629999810969":29.90,"7629999601949":32.90,"7629999608559":31.90,"7629999637191":34.90,"7629999731837":31.90,"7629999149366":34.90};
export function nutritionRangePvc(slug:string,summary:Summary,items:Item[]=[]){
 if(!supported.includes(slug))return null;
 if(summary){
  const average=Number(summary.average),count=Number(summary.count),total=Number(summary.total);
  if(Number.isFinite(average)&&average>0&&Number.isFinite(count)&&count>0)return {average,count,total:Number.isFinite(total)&&total>=count?total:count};
 }
 const eligible=items.filter(p=>p.requestable!==false&&(slug!=="noto"||notoEans.has(p.ean||""))&&(slug!=="vk-swiss"||Boolean(vkPvc[p.ean||""])));
 const values=eligible.map(p=>slug==="vk-swiss"?vkPvc[p.ean||""]:Number(p.retail_ttc)).filter(v=>Number.isFinite(v)&&v>0);
 if(!values.length)return null;
 return {average:values.reduce((sum,v)=>sum+v,0)/values.length,count:values.length,total:eligible.length};
}
