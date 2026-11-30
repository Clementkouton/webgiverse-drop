import "server-only";

/**
 * Service d'envoi d'emails Webgiverse Drop (API Resend)
 * =====================================================
 * Variables requises :
 *  - RESEND_API_KEY : clé API (https://resend.com/api-keys)
 *  - EMAIL_FROM     : expéditeur validé chez Resend (ex. « Webgiverse Drop <noreply@webgiverse.com> »)
 *
 * Si RESEND_API_KEY est absente (développement local), l'email est journalisé
 * dans la console au lieu d'être envoyé — aucun blocage du parcours utilisateur.
 * Design : zéro dégradé, bleu franc #1D4ED8, fonds #FFFFFF / #F8FAFC.
 */

const BRAND_BLUE = "#1D4ED8";
const BRAND_BLUE_DARK = "#1E40AF";
const BRAND_PURPLE = "#6D28D9";
const BG_LIGHT = "#F8FAFC";
const TEXT_DARK = "#0F172A";
const TEXT_MUTED = "#475569";
const BORDER = "#E2E8F0";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export interface SendEmailResult {
  sent: boolean;
  devMode: boolean;
  error?: string;
}

export async function sendEmail({ to, subject, html }: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "Webgiverse Drop <noreply@resend.dev>";

  if (!apiKey) {
    console.log(
      `[mail] RESEND_API_KEY absente — email NON envoyé (mode développement).\n` +
        `  → Destinataire : ${to}\n  → Sujet : ${subject}`
    );
    return { sent: false, devMode: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(`[mail] Erreur Resend ${res.status} : ${detail.slice(0, 200)}`);
      return { sent: false, devMode: false, error: `Resend ${res.status}` };
    }
    return { sent: true, devMode: false };
  } catch (error) {
    console.error("[mail] Échec réseau Resend :", error instanceof Error ? error.message : error);
    return { sent: false, devMode: false, error: "network" };
  }
}

/* ------------------------------------------------------------------ */
/* Gabarit HTML commun — couleurs franches, sans dégradé              */
/* ------------------------------------------------------------------ */

function emailLayout(contentHtml: string, preheader?: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Webgiverse Drop</title>
</head>
<body style="margin:0;padding:0;background-color:${BG_LIGHT};font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>` : ""}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${BG_LIGHT};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
          <!-- En-tête -->
          <tr>
            <td style="padding:24px 32px;background-color:${BRAND_BLUE};border-radius:12px 12px 0 0;">
              <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                <td style="font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:-0.5px;">
                  Webgiverse <span style="color:#C7D2FE;">Drop</span>
                </td>
              </tr></table>
              <p style="margin:6px 0 0;font-size:13px;color:#DBEAFE;">Vidéos, audio et images — tout en un, sans filigrane.</p>
            </td>
          </tr>
          <!-- Corps -->
          <tr>
            <td style="padding:32px;background-color:#FFFFFF;border-left:1px solid ${BORDER};border-right:1px solid ${BORDER};">
              ${contentHtml}
            </td>
          </tr>
          <!-- Pied de page -->
          <tr>
            <td style="padding:24px 32px;background-color:${BG_LIGHT};border:1px solid ${BORDER};border-radius:0 0 12px 12px;text-align:center;">
              <p style="margin:0;font-size:12px;color:${TEXT_MUTED};">
                Webgiverse Drop — l'agentice des créateurs de contenu.<br />
                Vous recevez cet email car un compte a été créé avec cette adresse sur webgiverse.com.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function primaryButton(url: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto;"><tr>
    <td style="background-color:${BRAND_BLUE};border-radius:10px;">
      <a href="${url}" style="display:inline-block;padding:14px 32px;font-size:15px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;background-color:${BRAND_BLUE};"
         target="_blank">${label}</a>
    </td>
  </tr></table>`;
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

/** Email de bienvenue envoyé à chaque nouvelle inscription (formulaire ou OAuth) */
export function welcomeEmailTemplate(name: string): { subject: string; html: string } {
  return {
    subject: "Bienvenue sur Webgiverse Drop !",
    html: emailLayout(
      `<h1 style="margin:0 0 12px;font-size:22px;color:${TEXT_DARK};">Bonjour ${escapeHtml(name)},</h1>
       <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:${TEXT_MUTED};">
         Votre compte <strong style="color:${TEXT_DARK};">Webgiverse Drop</strong> est prêt. Voici ce que vous pouvez faire dès maintenant :
       </p>
       <ul style="margin:0 0 8px;padding-left:20px;font-size:14px;line-height:1.8;color:${TEXT_MUTED};">
         <li>Télécharger vidéos et audio depuis 7 plateformes (TikTok sans filigrane)</li>
         <li>Utiliser les 13 outils d'édition d'image (compression, upscalage, fond transparent…)</li>
         <li>Retrouver tout votre historique dans votre tableau de bord</li>
       </ul>
       <p style="margin:0;font-size:14px;line-height:1.6;color:${TEXT_MUTED};">
         Astuce : le plan <strong style="color:${BRAND_BLUE};">Pro</strong> débloque la 4K, les lots de 30 images et 100 vidéos par jour.
       </p>
       ${primaryButton("https://webgiverse.com/dashboard", "Ouvrir mon tableau de bord")}`
    ),
  };
}

/** Email de réinitialisation de mot de passe (lien valable 1 heure) */
export function resetPasswordEmailTemplate(name: string, resetUrl: string): { subject: string; html: string } {
  return {
    subject: "Réinitialisation de votre mot de passe — Webgiverse Drop",
    html: emailLayout(
      `<h1 style="margin:0 0 12px;font-size:22px;color:${TEXT_DARK};">Réinitialisation du mot de passe</h1>
       <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:${TEXT_MUTED};">
         Bonjour ${escapeHtml(name)}, vous avez demandé la réinitialisation de votre mot de passe.
         Cliquez sur le bouton ci-dessous pour en choisir un nouveau.
       </p>
       <p style="margin:0 0 4px;font-size:14px;font-weight:700;color:${BRAND_PURPLE};">
         Ce lien expire dans 1 heure.
       </p>
       <p style="margin:0;font-size:13px;line-height:1.6;color:${TEXT_MUTED};">
         Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email — votre mot de passe actuel reste valable.
       </p>
       ${primaryButton(resetUrl, "Choisir un nouveau mot de passe")}
       <p style="margin:0;font-size:12px;color:${TEXT_MUTED};word-break:break-all;">
         Si le bouton ne fonctionne pas, copiez ce lien : <br />${resetUrl}
       </p>`
    ),
  };
}

/** Email de confirmation d'activation de licence Chariow */
export function licenseActivatedEmailTemplate(name: string, plan: "PRO" | "AGENCY", licenseKey: string): { subject: string; html: string } {
  const perks =
    plan === "PRO"
      ? `<li>100 vidéos par jour jusqu'en 4K</li><li>TikTok &amp; Reels sans filigrane</li><li>Lots de 30 images maximum</li><li>Upscaler x4</li>`
      : `<li>500 vidéos par jour, 8K si disponible</li><li>Lots de 200 images maximum</li><li>Membres d'équipe illimités</li><li>API &amp; webhooks inclus</li>`;
  return {
    subject: `Votre plan ${plan} Webgiverse Drop est activé`,
    html: emailLayout(
      `<h1 style="margin:0 0 12px;font-size:22px;color:${TEXT_DARK};">Merci pour votre confiance, ${escapeHtml(name)} !</h1>
       <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:${TEXT_MUTED};">
         Votre licence a été validée : votre compte est désormais au plan
         <strong style="color:${BRAND_BLUE};">${plan === "PRO" ? "Pro Créateur" : "Agence"}</strong>.
       </p>
       <div style="background-color:${BG_LIGHT};border:1px solid ${BORDER};border-radius:10px;padding:16px 20px;margin:16px 0;">
         <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:${TEXT_MUTED};text-transform:uppercase;letter-spacing:1px;">Votre clé de licence</p>
         <p style="margin:0;font-size:18px;font-weight:700;color:${BRAND_BLUE};font-family:'Courier New',monospace;letter-spacing:1px;">${escapeHtml(licenseKey)}</p>
         <p style="margin:8px 0 0;font-size:12px;color:${TEXT_MUTED};">Conservez cette clé : elle réactive votre plan à tout moment dans Paramètres.</p>
       </div>
       <p style="margin:0 0 4px;font-size:14px;font-weight:700;color:${TEXT_DARK};">Vos avantages :</p>
       <ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.8;color:${TEXT_MUTED};">${perks}</ul>
       ${primaryButton("https://webgiverse.com/dashboard", "Profiter de mon plan")}`
    ),
  };
}

/** Échappe les caractères HTML sensibles (noms, emails, clés…) */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** URL de base de l'application (emails, OAuth callbacks) */
export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
