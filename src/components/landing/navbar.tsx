"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTheme } from "next-themes";
import { IconSun, IconMoon, IconMenu, IconX } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/#outils-video", label: "Outils Vidéo" },
  { href: "/#outils-image", label: "Outils Image" },
  { href: "/#fonctionnalites", label: "Fonctionnalités" },
  { href: "/#tarifs", label: "Tarifs" },
  { href: "/#faq", label: "FAQ" },
];

export function LandingNavbar() {
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-background/95 border-b border-border">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Navigation principale">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center shrink-0" aria-label="Webgiverse Drop — Accueil">
            <Image src="/logo.png" alt="Webgiverse Drop" width={180} height={50} priority className="dark:hidden" style={{ width: 180, height: 50 }} />
            <Image src="/logo-dark.png" alt="Webgiverse Drop" width={180} height={50} priority className="hidden dark:block" style={{ width: 180, height: 50 }} />
          </Link>

          {/* Liens centre */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* Actions droite */}
          <div className="hidden lg:flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Basculer le thème"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
            </Button>
            <Button variant="outline" asChild>
              <Link href="/login">Connexion</Link>
            </Button>
            <Button asChild className="bg-primary hover:bg-[#1E40AF] text-primary-foreground">
              <Link href="/register">Commencer gratuitement</Link>
            </Button>
          </div>

          {/* Mobile */}
          <div className="flex lg:hidden items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Basculer le thème"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Ouvrir le menu"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <IconX size={18} /> : <IconMenu size={18} />}
            </Button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden pb-4 border-t border-border">
            <div className="flex flex-col gap-1 pt-3">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg"
                >
                  {link.label}
                </Link>
              ))}
              <div className="flex gap-2 pt-3">
                <Button variant="outline" className="flex-1" asChild>
                  <Link href="/login">Connexion</Link>
                </Button>
                <Button className="flex-1 bg-primary hover:bg-[#1E40AF]" asChild>
                  <Link href="/register">Commencer gratuitement</Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
