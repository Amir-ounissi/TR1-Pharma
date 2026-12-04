import Link from "next/link";
import {PublicMarketingHeader} from "./public-marketing-header";
import { ArrowUpRight } from "lucide-react";
import { Tr1BrandLogo } from "@/components/brand/tr1-brand-logo";
import { MarketingTrackedLink } from "@/components/marketing/marketing-events";
import { MobilePublicNav } from "@/components/marketing/mobile-public-nav";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-[var(--tr1-navy)]">
      <a href="#contenu" className="sr-only z-50 rounded bg-white p-4 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
      <PublicMarketingHeader><header className="sticky top-0 z-40 border-b border-[var(--tr1-line)] bg-white text-[var(--tr1-navy)] backdrop-blur-xl">
        <div className="mx-auto flex h-[78px] max-w-[1348px] items-center gap-3 px-[18px] sm:px-8 lg:px-11">
          <Link aria-label="TR1 Pharma — Accueil" className="flex h-16 w-[96px] shrink-0 items-center" href="/">
            <Tr1BrandLogo className="block h-[58px] w-[96px] shrink-0" />
          </Link>
          <div className="ml-0 hidden h-8 w-px bg-[var(--tr1-navy)]/15 lg:ml-2 lg:block" aria-hidden="true" />
          <p className="hidden max-w-40 text-xs leading-5 text-[#515d6b] 2xl:block">Votre marque en pharmacie<br/>et parapharmacie</p>
          <nav aria-label="Navigation principale" className="ml-auto hidden items-center gap-5 text-[13px] font-semibold text-[var(--tr1-navy)] lg:flex">
            <Link className="py-3 transition hover:text-[var(--tr1-orange)]" href="/#marques">Accompagnement marques</Link>
            <Link className="py-3 transition hover:text-[var(--tr1-orange)]" href="/#terrain">Suivi terrain</Link>
            <Link className="py-3 transition hover:text-[var(--tr1-orange)]" href="/#reseau">Le réseau TR1</Link>
            <Link className="py-3 transition hover:text-[var(--tr1-orange)]" href="/partenaires">TR1 Partner</Link>
            <Link className="rounded-md border border-[var(--tr1-navy)]/20 px-3 py-2.5 text-[12px] font-bold transition hover:bg-[#f4f6f6]" href="/vitrine">Catalogue officines</Link>
          </nav>
          <MarketingTrackedLink className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-[5px] bg-[var(--tr1-orange)] px-3 text-xs font-bold text-[var(--tr1-navy)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tr1-orange)] sm:gap-3 sm:px-4 lg:ml-3" event="primary_cta_click" href="/#contact-marque" properties={{ placement: "header" }}>
            <span className="sm:hidden">Votre marque</span><span className="hidden sm:inline">Parlons de votre marque</span> <ArrowUpRight size={16} aria-hidden="true" />
          </MarketingTrackedLink>
          <MobilePublicNav />
          <Link className="hidden min-h-11 items-center px-1 text-xs text-[#515d6b] transition hover:text-[var(--tr1-navy)] lg:inline-flex" href="/catalogue/connexion">Accès pro</Link>
        </div>
      </header></PublicMarketingHeader>
      <div>{children}</div>
      <footer className="border-t border-[var(--tr1-line)] bg-white px-[18px] py-12 text-[var(--tr1-navy)] sm:px-8 lg:px-11">
        <div className="mx-auto flex max-w-[1260px] flex-col gap-9 md:flex-row md:items-end md:justify-between">
          <div>
            <Tr1BrandLogo className="block h-[58px] w-[96px]" />
            <p className="mt-4 text-xs leading-6 text-[#515d6b]">Votre partenaire terrain, du sell-in au sell-out.<br/>PACA · Gard · Hérault</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-[#515d6b]">
            <Link className="py-2 transition hover:text-[var(--tr1-orange)]" href="/vitrine">Catalogue officines</Link>
            <Link className="py-2 transition hover:text-[var(--tr1-orange)]" href="/connexion">Connexion</Link>
            <Link className="py-2 transition hover:text-[var(--tr1-orange)]" href="/mentions-legales">Mentions légales</Link>
            <Link className="py-2 transition hover:text-[var(--tr1-orange)]" href="/politique-de-confidentialite">Confidentialité</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
