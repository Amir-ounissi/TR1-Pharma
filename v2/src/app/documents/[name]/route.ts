import {serveVogDocument} from "@/lib/catalogue/vog-documents";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(request:Request,context:{params:Promise<{name:string}>}) {
  const params=await context.params;
  return serveVogDocument(request,params.name);
}
export const HEAD=GET;
