type Summary={average:number|string|null;count:number|string;total:number|string}|null|undefined;
const supported=["vitalora","bloomster","noto","vk-swiss"];
export function nutritionRangePvc(slug:string,summary:Summary){
 if(!supported.includes(slug)||!summary)return null;
 const average=Number(summary.average),count=Number(summary.count),total=Number(summary.total);
 if(!Number.isFinite(average)||average<=0||!Number.isFinite(count)||count<=0)return null;
 return {average,count,total:Number.isFinite(total)&&total>=count?total:count};
}
