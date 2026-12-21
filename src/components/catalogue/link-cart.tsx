"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { cartSnapshot, decodeCart, forgetTabCart, subscribeCart } from "@/lib/catalogue-tab-cart";

const emptySnapshot = () => null;

export function useLinkCart(scope: string | undefined, products: { id: string }[]) {
  const raw = useSyncExternalStore(subscribeCart, scope ? cartSnapshot : emptySnapshot, emptySnapshot);
  const allowed = useMemo(() => new Set(products.map(product => product.id)), [products]);
  const draft = useMemo(() => scope ? decodeCart(raw, scope, allowed) : null, [raw, scope, allowed]);
  useEffect(() => {
    if (scope && raw && !draft && cartSnapshot() === raw) forgetTabCart();
  }, [scope, raw, draft]);
  return draft?.quantities;
}

export function ExitCatalogueButton({ byLink }: { byLink: boolean }) {
  return <button type="submit" onClick={forgetTabCart}
    className="text-xs font-semibold text-[#69717d] underline-offset-4 hover:text-[#0e1d31] hover:underline">
    {byLink ? "Quitter le catalogue" : "Se déconnecter"}
  </button>;
}

export function SubmittedCart({ scope }: { scope: string }) {
  useEffect(() => {
    if (decodeCart(cartSnapshot(), scope)?.submitting) forgetTabCart();
  }, [scope]);
  return null;
}
