"use client";

import Link from "next/link";
import { IconCheck, IconX, IconBrandStripe } from "@tabler/icons-react";
import { PLANS } from "@/lib/plans";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LandingPricing() {
  const storeUrl = process.env.NEXT_PUBLIC_CHARIOW_STORE_URL ?? "#tarifs";

  return (
    <section id="tarifs" className="py-24 border-t border-border scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">Tarifs</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Un prix simple, pour tous les usages</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Paiement sécurisé via Chariow. Activez votre clé de licence en un instant depuis les paramètres du
            dashboard.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                "relative rounded-2xl border bg-card p-8 shadow-net",
                plan.featured ? "border-[#1D4ED8] border-2 lg:-mt-4 lg:pt-10" : "border-border"
              )}
            >
              {plan.featured && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#1D4ED8] px-4 py-1 text-xs font-semibold text-white">
                  Le plus populaire
                </span>
              )}

              <h3 className="text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">
                  {plan.monthlyPrice === 0 ? "0 €" : `${plan.monthlyPrice.toFixed(2)} €`}
                </span>
                <span className="text-sm text-muted-foreground">/ mois</span>
              </div>

              <Button
                asChild
                className={cn(
                  "mt-6 w-full h-11",
                  plan.featured
                    ? "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                    : "border-border bg-transparent text-foreground hover:bg-secondary"
                )}
                variant={plan.featured ? "default" : "outline"}
              >
                <Link href={plan.monthlyPrice === 0 ? "/register" : storeUrl}>
                  {plan.monthlyPrice === 0 ? "Commencer gratuitement" : `Choisir ${plan.name}`}
                </Link>
              </Button>

              <ul className="mt-8 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <IconCheck size={16} className="mt-0.5 shrink-0 text-[#059669]" />
                    <span className="text-muted-foreground">{feature}</span>
                  </li>
                ))}
                <li className="flex items-start gap-3 text-sm">
                  <IconCheck size={16} className="mt-0.5 shrink-0 text-[#059669]" />
                  <span className="text-muted-foreground">Support : {plan.limits.support}</span>
                </li>
                {plan.id !== "AGENCY" && (
                  <li className="flex items-start gap-3 text-sm">
                    <IconX size={16} className="mt-0.5 shrink-0 text-slate-400" />
                    <span className="text-muted-foreground">API &amp; webhooks Chariow</span>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <IconBrandStripe size={18} />
          Licences &amp; webhooks gérés par{" "}
          <a
            href="https://chariow.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1D4ED8] underline underline-offset-4"
          >
            Chariow
          </a>{" "}
          — activation instantanée par clé WD-PRO-XXXX-XXXX.
        </p>
      </div>
    </section>
  );
}
