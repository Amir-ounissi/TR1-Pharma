"use client";

import { useRef } from "react";
import Link from "next/link";

/** Navigation mobile native (details/summary), sans JavaScript requis pour l’ouverture. */
export function MobilePublicNav() {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <details
      ref={menu}
      className="relative lg:hidden"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a") && menu.current) menu.current.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current?.open) {
          menu.current.open = false;
          menu.current.querySelector<HTMLElement>("summary")?.focus();
          event.stopPropagation();
        }
      }}
    >
      <summary className="grid min-h-11 cursor-pointer list-none place-items-center rounded-md border border-[var(--tr1-line-strong)] px-3 text-sm font-semibold text-[var(--tr1-navy)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tr1-orange)]">Menu</summary>
      <nav aria-label="Navigation mobile" className="absolute right-0 top-[calc(100%+.75rem)] z-50 grid w-[min(78vw,290px)] gap-1 rounded-md border border-[var(--tr1-line)] bg-white p-2 text-sm text-[var(--tr1-navy)] shadow-xl">
        <Link className="rounded-sm px-4 py-3 transition hover:bg-[#f3f5f8]" href="/#pharmacies">Notre accompagnement</Link>
        <Link className="rounded-sm px-4 py-3 transition hover:bg-[#f3f5f8]" href="/marques">Vous êtes une marque ?</Link>
        <Link className="rounded-sm px-4 py-3 transition hover:bg-[#f3f5f8]" href="/#reseau">Qui intervient</Link>
        <Link className="rounded-sm px-4 py-3 transition hover:bg-[#f3f5f8]" href="/connexion">Connexion</Link>
      </nav>
    </details>
  );
}
