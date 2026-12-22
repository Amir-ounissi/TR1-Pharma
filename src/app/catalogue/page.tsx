import Link from "next/link";
import { ExitCatalogueButton } from "@/components/catalogue/link-cart";
import { Building2, ScanBarcode } from "lucide-react";
import { getCatalogueBrands, getCatalogueBrandForPharmacy, requirePharmacyCatalogue } from "@/lib/private-catalogue";
import { disconnectPharmacyCatalogue } from "@/app/catalogue/actions";
import { PrivateMultiBrandOrderForm } from "@/components/catalogue/private-multibrand-order-form";
import { withPharmacyProductVisuals } from "@/lib/catalogue-private-product-visuals";
import { getCommercialContext } from "@/lib/catalogue-commercial";
import { getBuyerWorkspace } from "@/lib/catalogue-buyer-workspace";

export default async function PrivateCatalogueHome({
  searchParams,
}: { searchParams: Promise<{ reprendre?: string }> }) {
  const { reprendre } = await searchParams;
  const { admin, pharmacy, isLinkAccess, accessLinkHash, draftScope } = await requirePharmacyCatalogue("catalogue");
  const commercialConditions = await getCommercialContext(admin, accessLinkHash);
  const workspace = isLinkAccess
    ? { lines: [], recent_requests: [] }
    : await getBuyerWorkspace(admin);
  const favoriteIds = isLinkAccess ? [] : await admin.rpc("catalogue_my_favorites").then(({ data, error }) => {
    if (error) throw error;
    return data ?? [];
  });
  const brands = await getCatalogueBrands(pharmacy.id, admin, accessLinkHash);
  const groups = await Promise.all(brands.map(async (brand) => {
    const result = await getCatalogueBrandForPharmacy(pharmacy.id, brand.slug, admin, accessLinkHash);
    return { brand, products: result.products };
  }));
  const orderProducts = groups.flatMap(({ brand, products }) =>
    products.map((product) => withPharmacyProductVisuals(product, brand)),
  );

  return (
    <div className="space-y-4">
      <div className="shop-account">
        <div className="shop-account-info">
          <Building2 size={16} aria-hidden="true" />
          <span>{pharmacy.name}{pharmacy.city ? " · " + pharmacy.city : ""}</span>
          <span className="font-medium">{isLinkAccess ? "Accès privé actif" : "Accès professionnel actif"}</span>
        </div>
        <form action={disconnectPharmacyCatalogue}>
          <ExitCatalogueButton byLink={isLinkAccess} />
        </form>
      </div>

      <header className="shop-order-heading">
        <h1>Mes tarifs et commandes</h1>
        <Link href="/catalogue/comparer#scanner-ean">
          <ScanBarcode size={21} aria-hidden="true" /> Réassortir par EAN
        </Link>
      </header>

      <PrivateMultiBrandOrderForm
        key={isLinkAccess ? "private-link-catalogue" : reprendre ?? "catalogue"}
        draftScope={draftScope}
        products={orderProducts}
        commercialConditions={commercialConditions}
        initialFavoriteIds={favoriteIds as string[]}
        initialCartLines={workspace.lines}
        reorderHistory={workspace.recent_requests}
        initialReorderId={isLinkAccess ? undefined : reprendre}
        enableAccountFeatures={!isLinkAccess}
        requiresRequesterDetails={isLinkAccess}
      />
    </div>
  );
}
