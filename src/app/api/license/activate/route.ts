import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseLicenseKey } from "@/lib/plans";
import { validateChariowLicense } from "@/lib/chariow";
import { sendEmail, licenseActivatedEmailTemplate } from "@/lib/mail";

const schema = z.object({
  licenseKey: z.string().min(6).max(60),
});

/**
 * POST /api/license/activate
 * Activation manuelle d'une clé de licence Chariow par l'utilisateur
 * (section dédiée de /dashboard/settings). Le plan est activé dans Neon,
 * la clé enregistrée, puis un email de confirmation est envoyé.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Clé de licence invalide" },
      { status: 400 }
    );
  }

  const licenseKey = parsed.data.licenseKey.trim().toUpperCase();
  const formatParsed = parseLicenseKey(licenseKey);
  if (!formatParsed) {
    return NextResponse.json(
      {
        error:
          "Format de clé invalide. Format attendu : WD-PRO-XXXX-XXXX ou WD-AGENCY-XXXX-XXXX (clé fournie après achat sur Chariow).",
      },
      { status: 400 }
    );
  }

  // Validation temps réel auprès de Chariow quand CHARIOW_API_KEY est configurée
  let activationPlan: "PRO" | "AGENCY" = formatParsed.plan;
  if (process.env.CHARIOW_API_KEY) {
    const validation = await validateChariowLicense(licenseKey);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.message ?? "Clé de licence refusée par Chariow" },
        { status: 400 }
      );
    }
    activationPlan = validation.plan ?? formatParsed.plan;
  }

  // Une même clé ne peut être active que sur un seul compte
  const keyOwner = await prisma.user.findUnique({ where: { licenseKey } });
  if (keyOwner && keyOwner.id !== session.userId) {
    return NextResponse.json(
      { error: "Cette clé de licence est déjà utilisée sur un autre compte." },
      { status: 409 }
    );
  }

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: { plan: activationPlan, licenseKey, licensePlan: activationPlan },
    select: { id: true, name: true, email: true, plan: true, licenseKey: true },
  });

  const template = licenseActivatedEmailTemplate(user.name, activationPlan, licenseKey);
  sendEmail({ to: user.email, subject: template.subject, html: template.html }).catch((err) =>
    console.warn("[license/activate] email de confirmation non envoyé :", err instanceof Error ? err.message : err)
  );

  return NextResponse.json({ user, plan: activationPlan });
}
