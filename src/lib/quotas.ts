import "server-only";

import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";

/**
 * Quotas SaaS Webgiverse Drop
 * ===========================
 * - Plan FREE    : 5 téléchargements vidéo + 10 traitements d'images par jour.
 *                  Compteurs stockés sur User (dailyVideoCount / dailyImageCount)
 *                  et réinitialisés automatiquement 24 h après lastUsageReset.
 * - Plans PRO et AGENCY : illimité (4K, lots illimités).
 */

export const FREE_DAILY_VIDEO_LIMIT = 5;
export const FREE_DAILY_IMAGE_LIMIT = 10;
const RESET_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 heures

export type UsageKind = "video" | "image";

export interface QuotaStatus {
  unlimited: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetInMs: number;
}

/** Réinitialise (si nécessaire) les compteurs quotidiens et renvoie l'utilisateur à jour */
export async function refreshDailyUsage(user: User): Promise<User> {
  const elapsed = Date.now() - new Date(user.lastUsageReset).getTime();
  if (elapsed < RESET_INTERVAL_MS) return user;

  return prisma.user.update({
    where: { id: user.id },
    data: { dailyVideoCount: 0, dailyImageCount: 0, lastUsageReset: new Date() },
  });
}

export function quotaStatusFor(user: User, kind: UsageKind): QuotaStatus {
  const unlimited = user.plan !== "FREE";
  const limit = kind === "video" ? FREE_DAILY_VIDEO_LIMIT : FREE_DAILY_IMAGE_LIMIT;
  const used = kind === "video" ? user.dailyVideoCount : user.dailyImageCount;
  const resetInMs = Math.max(0, RESET_INTERVAL_MS - (Date.now() - new Date(user.lastUsageReset).getTime()));
  return {
    unlimited,
    used,
    limit,
    remaining: unlimited ? Number.POSITIVE_INFINITY : Math.max(0, limit - used),
    resetInMs,
  };
}

/**
 * Vérifie et réserve 1 unité de quota.
 * Retourne `{ allowed: false, message }` si la limite quotidienne est atteinte.
 */
export async function consumeQuota(user: User, kind: UsageKind): Promise<{ allowed: boolean; message?: string; status: QuotaStatus }> {
  const fresh = await refreshDailyUsage(user);
  const status = quotaStatusFor(fresh, kind);

  if (status.unlimited) return { allowed: true, status };
  if (status.remaining <= 0) {
    const resetHours = Math.max(1, Math.ceil(status.resetInMs / (60 * 60 * 1000)));
    return {
      allowed: false,
      message:
        kind === "video"
          ? `Limite quotidienne atteinte (${FREE_DAILY_VIDEO_LIMIT} téléchargements vidéo par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un accès illimité et la 4K.`
          : `Limite quotidienne atteinte (${FREE_DAILY_IMAGE_LIMIT} traitements d'images par jour pour le plan Gratuit). Réinitialisation dans ~${resetHours} h — passez au plan Pro pour un traitement illimité.`,
      status,
    };
  }

  const data =
    kind === "video"
      ? { dailyVideoCount: { increment: 1 } }
      : { dailyImageCount: { increment: 1 } };
  await prisma.user.update({ where: { id: fresh.id }, data });
  return { allowed: true, status: { ...status, used: status.used + 1 } };
}

/**
 * Alias du cahier des charges : vérifie le quota quotidien dans Neon et
 * décrémente 1 unité si l'utilisateur a encore droit à un traitement.
 * Charge lui-même l'utilisateur depuis la base puis délègue à consumeQuota.
 */
export async function checkAndIncrementQuota(
  userId: string,
  kind: UsageKind
): Promise<{ allowed: boolean; message?: string; status?: QuotaStatus }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return { allowed: false, message: "Utilisateur introuvable." };
  const result = await consumeQuota(user, kind);
  return { allowed: result.allowed, message: result.message, status: result.status };
}

/** Reformule une erreur Prisma P2025/… en message français générique */
export function quotaErrorMessage(error: unknown): string {
  console.error("[quotas]", error);
  return "Erreur de gestion des quotas — réessayez dans quelques instants.";
}
