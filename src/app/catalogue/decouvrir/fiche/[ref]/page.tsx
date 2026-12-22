import { notFound, redirect } from "next/navigation";
import { proProductUrl } from "@/lib/catalogue-pro";

export default async function CatalogueProductEntry({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const target = proProductUrl(ref);
  if (!target) notFound();
  redirect(target);
}
