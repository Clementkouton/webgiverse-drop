import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { AdminPanel } from "@/components/dashboard/admin-panel";

export const metadata: Metadata = {
  title: "Administration",
};

export const dynamic = "force-dynamic";

/**
 * GET /dashboard/admin — panneau d'administration (protégé côté serveur).
 * Statistiques en direct depuis Neon : utilisateurs, répartition des plans,
 * vidéos / images traitées, derniers inscrits + gestion des plans.
 */
export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/dashboard/admin");

  const admin = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true },
  });
  // Protection stricte : uniquement le rôle ADMIN (vérifié côté serveur)
  if (!admin || admin.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [planGroups, mediaGroups, totalUsers, recentUsers, providerGroups] = await Promise.all([
    prisma.user.groupBy({ by: ["plan"], _count: { _all: true } }),
    prisma.mediaHistory.groupBy({ by: ["mediaType"], _count: { _all: true } }),
    prisma.user.count(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        name: true,
        email: true,
        provider: true,
        plan: true,
        role: true,
        createdAt: true,
        _count: { select: { mediaHistory: true } },
      },
    }),
    prisma.user.groupBy({ by: ["provider"], _count: { _all: true } }),
  ]);

  const plansCount = { FREE: 0, PRO: 0, AGENCY: 0 } as Record<"FREE" | "PRO" | "AGENCY", number>;
  for (const g of planGroups) plansCount[g.plan] = g._count._all;

  const mediaCount = { VIDEO: 0, AUDIO: 0, IMAGE: 0 } as Record<"VIDEO" | "AUDIO" | "IMAGE", number>;
  for (const g of mediaGroups) mediaCount[g.mediaType] = g._count._all;

  const providersCount: Record<string, number> = {};
  for (const g of providerGroups) providersCount[g.provider] = g._count._all;

  return (
    <AdminPanel
      initial={{
        totalUsers,
        plansCount,
        mediaCount,
        providersCount,
        users: recentUsers.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          provider: u.provider,
          plan: u.plan,
          role: u.role,
          createdAt: u.createdAt.toISOString(),
          treatments: u._count.mediaHistory,
        })),
      }}
    />
  );
}
