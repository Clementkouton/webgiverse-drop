import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail, resetPasswordEmailTemplate, getAppUrl } from "@/lib/mail";

const schema = z.object({
  email: z.string().email("Adresse email invalide"),
});

/**
 * POST /api/auth/forgot-password
 * Génère un jeton sécurisé (crypto.randomBytes(32)), l'enregistre sur l'utilisateur
 * avec une expiration d'une heure, et envoie le lien de réinitialisation par email.
 * Réponse volontairement identique que le compte existe ou non (anti-énumération).
 */
export async function POST(request: NextRequest) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    // Réponse générique : aucun indice sur l'existence du compte
    const genericResponse = NextResponse.json({
      message: "Si un compte existe avec cette adresse, un email de réinitialisation vient d'être envoyé.",
    });

    if (!user || !user.passwordHash) {
      // Compte inexistant ou créé via OAuth (pas de mot de passe local à réinitialiser)
      return genericResponse;
    }

    const token = randomBytes(32).toString("hex");
    const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken: token, resetTokenExpiry: expiry },
    });

    const resetUrl = `${getAppUrl()}/reset-password?token=${token}`;
    const template = resetPasswordEmailTemplate(user.name, resetUrl);
    const result = await sendEmail({ to: user.email, subject: template.subject, html: template.html });

    // Sans Resend configuré (dev local) : le lien est journalisé côté serveur
    if (result.devMode) {
      console.log(`[forgot-password] Lien de réinitialisation (dev) : ${resetUrl}`);
      return NextResponse.json({
        message: "Si un compte existe avec cette adresse, un email de réinitialisation vient d'être envoyé.",
        devLink: true,
      });
    }

    return genericResponse;
  } catch (error) {
    console.error("[auth/forgot-password]", error);
    return NextResponse.json({ error: "Erreur serveur lors de l'envoi de l'email" }, { status: 500 });
  }
}
