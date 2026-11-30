/**
 * Plans tarifaires Webgiverse Drop + intégration Chariow
 * ------------------------------------------------------
 * Chaque plan expose `chariowProductId` : à remplacer par l'ID produit
 * Chariow réel de votre boutique pour activer les paiements et la
 * génération automatique des clés de licence (webhook /api/webhooks/chariow).
 */

export type PlanId = "FREE" | "PRO" | "AGENCY";

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPrice: number; // en EUR
  featured: boolean;
  limits: {
    videosPerDay: number;
    imagesPerBatch: number;
    maxUpscale: 2 | 4 | 8;
    removeWatermark: boolean;
    historyDays: number | "illimité";
    support: string;
  };
  features: string[];
  chariowProductId?: string;
}

export const PLANS: Plan[] = [
  {
    id: "FREE",
    name: "Gratuit",
    tagline: "Pour découvrir la plateforme",
    monthlyPrice: 0,
    featured: false,
    limits: {
      videosPerDay: 5,
      imagesPerBatch: 3,
      maxUpscale: 2,
      removeWatermark: false,
      historyDays: 7,
      support: "FAQ communautaire",
    },
    features: [
      "5 vidéos / jour (720p max)",
      "Suite Image complète (13 outils)",
      "Lots de 3 images maximum",
      "Miniature HD téléchargeable",
      "Historique 7 jours",
    ],
  },
  {
    id: "PRO",
    name: "Pro Créateur",
    tagline: "Pour les créateurs de contenu exigeants",
    monthlyPrice: 9.99,
    featured: true,
    limits: {
      videosPerDay: 100,
      imagesPerBatch: 30,
      maxUpscale: 4,
      removeWatermark: true,
      historyDays: 180,
      support: "Email prioritaire < 24h",
    },
    features: [
      "100 vidéos / jour jusqu'en 4K",
      "TikTok & Reels sans filigrane",
      "Lots de 30 images maximum",
      "Upscaler x4, filigrane par lot",
      "Historique 180 jours",
      "Support prioritaire < 24h",
    ],
    chariowProductId: "CHARIOW_PRO_PRODUCT_ID",
  },
  {
    id: "AGENCY",
    name: "Agence",
    tagline: "Pour les équipes et volumes industriels",
    monthlyPrice: 29.99,
    featured: false,
    limits: {
      videosPerDay: 500,
      imagesPerBatch: 200,
      maxUpscale: 8,
      removeWatermark: true,
      historyDays: "illimité",
      support: "Support dédié + Slack",
    },
    features: [
      "500 vidéos / jour, 8K si dispo",
      "Lots de 200 images maximum",
      "Membres d'équipe illimités",
      "API & webhooks Chariow inclus",
      "Historique illimité",
      "Support dédié + canal Slack",
    ],
    chariowProductId: "CHARIOW_AGENCY_PRODUCT_ID",
  },
];

export function getPlan(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Clé de licence Chariow : format attendu WD-PRO-XXXX-XXXX / WD-AGENCY-XXXX-XXXX */
export function parseLicenseKey(key: string): { plan: "PRO" | "AGENCY" } | null {
  const clean = key.trim().toUpperCase();
  const m = /^WD-(PRO|AGENCY)-[A-Z0-9]{4}-[A-Z0-9]{4}$/.exec(clean);
  if (!m) return null;
  return { plan: m[1] as "PRO" | "AGENCY" };
}
