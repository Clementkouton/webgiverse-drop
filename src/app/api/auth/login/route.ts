import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionToken, setSessionCookie, sessionPayloadFromUser } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email("Adresse email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });

    // Message volontairement générique (anti-énumération de comptes)
    if (!user) {
      return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }

    // Comptes créés via OAuth : pas de mot de passe local
    if (!user.passwordHash) {
      const via = user.provider === "google" ? "Google" : user.provider === "github" ? "GitHub" : "un réseau social";
      return NextResponse.json(
        { error: `Ce compte a été créé via ${via}. Utilisez le bouton de connexion ${via === "un réseau social" ? "correspondant" : via}.` },
        { status: 400 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }

    const token = await signSessionToken(sessionPayloadFromUser(user));
    await setSessionCookie(token);

    return NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, plan: user.plan },
    });
  } catch (error) {
    console.error("[auth/login]", error);
    return NextResponse.json({ error: "Erreur serveur lors de la connexion" }, { status: 500 });
  }
}
