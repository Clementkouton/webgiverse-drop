import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signSessionToken, setSessionCookie, sessionPayloadFromUser } from "@/lib/auth";
import { sendEmail, welcomeEmailTemplate } from "@/lib/mail";

const registerSchema = z.object({
  name: z.string().min(2, "Le nom complet doit contenir au moins 2 caractères").max(80),
  email: z.string().email("Adresse email invalide").max(180),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").max(72),
  acceptTerms: z.literal(true, { message: "Vous devez accepter les conditions d'utilisation" }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Données invalides" },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      return NextResponse.json({ error: "Un compte existe déjà avec cette adresse email" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash,
        plan: "FREE",
        provider: "credentials",
        role: "USER",
      },
    });

    const token = await signSessionToken(sessionPayloadFromUser(user));
    await setSessionCookie(token);

    // Email de bienvenue (non bloquant : un échec d'envoi ne casse pas l'inscription)
    const welcome = welcomeEmailTemplate(user.name);
    sendEmail({ to: user.email, subject: welcome.subject, html: welcome.html }).catch((err) =>
      console.warn("[auth/register] email de bienvenue non envoyé :", err instanceof Error ? err.message : err)
    );

    return NextResponse.json(
      { user: { id: user.id, name: user.name, email: user.email, plan: user.plan } },
      { status: 201 }
    );
  } catch (error) {
    console.error("[auth/register]", error);
    return NextResponse.json({ error: "Erreur serveur lors de la création du compte" }, { status: 500 });
  }
}
