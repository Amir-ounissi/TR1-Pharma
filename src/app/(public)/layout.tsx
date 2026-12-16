import Link from "next/link";
import { Tr1BrandLogo } from "@/components/brand/tr1-brand-logo";
import { MarketingTrackedLink } from "@/components/marketing/marketing-events";
import { MobilePublicNav } from "@/components/marketing/mobile-public-nav";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-[var(--tr1-navy)]">
      <a href="#contenu" className="sr-only z-50 rounded bg-white p-4 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Aller au contenu</a>
      <header className="sticky top-0 z-40 border-b border-[var(--tr1-line)] bg-white text-[var(--tr1-navy)]">
        <div className="mx-auto flex h-[76px] max-w-[1248px] items-center gap-3 px-5 sm:px-6">
          <Link aria-label="TR1 Pharma — Accueil" className="flex h-16 w-[96px] shrink-0 items-center" href="/">
            <Tr1BrandLogo className="block h-[58px] w-[96px] shrink-0" />
          </Link>
          <p className="hidden border-l border-[var(--tr1-line)] pl-4 text-[15px] font-semibold leading-tight text-[var(--tr1-navy)] lg:block">Du sell-in au sell-out</p>
          <nav aria-label="Navigation principale" className="ml-auto hidden items-center gap-7 text-[15px] font-semibold text-[var(--tr1-navy)] lg:flex">
            <Link className="py-3 transition hover:text-[#b2500b]" href="/#pharmacies">Notre accompagnement</Link>
            <Link className="py-3 transition hover:text-[#b2500b]" href="/#reseau">Qui intervient</Link>
            <Link className="py-3 transition hover:text-[#b2500b]" href="/marques">Vous êtes une marque ?</Link>
          </nav>
          <MarketingTrackedLink className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--tr1-orange)] px-3 text-sm font-semibold text-[var(--tr1-navy)] transition-colors hover:bg-[#f0832f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tr1-orange)] sm:px-4 lg:ml-3" event="primary_cta_click" href="/#contact-pharmacie" properties={{ placement: "header_pharmacy" }}>
            <span className="sm:hidden">Mon officine</span><span className="hidden sm:inline">Échanger pour mon officine</span>
          </MarketingTrackedLink>
          <MobilePublicNav />
          <Link className="hidden min-h-11 items-center px-1 text-sm text-[#4b5666] transition hover:text-[var(--tr1-navy)] lg:inline-flex" href="/connexion">Connexion</Link>
        </div>
      </header>
      <div>{children}</div>
      <footer className="border-t border-[var(--tr1-line)] bg-white px-5 py-12 text-[var(--tr1-navy)] sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-9 md:flex-row md:items-end md:justify-between">
          <div>
            <Tr1BrandLogo className="block h-[58px] w-[96px]" />
            <p className="mt-4 text-sm leading-6 text-[#4b5666]">Du sell-in au sell-out : votre partenaire terrain en pharmacie.<br/>PACA · Gard · Hérault</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#4b5666]">
            <Link className="py-2 transition hover:text-[#b2500b]" href="/connexion">Connexion</Link>
            <Link className="py-2 transition hover:text-[#b2500b]" href="/mentions-legales">Mentions légales</Link>
            <Link className="py-2 transition hover:text-[#b2500b]" href="/politique-de-confidentialite">Confidentialité</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
