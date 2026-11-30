import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyChariowWebhookSignature } from "@/lib/chariow";
import { parseLicenseKey } from "@/lib/plans";
import { sendEmail, licenseActivatedEmailTemplate } from "@/lib/mail";

/**
 * POST /api/webhooks/chariow
 * Webhook de paiement / licence Chariow (Mobile Money & Carte).
 * Authentification acceptée (l'une ou l'autre) :
 *  - en-tête `x-chariow-app-key` = CHARIOW_APP_KEY (clé d'application Chariow),
 *  - signature HMAC-SHA256 (`x-chariow-signature`) vérifiée avec CHARIOW_WEBHOOK_SECRET.
 *
 * Payload attendu : { event: "payment.completed" | "license.issued", license_key, customer_email, plan }
 * Effets : active le plan PRO / AGENCY dans Neon, enregistre la licenseKey,
 * envoie l'email de confirmation avec la clé.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  // --- Authentification du webhook ---
  const appKeyHeader = request.headers.get("x-chariow-app-key");
  const signature = request.headers.get("x-chariow-signature") ?? request.headers.get("x-signature");

  let authenticated = false;
  if (process.env.CHARIOW_APP_KEY && appKeyHeader) {
    const a = Buffer.from(process.env.CHARIOW_APP_KEY);
    const b = Buffer.from(appKeyHeader);
    authenticated = a.length === b.length && a.equals(b);
  }
  if (!authenticated) {
    authenticated = await verifyChariowWebhookSignature(rawBody, signature);
  }
  if (!authenticated) {
    // Sans aucune configuration (dev local uniquement) : on refuse par défaut en production
    if (!process.env.CHARIOW_APP_KEY && !process.env.CHARIOW_WEBHOOK_SECRET && process.env.NODE_ENV !== "production") {
      console.warn("[webhooks/chariow] Aucune clé configurée — webhook accepté en mode développement.");
    } else {
      return NextResponse.json({ error: "Webhook non authentifié (clé d'application ou signature invalide)" }, { status: 401 });
    }
  }

  let payload: {
    event?: string;
    license_key?: string;
    customer_email?: string;
    plan?: string;
    customer_name?: string;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  if (payload.event !== "payment.completed" && payload.event !== "license.issued" && payload.event !== "order.paid") {
    return NextResponse.json({ received: true, ignored: payload.event ?? "unknown" });
  }

  const email = payload.customer_email?.toLowerCase().trim();
  const licenseKey = payload.license_key?.trim().toUpperCase();
  if (!email || !licenseKey) {
    return NextResponse.json({ error: "customer_email et license_key requis" }, { status: 400 });
  }

  const parsedLicense = parseLicenseKey(licenseKey);
  const plan =
    parsedLicense?.plan ??
    (String(payload.plan).toUpperCase() === "AGENCY" ? "AGENCY" : "PRO");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // L'utilisateur créera son compte ensuite : la clé sera validée à l'activation manuelle.
    return NextResponse.json({ received: true, userFound: false });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { plan, licenseKey, licensePlan: plan },
  });

  // Email de confirmation avec la clé de licence (non bloquant pour la réponse webhook)
  const template = licenseActivatedEmailTemplate(user.name, plan, licenseKey);
  sendEmail({ to: user.email, subject: template.subject, html: template.html }).catch((err) =>
    console.warn("[webhooks/chariow] email de confirmation non envoyé :", err instanceof Error ? err.message : err)
  );

  return NextResponse.json({ received: true, userFound: true, plan });
}
