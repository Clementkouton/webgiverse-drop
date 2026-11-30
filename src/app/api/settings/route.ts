import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseLicenseKey } from "@/lib/plans";

/** GET /api/settings — profil + statut de licence */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      plan: true,
      licenseKey: true,
      createdAt: true,
      _count: { select: { mediaHistory: true } },
    },
  });
  if (!user) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });

  return NextResponse.json({ user });
}

const updateSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  licenseKey: z.string().max(60).optional().nullable(),
});

/** PUT /api/settings — mise à jour du profil / activation d'une clé de licence Chariow */
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides" }, { status: 400 });
  }

  const { name, licenseKey } = parsed.data;
  const data: Record<string, unknown> = {};

  if (typeof name === "string") data.name = name;

  if (licenseKey !== undefined) {
    if (licenseKey === null || licenseKey.trim() === "") {
      // Désactivation de la licence
      data.licenseKey = null;
      data.licensePlan = null;
      data.plan = "FREE";
    } else {
      const parsedLicense = parseLicenseKey(licenseKey);
      if (!parsedLicense) {
        return NextResponse.json(
          {
            error:
              "Format de clé invalide. Format attendu : WD-PRO-XXXX-XXXX ou WD-AGENCY-XXXX-XXXX (clé fournie après achat sur Chariow).",
          },
          { status: 400 }
        );
      }
      // Validation Chariow : si CHARIOW_API_KEY est configurée, la clé est vérifiée
      // via l'API officielle Chariow avant activation (voir src/lib/chariow.ts).
      const { validateChariowLicense } = await import("@/lib/chariow");
      let activationPlan: "PRO" | "AGENCY" = parsedLicense.plan;
      if (process.env.CHARIOW_API_KEY) {
        const validation = await validateChariowLicense(licenseKey);
        if (!validation.valid) {
          return NextResponse.json({ error: validation.message ?? "Clé de licence refusée par Chariow" }, { status: 400 });
        }
        activationPlan = validation.plan ?? parsedLicense.plan;
      }
      data.licenseKey = licenseKey.trim().toUpperCase();
      data.licensePlan = activationPlan;
      data.plan = activationPlan;
    }
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data,
    select: { id: true, name: true, email: true, plan: true, licenseKey: true },
  });

  return NextResponse.json({ user });
}
