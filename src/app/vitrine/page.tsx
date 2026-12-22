import { redirect } from "next/navigation";
import { PRO_BRANDS } from "@/lib/catalogue-pro";

export default function CatalogueEntry() {
  redirect(PRO_BRANDS);
}
