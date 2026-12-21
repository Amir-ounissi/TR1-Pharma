import Link from "next/link";
import { ChevronRight, ShoppingBag } from "lucide-react";
import { getCatalogueBrands, getCatalogueBrandForPharmacy, requirePharmacyCatalogue } from "@/lib/private-catalogue";
import { PrivateMultiBrandOrderForm } from "@/components/catalogue/private-multibrand-order-form";
import { withPharmacyProductVisuals } from "@/lib/catalogue-private-product-visuals";
import { getCommercialContext } from "@/lib/catalogue-commercial";
import { getBuyerWorkspace } from "@/lib/catalogue-buyer-workspace";

export default async function PharmacyBrandPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ produit?: string }>;
}) {
  const { slug } = await params;
  const { produit } = await searchParams;
  const { admin, pharmacy, isLinkAccess, accessLinkHash, draftScope } = await requirePharmacyCatalogue();
  const commercialConditions = await getCommercialContext(admin, accessLinkHash);
  const workspace = isLinkAccess
    ? { lines: [], recent_requests: [] }
    : await getBuyerWorkspace(admin);
  const favoriteIds = isLinkAccess
    ? []
    : await admin.rpc("catalogue_my_favorites").then(({ data, error }) => {
        if (error) throw error;
        return data ?? [];
      });
  const { brand, products } = await getCatalogueBrandForPharmacy(pharmacy.id, slug, admin, accessLinkHash);
  const accessibleBrands = await getCatalogueBrands(pharmacy.id, admin, accessLinkHash);
  const otherGroups = await Promise.all(accessibleBrands
    .filter((item) => item.slug !== brand.slug)
    .map(async (item) => ({
      brand: item,
      products: (await getCatalogueBrandForPharmacy(pharmacy.id, item.slug, admin, accessLinkHash)).products,
    })));
  const orderProducts = [
    ...products.map((product) => withPharmacyProductVisuals(product, brand)),
    ...otherGroups.flatMap(({ brand: item, products: items }) =>
      items.map((product) => withPharmacyProductVisuals(product, item)),
    ),
  ];

  return (
    <div className="space-y-7">
      <nav aria-label="Fil d’Ariane" className="flex items-center gap-2 text-xs text-[#69717d]">
        <Link href="/catalogue" className="font-semibold hover:text-[#0e1d31]">Catalogue</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="font-bold text-[#0e1d31]">{brand.name}</span>
      </nav>
      <header className="shop-order-heading">
        <div>
          <h1>{brand.name}</h1>
          {brand.description && <p className="mt-2 max-w-2xl text-sm text-[#526375]">{brand.description}</p>}
          <p className="mt-2 text-sm text-[#526375]">{products.length} référence{products.length > 1 ? "s" : ""} pour votre officine</p>
        </div>
        <Link href="/catalogue/mes-demandes" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0e1d31] underline underline-offset-4">
          <ShoppingBag size={16} aria-hidden="true" /> Mes demandes
        </Link>
      </header>
      <div id="produits"><PrivateMultiBrandOrderForm
        key={brand.slug}
        draftScope={draftScope}
        products={orderProducts}
        commercialConditions={commercialConditions}
        initialFavoriteIds={(favoriteIds ?? []) as string[]}
        initialBrandSlug={brand.slug}
        initialProductId={produit}
        initialCartLines={workspace.lines}
        reorderHistory={workspace.recent_requests}
        enableAccountFeatures={!isLinkAccess}
        requiresRequesterDetails={isLinkAccess}
      /></div>
    </div>
  );
}
