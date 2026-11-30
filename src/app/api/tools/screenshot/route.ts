import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { validateSafeExternalUrl, UnsafeUrlError } from "@/lib/security";
import { checkAndIncrementQuota } from "@/lib/quotas";

export const runtime = "nodejs";

const schema = z.object({
  url: z.string().url("Veuillez saisir une URL valide"),
  width: z.number().int().min(400).max(1920).optional(),
  height: z.number().int().min(300).max(1920).optional(),
});

/**
 * POST /api/tools/screenshot (PILIER 1 — outil HTML en IMAGE, mode URL)
 * ====================================================================
 * Vercel n'exécute pas de navigateur headless : la capture est déléguée à une
 * API externe légère configurée via `SCREENSHOT_API_TEMPLATE` (exemple :
 * https://image.thum.io/get/width/{width}/https://{url} ou ScreenshotOne).
 * L'URL cible est d'abord validée par validateSafeExternalUrl (anti-SSRF :
 * localhost, .local, IP privées, anti DNS-rebinding). Le quota image est
 * décompté. Réponse : PNG en base64 téléchargeable côté navigateur.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Requête invalide" }, { status: 400 });
  }

  const { url, width = 1280, height = 800 } = parsed.data;

  try {
    await validateSafeExternalUrl(url);
  } catch (error) {
    const message = error instanceof UnsafeUrlError ? error.message : "URL interdite.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const template = process.env.SCREENSHOT_API_TEMPLATE;
  if (!template) {
    return NextResponse.json(
      {
        error:
          "Capture d'URL non configurée. Ajoutez SCREENSHOT_API_TEMPLATE dans les variables d'environnement (ex. https://image.thum.io/get/width/{width}/{url}). En attendant, utilisez l'onglet « Code HTML » : Ctrl+U sur la page, copiez-collez le code.",
      },
      { status: 501 }
    );
  }

  // Quota image (10 / jour en plan FREE)
  const quota = await checkAndIncrementQuota(session.userId, "image");
  if (!quota.allowed) {
    return NextResponse.json({ error: quota.message ?? "Quota atteint", upgrade: true }, { status: 429 });
  }

  try {
    const target = template
      .replace("{url}", encodeURIComponent(url))
      .replace("{width}", String(width))
      .replace("{height}", String(height));

    const res = await fetch(target, {
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
      headers: process.env.SCREENSHOT_API_KEY
        ? { Authorization: `Bearer ${process.env.SCREENSHOT_API_KEY}` }
        : undefined,
    });

    if (!res.ok) {
      throw new Error(`Le service de capture a répondu ${res.status}.`);
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length === 0) {
      throw new Error("Le service de capture a renvoyé une image vide.");
    }

    return NextResponse.json({
      dataUrl: `data:image/png;base64,${buffer.toString("base64")}`,
      bytes: buffer.length,
    });
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    console.error("[tools/screenshot]", raw);
    return NextResponse.json(
      { error: raw.includes("service de capture") ? raw : "Capture impossible — le service est peut-être indisponible ou la page inaccessible." },
      { status: 502 }
    );
  }
}
