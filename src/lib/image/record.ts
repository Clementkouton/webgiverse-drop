import "server-only";

import { prisma } from "@/lib/prisma";

/** Enregistre une entrée d'historique MediaHistory (Neon PostgreSQL) */
export async function recordMediaHistory(entry: {
  userId: string;
  mediaType: "VIDEO" | "AUDIO" | "IMAGE";
  tool: string;
  title: string;
  platform?: string | null;
  sourceUrl?: string | null;
  thumbnailUrl?: string | null;
  inputFormat?: string | null;
  outputFormat?: string | null;
  fileCount?: number;
  bytesSaved?: number;
  status?: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  meta?: Record<string, unknown>;
}) {
  return prisma.mediaHistory.create({
    data: {
      userId: entry.userId,
      mediaType: entry.mediaType,
      tool: entry.tool,
      title: entry.title.slice(0, 240),
      platform: entry.platform ?? null,
      sourceUrl: entry.sourceUrl ?? null,
      thumbnailUrl: entry.thumbnailUrl ?? null,
      inputFormat: entry.inputFormat ?? null,
      outputFormat: entry.outputFormat ?? null,
      fileCount: entry.fileCount ?? 1,
      bytesSaved: entry.bytesSaved ?? 0,
      status: entry.status ?? "COMPLETED",
      meta: (entry.meta ?? undefined) as never,
    },
  });
}
