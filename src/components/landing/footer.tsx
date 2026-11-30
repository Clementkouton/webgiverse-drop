import Image from "next/image";
import Link from "next/link";
import { IconBrandX, IconBrandGithub, IconMail, IconBrandInstagram } from "@tabler/icons-react";

const FOOTER_COLUMNS = [
  {
    title: "Produit",
    links: [
      { label: "Outils Vidéo", href: "/#outils-video" },
      { label: "Outils Image", href: "/#outils-image" },
      { label: "Fonctionnalités", href: "/#fonctionnalites" },
      { label: "Tarifs", href: "/#tarifs" },
    ],
  },
  {
    title: "Ressources",
    links: [
      { label: "FAQ", href: "/#faq" },
      { label: "Guide de démarrage", href: "/register" },
      { label: "Statut du service", href: "/#tarifs" },
      { label: "Journal des versions", href: "/#fonctionnalites" },
    ],
  },
  {
    title: "Agence",
    links: [
      { label: "Webgiverse", href: "https://webgiverse.com" },
      { label: "Portfolio", href: "https://webgiverse.com" },
      { label: "Contact commercial", href: "mailto:contact@webgiverse.com" },
      { label: "Devenir partenaire", href: "mailto:contact@webgiverse.com" },
    ],
  },
  {
    title: "Légal",
    links: [
      { label: "Conditions d'utilisation", href: "/register" },
      { label: "Confidentialité", href: "/register" },
      { label: "CGV Chariow", href: "https://chariow.com" },
      { label: "Respect du droit d'auteur", href: "/#faq" },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-border bg-white dark:bg-[#0C1220]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-1">
            <Image src="/logo.png" alt="Webgiverse Drop" width={180} height={50} className="dark:hidden" style={{ width: 180, height: 50 }} />
            <Image src="/logo-dark.png" alt="Webgiverse Drop" width={180} height={50} className="hidden dark:block" style={{ width: 180, height: 50 }} />
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Plateforme SaaS tout-en-un propulsée par l&apos;agence{" "}
              <Link href="https://webgiverse.com" className="font-semibold text-[#1D4ED8]">
                Webgiverse
              </Link>
              .
            </p>
            <div className="mt-5 flex gap-2">
              {[
                { icon: IconBrandX, label: "X / Twitter", href: "https://x.com/webgiverse" },
                { icon: IconBrandInstagram, label: "Instagram", href: "https://instagram.com/webgiverse" },
                { icon: IconBrandGithub, label: "GitHub", href: "https://github.com/Clementkouton/webgiverse-drop" },
                { icon: IconMail, label: "Email", href: "mailto:contact@webgiverse.com" },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-[#1D4ED8] hover:border-[#1D4ED8] transition-colors"
                >
                  <s.icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">{col.title}</h3>
              <ul className="mt-4 space-y-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-muted-foreground hover:text-[#1D4ED8] transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-8">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Webgiverse — Webgiverse Drop. Tous droits réservés.
          </p>
          <p className="text-sm text-muted-foreground">
            Fait avec soin à Paris · Propulsé par Next.js, Neon &amp; Chariow
          </p>
        </div>
      </div>
    </footer>
  );
}
