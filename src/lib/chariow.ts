import "server-only";

/**
 * Intégration Chariow — Webgiverse Drop
 * =====================================
 * Chariow (https://chariow.com) est utilisé pour :
 *  1. la vente des plans PRO / AGENCY (checkout hébergé),
 *  2. l'émission des clés de licence (format WD-PRO-XXXX-XXXX),
 *  3. les webhooks de paiement reçus sur /api/webhooks/chariow.
 *
 * Configurez les variables d'environnement :
 *  - CHARIOW_API_KEY          : clé API de votre boutique Chariow
 *  - CHARIOW_WEBHOOK_SECRET   : secret de signature des webhooks
 *  - CHARIOW_STORE_URL        : lien public de votre boutique (boutons Pricing)
 *
 * NOTE PRODUCTION : branchez ici l'endpoint officiel de vérification des
 * licences de votre dashboard Chariow (Intégrations > API > Licences).
 */

export interface ChariowLicenseValidation {
  valid: boolean;
  plan?: "PRO" | "AGENCY";
  message?: string;
}

export async function validateChariowLicense(licenseKey: string): Promise<ChariowLicenseValidation> {
  if (!process.env.CHARIOW_API_KEY) {
    // Mode démo local : la clé n'est validée que par son format (WD-PRO-…/WD-AGENCY-…).
    return { valid: true };
  }

  try {
    const res = await fetch("https://api.chariow.com/v1/licenses/validate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.CHARIOW_API_KEY}`,
      },
      body: JSON.stringify({ key: licenseKey, product: "webgiverse-drop" }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      return { valid: false, message: "Clé de licence introuvable ou expirée sur Chariow." };
    }
    const data = (await res.json()) as { status?: string; plan?: string };
    const plan = String(data.plan ?? "").toUpperCase() === "AGENCY" ? "AGENCY" : "PRO";
    if (data.status && data.status.toLowerCase() !== "active") {
      return { valid: false, message: "Cette licence n'est pas active (statut Chariow : " + data.status + ")." };
    }
    return { valid: true, plan };
  } catch {
    return {
      valid: false,
      message: "Impossible de joindre l'API Chariow pour valider la clé. Réessayez plus tard.",
    };
  }
}

/** Vérifie la signature HMAC-SHA256 d'un webhook Chariow */
export async function verifyChariowWebhookSignature(rawBody: string, signatureHeader: string | null): Promise<boolean> {
  const secret = process.env.CHARIOW_WEBHOOK_SECRET;
  if (!secret) return false;
  if (!signatureHeader) return false;

  const { createHmac, timingSafeEqual } = await import("crypto");
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signatureHeader.replace(/^sha256=/, "");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
