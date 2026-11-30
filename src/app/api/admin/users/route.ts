import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const patchSchema = z.object({
  userId: z.string().min(1),
  plan: z.enum(["FREE", "PRO", "AGENCY"]),
});

async function requireAdmin() {
  const session = await getSession();
  if (!session) return { error: "Non authentifié", status: 401 as const };
  const admin = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  if (!admin || admin.role !== "ADMIN") return { error: "Accès réservé aux administrateurs", status: 403 as const };
  return null;
}

/** GET /api/admin/users — liste des derniers inscrits (panneau admin) */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      name: true,
      email: true,
      provider: true,
      plan: true,
      role: true,
      dailyVideoCount: true,
      dailyImageCount: true,
      licenseKey: true,
      createdAt: true,
      _count: { select: { mediaHistory: true } },
    },
  });
  return NextResponse.json({ users });
}

/** PATCH /api/admin/users — change manuellement le plan d'un utilisateur */
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status });

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Données invalides" }, { status: 400 });
  }

  const { userId, plan } = parsed.data;
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      plan,
      // Cohérence licence : une clé ne reste attachée qu'aux plans payants
      ...(plan === "FREE" ? { licenseKey: null, licensePlan: null } : {}),
    },
    select: { id: true, plan: true },
  });

  return NextResponse.json({ user: updated });
}
