import "server-only";

import net from "net";
import fs from "fs";
import path from "path";
import os from "os";

/**
 * Sécurité réseau Webgiverse Drop
 * ===============================
 * 1. assertSafePublicUrl : protection anti-SSRF pour toute URL soumise au
 *    serveur (routes vidéo /api/video/*, outil HTML en IMAGE, transcriptions).
 *    Bloque localhost, les hôtes .local, les IP privées / link-local / CGNAT,
 *    les credentials inline et les ports non standard.
 * 2. cleanupOldTempFiles : suppression des fichiers temporaires de plus de
 *    10 minutes dans le dossier dédié de os.tmpdir().
 */

const TMP_DIR_NAME = "webgiverse-drop";
export const TEMP_DIR = path.join(os.tmpdir(), TMP_DIR_NAME);
const TEMP_MAX_AGE_MS = 10 * 60 * 1000; // 10 minutes

export class UnsafeUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafeUrlError";
  }
}

function ipv4ToBytes(ip: string): number[] | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  const bytes: number[] = [];
  for (const part of parts) {
    const n = Number(part);
    if (!Number.isInteger(n) || n < 0 || n > 255) return null;
    bytes.push(n);
  }
  return bytes;
}

/** Détecte une IPv4 (ou IPv4-encapsulée) dans une plage privée / réservée */
function isPrivateIPv4(ip: string): boolean {
  const bytes = ipv4ToBytes(ip);
  if (!bytes) return false;
  const [a, b] = bytes;
  if (a === 0) return true; // 0.0.0.0/8 — « this network »
  if (a === 10) return true; // 10.0.0.0/8 — privé
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 — CGNAT
  if (a === 127) return true; // 127.0.0.0/8 — localhost
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 — link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 — privé
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 — privé
  if (a === 192 && b === 0) return true; // 192.0.0.0/24 + 192.0.2.0/24 (TEST-NET)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 — benchmark
  if (a >= 224) return true; // multicast + réservé (224-255)
  return false;
}

/** Résout un hôte et vérifie TOUTES les adresses obtenues (DNS rebinding inclus) */
async function resolveHostSafely(hostname: string): Promise<boolean> {
  // net.DefaultResolver n'existe pas en Edge ; cette lib n'est importée que côté Node.
  const { promisify } = await import("util");
  const dns = await import("dns");
  const lookup = promisify(dns.lookup);

  // Hôtes littéraux : validation directe
  if (net.isIP(hostname)) {
    if (hostname.includes(":")) {
      const lower = hostname.toLowerCase();
      if (
        lower === "::1" ||
        lower === "::" ||
        lower.startsWith("fc") ||
        lower.startsWith("fd") || // unique local fc00::/7
        lower.startsWith("fe80") || // link-local
        lower.startsWith("::ffff:127.") ||
        lower.startsWith("::ffff:10.") ||
        lower.startsWith("::ffff:192.168.") ||
        lower.startsWith("::ffff:169.254.") ||
        /^::ffff:(127|10|172|192|169|0)/.test(lower)
      ) {
        return false;
      }
      return true;
    }
    return !isPrivateIPv4(hostname);
  }

  try {
    const addresses = await lookup(hostname, { all: true, verbatim: true });
    if (addresses.length === 0) return false;
    for (const addr of addresses) {
      if (addr.family === 4 && isPrivateIPv4(addr.address)) return false;
      if (addr.family === 6) {
        const lower = addr.address.toLowerCase();
        if (lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80")) {
          return false;
        }
      }
    }
    return true;
  } catch {
    return false; // hôte introuvable : on refuse
  }
}

/**
 * Valide une URL soumise par un utilisateur avant tout traitement serveur.
 * Lève UnsafeUrlError si l'URL est interdite.
 */
export async function assertSafePublicUrl(rawUrl: string, allowedPorts: number[] = [80, 443]): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new UnsafeUrlError("URL malformée.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UnsafeUrlError("Seuls les protocoles http et https sont autorisés.");
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError("Les identifiants inline dans l'URL ne sont pas autorisés.");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const blockedHosts = ["localhost", "localhost.localdomain", "broadcasthost", "ip6-localhost", "ip6-loopback"];
  if (blockedHosts.includes(hostname) || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new UnsafeUrlError("Les adresses locales sont interdites.");
  }

  const port = url.port ? Number(url.port) : url.protocol === "https:" ? 443 : 80;
  if (!allowedPorts.includes(port)) {
    throw new UnsafeUrlError("Ce port réseau n'est pas autorisé.");
  }

  if (net.isIP(hostname)) {
    if (!(await resolveHostSafely(hostname))) {
      throw new UnsafeUrlError("Adresse IP interdite (réseau privé ou local détecté).");
    }
  } else {
    // Anti DNS-rebinding : la résolution est revérifiée avant chaque fetch applicatif
    if (!(await resolveHostSafely(hostname))) {
      throw new UnsafeUrlError("Impossible de résoudre cet hôte en adresse IP publique valide.");
    }
  }

  return url;
}

/** Variante booléenne pratique pour l'UI (outil HTML en IMAGE) */
export async function isSafePublicUrl(rawUrl: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await assertSafePublicUrl(rawUrl);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "URL interdite." };
  }
}

/**
 * Alias du cahier des charges : valide une URL externe soumise par un
 * utilisateur avant tout fetch serveur (anti-SSRF complet : localhost,
 * .local/.internal, IP privées 127.x/10.x/192.168.x/172.16-31.x/169.254.x,
 * anti DNS-rebinding, ports restreints). Lève UnsafeUrlError si interdite.
 */
export const validateSafeExternalUrl = assertSafePublicUrl;

/**
 * Supprime les fichiers temporaires vieux de plus de 10 minutes.
 * À appeler au début des routes de traitement (vidéo, transcription…).
 */
export function cleanupOldTempFiles(): number {
  try {
    if (!fs.existsSync(TEMP_DIR)) return 0;
    const now = Date.now();
    let removed = 0;
    for (const entry of fs.readdirSync(TEMP_DIR, { withFileTypes: true })) {
      const full = path.join(TEMP_DIR, entry.name);
      try {
        const stat = fs.statSync(full);
        if (now - stat.mtimeMs > TEMP_MAX_AGE_MS) {
          fs.rmSync(full, { recursive: true, force: true });
          removed += 1;
        }
      } catch {
        /* fichier déjà disparu : ignorer */
      }
    }
    if (removed > 0) console.log(`[security] ${removed} fichier(s) temporaire(s) expiré(s) supprimé(s)`);
    return removed;
  } catch {
    return 0;
  }
}

/** Crée un dossier temporaire unique pour un traitement (auto-nettoyé au bout de 10 min) */
export function createTempWorkspace(prefix = "job"): string {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  const dir = path.join(TEMP_DIR, `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
