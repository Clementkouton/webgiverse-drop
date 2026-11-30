import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  token: z.string().min(32, "Jeton invalide").max(128),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").max(72),
});

/**
 * POST /api/auth/reset-password
 * Vérifie la validité du jeton (et son expiration d'une heure), hache le nouveau
 * mot de passe avec bcryptjs, invalide le jeton puis renvoie la session.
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

    const { token, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { resetToken: token } });

    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      return NextResponse.json(
        { error: "Ce lien de réinitialisation est invalide ou expiré. Demandez un nouveau lien." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    return NextResponse.json({ message: "Mot de passe mis à jour avec succès." });
  } catch (error) {
    console.error("[auth/reset-password]", error);
    return NextResponse.json({ error: "Erreur serveur lors de la réinitialisation" }, { status: 500 });
  }
}
