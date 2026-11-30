import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordMediaHistory } from "@/lib/image/record";
import { refreshDailyUsage, quotaStatusFor, checkAndIncrementQuota } from "@/lib/quotas";
import { IMAGE_TOOLS } from "@/lib/tools";

const logSchema = z.object({
  mediaType: z.enum(["VIDEO", "AUDIO", "IMAGE"]),
  tool: z.string().min(1).max(60),
  title: z.string().min(1).max(240),
  platform: z.string().max(40).optional().nullable(),
  sourceUrl: z.string().url().max(500).optional().nullable(),
  thumbnailUrl: z.string().url().max(1000).optional().nullable(),
  inputFormat: z.string().max(20).optional().nullable(),
  outputFormat: z.string().max(20).optional().nullable(),
  fileCount: z.number().int().min(1).max(500).optional(),
  bytesSaved: z.number().int().min(0).max(1e12).optional(),
  status: z.enum(["PENDING", "PROCESSING", "COMPLETED", "FAILED"]).optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

/**
 * GET /api/history-log (PILIER 1)
 * État léger du quota quotidien — consulté par les outils navigateur avant
 * traitement pour prévenir l'utilisateur (plan FREE : 10 images / jour).
 */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 401 });

  const fresh = await refreshDailyUsage(user);
  return NextResponse.json({
    imageQuota: quotaStatusFor(fresh, "image"),
    videoQuota: quotaStatusFor(fresh, "video"),
  });
}

/**
 * POST /api/history-log (PILIER 1)
 * Journalise côté serveur les traitements réalisés 100 % dans le navigateur
 * (compression, redimensionnement, recadrage, rotation, filigrane, upscale,
 * flou, détourage IA, éditeur photos, mèmes, GIF animé, HTML en IMAGE...)
 * et DÉCOMPTE le quota quotidien — sans jamais recevoir le fichier image.
 * Corps : JSON de métadonnées uniquement (quelques centaines d'octets).
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = logSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const data = parsed.data;

  // Quota : les outils image du navigateur consomment 1 crédit par action
  // (les plans PRO/AGENCY sont illimités — géré par checkAndIncrementQuota).
  let quotaConsumed = false;
  if (data.mediaType === "IMAGE" && IMAGE_TOOLS.some((t) => t.slug === data.tool)) {
    const result = await checkAndIncrementQuota(session.userId, "image");
    if (!result.allowed) {
      return NextResponse.json({ error: result.message ?? "Quota atteint", upgrade: true }, { status: 429 });
    }
    quotaConsumed = true;
  }

  const entry = await recordMediaHistory({ userId: session.userId, ...data });
  return NextResponse.json({ id: entry.id, quotaConsumed }, { status: 201 });
}
