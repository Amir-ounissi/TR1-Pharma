import "server-only";
import {createReadStream} from "node:fs";
import {stat} from "node:fs/promises";
import {Readable} from "node:stream";
import {join} from "node:path";
import {vogAccess,vogPdfs} from "./vog-access";

const headers = {
  "Cache-Control":"private, no-store, max-age=0",
  "Vercel-CDN-Cache-Control":"no-store",
  "CDN-Cache-Control":"no-store",
  "X-Robots-Tag":"noindex, nofollow, noarchive",
  "Referrer-Policy":"no-referrer",
  "X-Content-Type-Options":"nosniff",
  "Cross-Origin-Resource-Policy":"same-origin",
};

export async function serveVogDocument(request:Request, name:string, token?:string) {
  const file=Object.values(vogPdfs).find(filename=>filename===name);
  if (!file || !(await vogAccess(token))?.priced) return new Response(null,{status:404,headers});
  const path=join(process.cwd(),"private-documents",file);
  const {size}=await stat(path);
  const range=request.headers.get("range");
  let start=0,end=size-1;
  if(range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    const invalid=()=>new Response(null,{status:416,headers:{...headers,"Content-Range":"bytes */"+size}});
    if(!m||(!m[1]&&!m[2]))return invalid();
    start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
    if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end)return invalid();
  }
  const body=request.method==="HEAD"?null:
    Readable.toWeb(createReadStream(path,{start,end})) as ReadableStream<Uint8Array>;
  return new Response(body,{status:range?206:200,headers:{
    ...headers,"Content-Type":"application/pdf","Accept-Ranges":"bytes",
    "Content-Disposition":'inline; filename="'+file+'"',"Content-Length":String(end-start+1),
    ...(range?{"Content-Range":"bytes "+start+"-"+end+"/"+size}:{}),
  }});
}
