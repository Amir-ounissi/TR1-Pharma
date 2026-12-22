import "server-only";
import {amalfiFreight} from "./supplier-freight";
import {cartCents,type FreightGroup} from "./officine-cart";

// Documented grouping. Amounts are read only from the setting approved by the supplier.
// A missing threshold never turns into a false per-brand free shipping message.
export function catalogueFreightGroups():FreightGroup[]{
  const one=cartCents(process.env.TR1_ALTHESIA_FRANCO_1_HT);
  const two=cartCents(process.env.TR1_ALTHESIA_FRANCO_2_HT);
  const franco:Record<string,number>={};
  if(one!==null&&one>0)franco["1"]=one;
  if(two!==null&&two>0)franco["2"]=two;
  return [amalfiFreight,{name:"Althesia Pharma",brands:["vitalora","bloomster"],franco}];
}
