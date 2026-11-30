import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { generateText } from "@/lib/ai";

const schema = z.object({
  platform: z.enum(["youtube", "tiktok", "instagram", "facebook", "twitter", "pinterest", "reddit", "generic"]),
  title: z.string().min(1).max(300),
  author: z.string().max(160).optional(),
  language: z.enum(["fr", "en"]).default("fr"),
});

interface SocialMetadata {
  titles: string[];
  description: string;
  hashtags: string[];
  provider: string;
}

/**
 * POST /api/ai/social-metadata
 * Après l'analyse d'une vidéo (YouTube, TikTok, Instagram, X…), génère des
 * métadonnées virales prêtes à copier : 3 titres accrocheurs, une description
 * optimisée et 12 hashtags pertinents — en français ou en anglais.
 */
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides" },
      { status: 400 }
    );
  }

  const { platform, title, author, language } = parsed.data;
  const langLabel = language === "fr" ? "français" : "anglais";

  const system =
    `Tu es un expert en marketing de contenu viral pour les réseaux sociaux (YouTube, TikTok, Instagram, X). ` +
    `Tu réponds STRICTEMENT en JSON valide, sans texte autour, sans markdown. Ta réponse est rédigée en ${langLabel}.`;

  const user =
    `Génère des métadonnées virales pour cette vidéo.\n` +
    `Plateforme : ${platform}\n` +
    `Titre original : ${title}\n` +
    (author ? `Auteur : ${author}\n` : "") +
    `\nFormat de réponse JSON attendu :\n` +
    `{\n` +
    `  "titles": [3 titres accrocheurs de moins de 80 caractères chacun, variés : curiosité, bénéfice, emotion],\n` +
    `  "description": "description optimisée SEO de 2 à 4 phrases avec un appel à l'action",\n` +
    `  "hashtags": [12 hashtags pertinents, sans espaces, chacun commençant par #]\n` +
    `}`;

  try {
    const { text, provider } = await generateText(
      [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      { temperature: 0.8, maxTokens: 900, jsonMode: true }
    );

    // Parsing robuste : extrait le premier objet JSON de la réponse
    const jsonMatch = /\{[\s\S]*\}/.exec(text);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Réponse IA illisible — réessayez." }, { status: 502 });
    }
    const raw = JSON.parse(jsonMatch[0]) as {
      titles?: unknown;
      description?: unknown;
      hashtags?: unknown;
    };

    const titles = Array.isArray(raw.titles)
      ? raw.titles.filter((t): t is string => typeof t === "string").slice(0, 3)
      : [];
    const hashtags = Array.isArray(raw.hashtags)
      ? raw.hashtags
          .filter((h): h is string => typeof h === "string")
          .map((h) => (h.startsWith("#") ? h.trim() : `#${h.trim().replace(/\s+/g, "")}`))
          .filter((h) => h.length > 1)
          .slice(0, 12)
      : [];
    const description = typeof raw.description === "string" ? raw.description.trim() : "";

    if (titles.length === 0 || !description) {
      return NextResponse.json({ error: "Réponse IA incomplète — relancez la génération." }, { status: 502 });
    }

    const result: SocialMetadata = { titles, description, hashtags, provider };
    return NextResponse.json(result);
  } catch (error) {
    console.error("[ai/social-metadata]", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Génération IA impossible pour le moment." },
      { status: 502 }
    );
  }
}
