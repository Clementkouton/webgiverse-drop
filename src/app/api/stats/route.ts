import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

/** GET /api/stats — KPI du tableau de bord (vidéos, images, espace économisé) */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const [videosExtracted, audiosExtracted, imagesProcessed, bytesSavedAgg, recent] =
    await Promise.all([
      prisma.mediaHistory.count({ where: { userId: session.userId, mediaType: "VIDEO", status: "COMPLETED" } }),
      prisma.mediaHistory.count({ where: { userId: session.userId, mediaType: "AUDIO", status: "COMPLETED" } }),
      prisma.mediaHistory.count({ where: { userId: session.userId, mediaType: "IMAGE", status: "COMPLETED" } }),
      prisma.mediaHistory.aggregate({
        where: { userId: session.userId },
        _sum: { bytesSaved: true },
      }),
      prisma.mediaHistory.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

  const bytesSaved = bytesSavedAgg._sum.bytesSaved ?? 0;
  return NextResponse.json({
    videosExtracted,
    audiosExtracted,
    imagesProcessed,
    bytesSaved,
    bytesSavedLabel:
      bytesSaved >= 1024 * 1024 * 1024
        ? `${(bytesSaved / (1024 * 1024 * 1024)).toFixed(2)} Go`
        : `${(bytesSaved / (1024 * 1024)).toFixed(1)} Mo`,
    recent,
  });
}
