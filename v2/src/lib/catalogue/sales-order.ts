import type {RestrictedRequestSnapshot} from "./restricted-request";

export type SalesPharmacy={id:string;name:string;city:string|null};
export type SalesOrderAction=(form:FormData)=>Promise<{error?:string;code?:string}>;
export type SalesLink={id:string;name:string;slugs:string[];expires_at:string;revoked_at:string|null;pharmacy_ids:string[];unclaimed:boolean};
export type SalesOrder={
  id:string;created_at:string;agent:string;status:"pending"|"approved"|"declined";
  pharmacy:{id?:string;name:string;city:string;email:string;note:string;existing:boolean};
  snapshot:RestrictedRequestSnapshot;
};
