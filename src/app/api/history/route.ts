import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

/** GET /api/history — historique paginé de l'utilisateur courant */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const perPage = Math.min(50, Math.max(5, Number(searchParams.get("perPage") ?? 20)));
  const mediaType = searchParams.get("mediaType"); // VIDEO | AUDIO | IMAGE | null

  const where = {
    userId: session.userId,
    ...(mediaType === "VIDEO" || mediaType === "AUDIO" || mediaType === "IMAGE"
      ? { mediaType: mediaType as "VIDEO" | "AUDIO" | "IMAGE" }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.mediaHistory.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    prisma.mediaHistory.count({ where }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
