"use client";

import Link from "next/link";
import { IconArrowRight } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";

export function LandingCta() {
  return (
    <section className="py-20 border-t border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-[#0F172A] px-8 py-16 text-center shadow-net">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Prêt à accélérer votre production de contenu ?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-300">
            Créez votre compte gratuit en 30 secondes. Aucune carte bancaire requise — 5 vidéos par jour et les 13
            outils image inclus dès la première minute.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" className="h-12 px-8 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold">
              <Link href="/register">
                Commencer gratuitement <IconArrowRight size={18} />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 px-8 border-slate-600 bg-transparent text-white hover:bg-slate-800 hover:text-white"
            >
              <Link href="/login">J&apos;ai déjà un compte</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
