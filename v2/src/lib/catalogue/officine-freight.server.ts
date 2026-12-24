import "server-only";
import {amalfiFreight} from "./supplier-freight";
import {cartCents,type FreightGroup} from "./officine-cart";

// Althesia order form, September 2026. A supplier-specific override wins.
export function catalogueFreightGroups():FreightGroup[]{
  const amounts=[process.env.TR1_ALTHESIA_FRANCO_1_HT,process.env.TR1_ALTHESIA_FRANCO_2_HT,process.env.TR1_ALTHESIA_FRANCO_3_HT];
  const franco:Record<string,number>={};
  amounts.forEach((value,i)=>{
   const cents=cartCents(value??[200,300,400][i]);
   if(cents!==null&&cents>0)franco[String(i+1)]=cents;
  });
  return [amalfiFreight,{name:"Althesia Pharma",brands:["vitalora","bloomster","noto"],franco}];
}
