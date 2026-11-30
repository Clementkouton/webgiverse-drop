import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { callVideoWorker } from "@/lib/redis";

export const runtime = "nodejs";

interface WorkerUpdateResult {
  message?: string;
  version?: string;
}

/**
 * POST /api/admin/update-ytdlp (PILIER 2 & 4)
 * ==========================================
 * Vercel n'exécute jamais yt-dlp : la mise à jour du binaire est déléguée au
 * Worker Render (seul détenteur de yt-dlp + ffmpeg). Cette route sert de
 * proxy sécurisé (ADMIN uniquement) vers ${VIDEO_WORKER_URL}/update-ytdlp.
 */
export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const admin = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });
  }

  try {
    const result = await callVideoWorker<WorkerUpdateResult>({
      path: "/update-ytdlp",
      method: "POST",
      timeoutMs: 120_000,
    });
    return NextResponse.json({
      message: result.message ?? `yt-dlp mis à jour sur le Worker Render${result.version ? ` (version ${result.version})` : ""}.`,
      version: result.version ?? null,
    });
  } catch (error) {
    console.error("[admin/update-ytdlp]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.message.includes("moteur vidéo n'est pas configuré")
            ? error.message
            : "Mise à jour de yt-dlp impossible côté Worker Render. Vérifiez VIDEO_WORKER_URL / WORKER_API_KEY ou réessayez plus tard.",
      },
      { status: 502 }
    );
  }
}
