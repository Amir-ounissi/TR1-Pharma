/** A single draft per tab. Never serialise the credential, pharmacy, prices or contact details. */
const KEY = "tr1.catalogue.cart.v1";
const CHANGE = "tr1:catalogue-cart";
export type Quantities = Record<string, number>;
type Draft = { scope: string; quantities: Quantities; submitting?: boolean };
let memory: string | null = null;
let memoryOnly = false;

export function cartSnapshot() {
  if (!memoryOnly) {
    try { return window.sessionStorage.getItem(KEY); }
    catch { memoryOnly = true; }
  }
  return memory;
}

export function subscribeCart(listener: () => void) {
  window.addEventListener(CHANGE, listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener(CHANGE, listener);
    window.removeEventListener("pageshow", listener);
  };
}

export function decodeCart(raw: string | null, scope: string, allowed?: Set<string>): Draft | null {
  if (!raw || !scope) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.scope !== scope || !data.quantities ||
        typeof data.quantities !== "object" || Array.isArray(data.quantities)) return null;
    const quantities: Quantities = {};
    let count = 0;
    for (const [id, quantity] of Object.entries(data.quantities)) {
      if (allowed && !allowed.has(id)) continue;
      if (typeof quantity !== "number" || !Number.isSafeInteger(quantity) ||
          quantity < 1 || quantity > 5000 || Object.hasOwn(Object.prototype, id)) continue;
      if (count++ >= 40) break;
      quantities[id] = quantity;
    }
    return { scope, quantities, submitting: data.submitting === true };
  } catch { return null; }
}

export function saveTabCart(scope: string, quantities: Quantities, submitting = false) {
  const clean = Object.fromEntries(Object.entries(quantities).filter(([,n]) => n > 0));
  const raw = JSON.stringify({ scope, quantities: clean, submitting });
  memory = raw;
  if (!memoryOnly) {
    try { window.sessionStorage.setItem(KEY, raw); }
    catch { memoryOnly = true; }
  }
  window.dispatchEvent(new Event(CHANGE));
}

export function forgetTabCart() {
  memory = null;
  if (!memoryOnly) {
    try { window.sessionStorage.removeItem(KEY); }
    catch { memoryOnly = true; }
  }
  window.dispatchEvent(new Event(CHANGE));
}

export function addToTabCart(scope: string, id: string, amount: number) {
  const previous = decodeCart(cartSnapshot(), scope)?.quantities ?? {};
  if (!previous[id] && Object.keys(previous).length >= 40) return "Limite de 40 références atteinte.";
  const next = (previous[id] ?? 0) + amount;
  if (!Number.isSafeInteger(amount) || amount < 1 || next > 5000) return "Quantité hors limites.";
  saveTabCart(scope, { ...previous, [id]: next });
  return null;
}
