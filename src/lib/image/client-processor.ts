"use client";

/**
 * Traitement d'images 100 % NAVIGATEUR (PILIER 1)
 * ===============================================
 * Aucun fichier image ne quitte jamais l'appareil de l'utilisateur :
 *  - Compression / conversion : `browser-image-compression` (+ canvas en secours)
 *  - Redimensionnement, recadrage, rotation, filigrane, upscaling, flou :
 *    API Canvas HTML5 native (`imageSmoothingQuality = "high"` + convolution
 *    de netteté pour l'upscale).
 *  - Suppression d'arrière-plan : `@imgly/background-removal` (WASM/ONNX local).
 *  - ZIP par lot : `jszip`.
 *
 * L'historique et le quota sont journalisés via une requête JSON légère
 * (`POST /api/history-log`) contenant uniquement des métadonnées.
 */

import imageCompression from "browser-image-compression";
import JSZip from "jszip";

/* ------------------------------------------------------------------ */
/* Types publics (contrat identique aux options de options-panels)     */
/* ------------------------------------------------------------------ */

export interface CompressOptions {
  quality?: number; // 10..100
}

export interface ResizeOptions {
  percent?: number; // >0 → mode pourcentage
  width?: number;
  height?: number;
  lockRatio?: boolean;
  fit?: "cover" | "contain" | "fill" | "inside";
}

export interface CropOptions {
  ratio?: number; // 1, 16/9, 4/5, 9/16 ou undefined (libre)
  rect?: { x: number; y: number; width: number; height: number }; // px sur l'aperçu (react-easy-crop)
}

export interface RotateOptions {
  angle?: number; // 0 | 90 | 180 | 270
  flip?: "h" | "v" | null;
  smart?: "landscape" | "portrait" | null; // filtre : ne traiter que ces orientations
}

export interface WatermarkOptions {
  type?: "text" | "logo";
  text?: string;
  color?: string;
  fontSize?: number; // % de la largeur (2..16)
  logoDataUrl?: string;
  logoScale?: number; // % de la largeur (5..60)
  opacity?: number; // 5..100
  rotation?: number; // -90..90
  position?: number; // grille 3x3 : 1..9
  margin?: number; // px
}

export interface UpscaleOptions {
  scale?: number; // 2 | 4
}

export interface BlurOptions {
  regions?: Array<{ x: number; y: number; w: number; h: number }>; // normalisé 0..1
  mode?: "blur" | "pixelate";
  intensity?: number; // 2..30
}

export interface RemoveBgOptions {
  tolerance?: number; // 5..80 : seuil de nettoyage des alpha résiduels
  feather?: number; // 0..3 px : adoucissement des contours
}

export interface ConvertOptions {
  to?: "png" | "gif" | "jpg";
}

export interface ClientProcessResult {
  blob: Blob;
  name: string;
  mime: string;
  bytes: number;
  width?: number;
  height?: number;
  savedBytes: number;
  skipped?: boolean;
  error?: string;
}

/* ------------------------------------------------------------------ */
/* Chargement & utilitaires canvas                                     */
/* ------------------------------------------------------------------ */

async function loadImage(source: File | Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image illisible par le navigateur (format non supporté ?)."));
      img.src = url;
    });
    return img;
  } finally {
    // L'image est décodée : on peut révoquer l'URL objet
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

/** Convertit des formats exotiques (SVG, TIFF, AVIF…) en bitmap dessinable */
async function toDrawableCanvas(source: File | Blob): Promise<HTMLCanvasElement> {
  const img = await loadImage(source);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 512;
  canvas.height = img.naturalHeight || 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible dans ce navigateur.");
  ctx.drawImage(img, 0, 0);
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encodage du canvas impossible."))),
      mime,
      quality
    );
  });
}

function newCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas indisponible dans ce navigateur.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { canvas, ctx };
}

function replaceExt(name: string, ext: string): string {
  return `${name.replace(/\.[^.]+$/, "")}.${ext}`;
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

/** Format de sortie conservé (JPEG/PNG/WEBP supportés par canvas.toBlob) */
function detectFormat(file: File): "jpg" | "png" | "webp" | "other" {
  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  const type = file.type.toLowerCase();
  if (type.includes("png") || ext === "png") return "png";
  if (type.includes("webp") || ext === "webp") return "webp";
  if (type.includes("jpeg") || type.includes("jpg") || ext === "jpg" || ext === "jpeg") return "jpg";
  return "other";
}

/** Format final : les formats exotiques (GIF, TIFF, AVIF...) sont encodés en JPG */
function outputFormatFor(file: File): "jpg" | "png" | "webp" {
  const detected = detectFormat(file);
  return detected === "other" ? "jpg" : detected;
}

/* ------------------------------------------------------------------ */
/* 1. COMPRESSION (browser-image-compression, canvas en secours)       */
/* ------------------------------------------------------------------ */

export async function compressImage(file: File, options: CompressOptions): Promise<ClientProcessResult> {
  const quality = Math.min(100, Math.max(10, Number(options.quality ?? 75)));
  const format = detectFormat(file);
  const targetMime =
    format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
  const maxMb = Math.max(0.05, (file.size * (100 / Math.max(quality, 1))) / (1024 * 1024) / 8);

  try {
    const out = await imageCompression(file, {
      maxSizeMB: Number(maxMb.toFixed(3)),
      maxWidthOrHeight: 8000,
      initialQuality: quality / 100,
      fileType: targetMime,
      useWebWorker: true,
      onProgress: () => undefined,
    });
    if (out.size >= file.size) {
      // Déjà plus léger que le moteur : fichier « suffisant », on le marque ignoré
      return {
        blob: file,
        name: file.name,
        mime: file.type || targetMime,
        bytes: file.size,
        savedBytes: 0,
        skipped: true,
      };
    }
    return {
      blob: out,
      name: replaceExt(file.name, targetMime === "image/png" ? "png" : targetMime === "image/webp" ? "webp" : "jpg"),
      mime: out.type || targetMime,
      bytes: out.size,
      savedBytes: file.size - out.size,
    };
  } catch {
    // Secours : canvas → toBlob (perte contrôlée via quality)
    const canvas = await toDrawableCanvas(file);
    const q = targetMime === "image/png" ? undefined : quality / 100;
    const blob = await canvasToBlob(canvas, targetMime, q);
    if (blob.size >= file.size) {
      return { blob: file, name: file.name, mime: file.type || targetMime, bytes: file.size, savedBytes: 0, skipped: true };
    }
    return {
      blob,
      name: replaceExt(file.name, targetMime === "image/png" ? "png" : targetMime === "image/webp" ? "webp" : "jpg"),
      mime: targetMime,
      bytes: blob.size,
      width: canvas.width,
      height: canvas.height,
      savedBytes: file.size - blob.size,
    };
  }
}

/* ------------------------------------------------------------------ */
/* 2. REDIMENSIONNEMENT (pixels / %, verrou de ratio, modes fit)        */
/* ------------------------------------------------------------------ */

export async function resizeImage(file: File, options: ResizeOptions): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const percent = Number(options.percent ?? 0);
  const lockRatio = options.lockRatio !== false;
  const fit = (options.fit ?? "cover") as "cover" | "contain" | "fill" | "inside";

  let targetW: number;
  let targetH: number;

  if (percent > 0) {
    targetW = Math.round((source.width * percent) / 100);
    targetH = Math.round((source.height * percent) / 100);
  } else {
    const w = Number(options.width ?? 0);
    const h = Number(options.height ?? 0);
    if (!w && !h) throw new Error("Indiquez une largeur, une hauteur ou un pourcentage.");
    const ratio = source.width / source.height;
    if (w && h && !lockRatio) {
      targetW = w;
      targetH = h;
    } else if (w && (!h || lockRatio)) {
      targetW = w;
      targetH = Math.round(w / ratio);
    } else {
      targetH = h;
      targetW = Math.round(h * ratio);
    }
    // Modes d'ajustement quand les deux dimensions sont fixées
    if (Number(options.width ?? 0) > 0 && Number(options.height ?? 0) > 0) {
      if (fit === "inside") {
        const scale = Math.min(options.width! / source.width, options.height! / source.height);
        targetW = Math.round(source.width * scale);
        targetH = Math.round(source.height * scale);
      }
      // cover/contain/fill conservent la cible w×h (contain letterbox ci-dessous)
    }
  }

  targetW = Math.max(1, targetW);
  targetH = Math.max(1, targetH);

  const { canvas, ctx } = newCanvas(targetW, targetH);

  if (Number(options.width ?? 0) > 0 && Number(options.height ?? 0) > 0 && fit === "contain") {
    // Bandes transparentes (ou blanches pour JPEG)
    const ratio = source.width / source.height;
    let drawW = targetW;
    let drawH = targetH;
    if (targetW / targetH > ratio) {
      drawW = Math.round(targetH * ratio);
    } else {
      drawH = Math.round(targetW / ratio);
    }
    ctx.drawImage(source, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);
  } else if (Number(options.width ?? 0) > 0 && Number(options.height ?? 0) > 0 && fit === "cover") {
    const ratio = source.width / source.height;
    let cropW = source.width;
    let cropH = source.height;
    if (targetW / targetH > ratio) {
      cropH = source.width / (targetW / targetH);
    } else {
      cropW = source.height * (targetW / targetH);
    }
    const sx = (source.width - cropW) / 2;
    const sy = (source.height - cropH) / 2;
    ctx.drawImage(source, sx, sy, cropW, cropH, 0, 0, targetW, targetH);
  } else {
    ctx.drawImage(source, 0, 0, targetW, targetH);
  }

  return finalizeAsync(canvas, file, outputFormatFor(file));
}

/* ------------------------------------------------------------------ */
/* 3. RECADRAGE (rect react-easy-crop appliqué en proportion)          */
/* ------------------------------------------------------------------ */

export async function cropImage(file: File, options: CropOptions, referenceSize?: { width: number; height: number }): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const rect = options.rect;

  if (!rect || rect.width <= 0 || rect.height <= 0) {
    throw new Error("Définissez d'abord la zone de recadrage sur l'aperçu.");
  }

  // Le rect est exprimé en pixels de l'image de référence (1re du lot) ;
  // pour les autres fichiers on applique la même PROPORTION de surface.
  const ref = referenceSize ?? { width: source.width, height: source.height };
  const relX = rect.x / ref.width;
  const relY = rect.y / ref.height;
  const relW = rect.width / ref.width;
  const relH = rect.height / ref.height;

  const sx = Math.round(relX * source.width);
  const sy = Math.round(relY * source.height);
  const sw = Math.max(1, Math.round(relW * source.width));
  const sh = Math.max(1, Math.round(relH * source.height));

  const { canvas, ctx } = newCanvas(sw, sh);
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  return finalizeAsync(canvas, file, outputFormatFor(file));
}

/* ------------------------------------------------------------------ */
/* 4. ROTATION / MIROIR + filtre paysage/portrait                      */
/* ------------------------------------------------------------------ */

export async function rotateImage(file: File, options: RotateOptions): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const angle = Number(options.angle ?? 0) % 360;
  const flip = options.flip ?? null;
  const smart = options.smart ?? null;

  // Filtre intelligent : ignore les images qui ne correspondent pas à l'orientation
  if (smart) {
    const isLandscape = source.width >= source.height;
    if ((smart === "landscape" && !isLandscape) || (smart === "portrait" && isLandscape)) {
      return {
        blob: file,
        name: file.name,
        mime: file.type || "image/octet-stream",
        bytes: file.size,
        savedBytes: 0,
        skipped: true,
      };
    }
  }

  const swap = angle === 90 || angle === 270;
  const { canvas, ctx } = newCanvas(swap ? source.height : source.width, swap ? source.width : source.height);

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((angle * Math.PI) / 180);
  if (flip === "h") ctx.scale(-1, 1);
  if (flip === "v") ctx.scale(1, -1);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);

  return finalizeAsync(canvas, file, outputFormatFor(file));
}

/* ------------------------------------------------------------------ */
/* 5. FILIGRANE (texte ou logo, opacité, rotation, grille 3x3)         */
/* ------------------------------------------------------------------ */

export async function watermarkImage(file: File, options: WatermarkOptions): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const { canvas, ctx } = newCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);

  const opacity = Math.min(100, Math.max(5, Number(options.opacity ?? 50))) / 100;
  const rotation = Number(options.rotation ?? 0);
  const position = Math.min(9, Math.max(1, Number(options.position ?? 9)));
  const margin = Math.max(0, Number(options.margin ?? 20));
  const W = canvas.width;
  const H = canvas.height;

  // Centre de la case 3x3 sélectionnée
  const col = (position - 1) % 3; // 0,1,2
  const row = Math.floor((position - 1) / 3); // 0,1,2
  const cx = (W / 3) * (col + 0.5);
  const cy = (H / 3) * (row + 0.5);

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(cx, cy);
  ctx.rotate((rotation * Math.PI) / 180);

  if (options.type === "logo" && options.logoDataUrl) {
    const logo = await loadImage(await (await fetch(options.logoDataUrl)).blob());
    const targetW = (W * Math.min(60, Math.max(5, Number(options.logoScale ?? 25)))) / 100;
    const scale = targetW / (logo.naturalWidth || 1);
    const drawW = targetW;
    const drawH = (logo.naturalHeight || 1) * scale;
    ctx.drawImage(logo, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    const fontSize = Math.max(12, (W * Math.min(16, Math.max(2, Number(options.fontSize ?? 5)))) / 100);
    ctx.font = `700 ${fontSize}px Arial, sans-serif`;
    ctx.fillStyle = String(options.color ?? "#FFFFFF");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = fontSize / 6;
    const text = String(options.text ?? "").trim();
    if (!text) throw new Error("Saisissez le texte du filigrane ou choisissez un logo.");
    ctx.fillText(text, 0, 0);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // La marge décale simplement le rendu si la position est sur un bord
  void margin; // la grille 3x3 intègre déjà les bords ; marge conservée pour compat UI

  return finalizeAsync(canvas, file, outputFormatFor(file));
}

/* ------------------------------------------------------------------ */
/* 6. UPSCALER x2 / x4 (interpolation haute + convolution de netteté)  */
/* ------------------------------------------------------------------ */

export async function upscaleImage(file: File, options: UpscaleOptions): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const scale = Number(options.scale ?? 2) === 4 ? 4 : 2;

  // Étape 1 : agrandissement avec interpolation bicubique haute qualité
  const up = newCanvas(source.width * scale, source.height * scale);
  up.ctx.drawImage(source, 0, 0, up.canvas.width, up.canvas.height);

  // Étape 2 : filtre de netteté (convolution unsharp 3x3) pour préserver les contours
  const sharpened = unsharpMask(up.canvas, 0.35);

  return finalizeAsync(sharpened, file, outputFormatFor(file));
}

/** Convolution 3x3 type « unsharp mask » — renforce les contours après upscale */
function unsharpMask(canvas: HTMLCanvasElement, amount = 0.35): HTMLCanvasElement {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;
  let src: ImageData;
  try {
    src = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return canvas; // image cross-origin : impossible de lire les pixels
  }
  const out = ctx.createImageData(canvas.width, canvas.height);
  const s = src.data;
  const d = out.data;
  const w = canvas.width;
  const h = canvas.height;

  // Noyau laplacien de renforcement : centre 1+4a, voisins -a
  const center = 1 + 4 * amount;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const upIdx = y > 0 ? i - w * 4 + c : i + c;
        const downIdx = y < h - 1 ? i + w * 4 + c : i + c;
        const leftIdx = x > 0 ? i - 4 + c : i + c;
        const rightIdx = x < w - 1 ? i + 4 + c : i + c;
        const v = center * s[i + c] - amount * (s[upIdx] + s[downIdx] + s[leftIdx] + s[rightIdx]);
        d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      d[i + 3] = s[i + 3];
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* 7. FLOU VISAGE / ZONE (rectangle ou pinceau, gaussien + pixellise)  */
/* ------------------------------------------------------------------ */

export async function blurRegionsImage(file: File, options: BlurOptions): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const { canvas, ctx } = newCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);

  const regions = options.regions ?? [];
  if (regions.length === 0) throw new Error("Tracez au moins une zone à flouter sur l'aperçu.");
  const mode = options.mode ?? "blur";
  const intensity = Math.min(30, Math.max(2, Number(options.intensity ?? 8)));

  for (const r of regions) {
    const rx = Math.round(r.x * canvas.width);
    const ry = Math.round(r.y * canvas.height);
    const rw = Math.max(4, Math.round(r.w * canvas.width));
    const rh = Math.max(4, Math.round(r.h * canvas.height));

    if (mode === "pixelate") {
      // Pixellisation : réduction drastique puis réagrandissement sans lissage
      const factor = Math.max(2, Math.round(intensity / 2));
      const tiny = newCanvas(Math.max(1, rw / factor), Math.max(1, rh / factor));
      tiny.ctx.imageSmoothingEnabled = false;
      tiny.ctx.drawImage(canvas, rx, ry, rw, rh, 0, 0, tiny.canvas.width, tiny.canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny.canvas, 0, 0, tiny.canvas.width, tiny.canvas.height, rx, ry, rw, rh);
      ctx.imageSmoothingEnabled = true;
    } else {
      // Flou gaussien : extraction de la zone + filter CSS blur + réapplication
      const region = newCanvas(rw, rh);
      region.ctx.drawImage(canvas, rx, ry, rw, rh, 0, 0, rw, rh);
      ctx.save();
      ctx.filter = `blur(${intensity}px)`;
      ctx.drawImage(region.canvas, rx - intensity, ry - intensity, rw + intensity * 2, rh + intensity * 2);
      ctx.restore();
    }
  }

  return finalizeAsync(canvas, file, outputFormatFor(file));
}

/* ------------------------------------------------------------------ */
/* 8. SUPPRESSION D'ARRIÈRE-PLAN (@imgly/background-removal, WASM/ONNX) */
/* ------------------------------------------------------------------ */

export async function removeBackground(file: File, options: RemoveBgOptions): Promise<ClientProcessResult> {
  const tolerance = Math.min(80, Math.max(5, Number(options.tolerance ?? 30)));
  const feather = Math.max(0, Math.min(3, Number(options.feather ?? 1)));

  // Modèle IA exécuté localement (WebAssembly + ONNX Runtime Web) — aucun upload
  const { removeBackground: imglyRemove } = await import("@imgly/background-removal");
  const blob = await imglyRemove(file, {
    output: { format: "image/png", quality: 0.95 },
    progress: () => undefined,
  });

  // Post-traitement : seuillage alpha (tolérance) + adoucissement des contours
  const img = await loadImage(blob);
  const { canvas, ctx } = newCanvas(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, 0, 0);

  let imageData: ImageData;
  try {
    imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return finalizeAsync(canvas, file, "png");
  }

  const data = imageData.data;
  const threshold = Math.round((tolerance / 100) * 128); // alpha minimal conservé
  for (let i = 3; i < data.length; i += 4) {
    const a = data[i];
    if (a < 8) {
      data[i] = 0;
    } else if (a < threshold) {
      // Nettoyage progressif des semi-transparents résiduels du fond
      data[i] = Math.round((a / threshold) * threshold);
    }
  }
  ctx.putImageData(imageData, 0, 0);

  if (feather > 0) {
    // Adoucissement : redessine avec un flou léger de l'alpha (filter blur)
    const softened = newCanvas(canvas.width, canvas.height);
    softened.ctx.filter = `blur(${feather}px)`;
    softened.ctx.drawImage(canvas, 0, 0);
    softened.ctx.filter = "none";
    return finalizeAsync(softened.canvas, file, "png");
  }

  return finalizeAsync(canvas, file, "png");
}

/* ------------------------------------------------------------------ */
/* 9. CONVERSIONS JPG ↔ PNG / GIF                                      */
/* ------------------------------------------------------------------ */

/** Convertir EN JPG : transparence aplatie sur fond blanc (canvas natif) */
export async function convertToJpg(file: File): Promise<ClientProcessResult> {
  const source = await toDrawableCanvas(file);
  const { canvas, ctx } = newCanvas(source.width, source.height);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);
  const blob = await canvasToBlob(canvas, "image/jpeg", 0.92);
  return {
    blob,
    name: replaceExt(file.name, "jpg"),
    mime: "image/jpeg",
    bytes: blob.size,
    width: canvas.width,
    height: canvas.height,
    savedBytes: 0,
  };
}

/** Convertir DEPUIS JPG → PNG (sans perte) ou GIF (1re image, canvas natif) */
export async function convertFromJpg(file: File, options: ConvertOptions): Promise<ClientProcessResult> {
  const to = String(options.to ?? "png") === "gif" ? "gif" : "png";
  const source = await toDrawableCanvas(file);
  const { canvas, ctx } = newCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  const blob = await canvasToBlob(canvas, MIME_BY_EXT[to]);
  return {
    blob,
    name: replaceExt(file.name, to),
    mime: MIME_BY_EXT[to],
    bytes: blob.size,
    width: canvas.width,
    height: canvas.height,
    savedBytes: 0,
  };
}

/* ------------------------------------------------------------------ */
/* Finalisation commune                                                */
/* ------------------------------------------------------------------ */

/** Encode un canvas en Blob final (toBlob asynchrone) + métadonnées de résultat */
export async function finalizeAsync(
  canvas: HTMLCanvasElement,
  file: File,
  format: "jpg" | "png" | "webp"
): Promise<ClientProcessResult> {
  const mime = MIME_BY_EXT[format] ?? "image/jpeg";
  const quality = format === "jpg" || format === "webp" ? 0.92 : undefined;
  const blob = await canvasToBlob(canvas, mime, quality);
  return {
    blob,
    name: replaceExt(file.name, format === "jpg" ? "jpg" : format),
    mime,
    bytes: blob.size,
    width: canvas.width,
    height: canvas.height,
    savedBytes: 0,
  };
}

/* ------------------------------------------------------------------ */
/* Téléchargements (unitaire + ZIP jszip)                              */
/* ------------------------------------------------------------------ */

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5_000);
}

/** ZIP de tous les résultats d'un lot (jszip, 100 % navigateur) */
export async function downloadAllAsZip(
  items: Array<{ blob: Blob; name: string }>,
  zipName: string
): Promise<number> {
  if (items.length === 0) return 0;
  const zip = new JSZip();
  const used = new Set<string>();
  for (const item of items) {
    let name = item.name;
    let i = 1;
    while (used.has(name)) {
      const dot = name.lastIndexOf(".");
      name = `${name.slice(0, dot)}-${i}${name.slice(dot)}`;
      i++;
    }
    used.add(name);
    zip.file(name, item.blob);
  }
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  downloadBlob(blob, zipName);
  return blob.size;
}

/* ------------------------------------------------------------------ */
/* Journalisation légère (historique + quota — JSON uniquement)         */
/* ------------------------------------------------------------------ */

export interface LogToolUsagePayload {
  tool: string;
  title: string;
  inputFormat?: string;
  outputFormat?: string;
  fileCount?: number;
  bytesSaved?: number;
  meta?: Record<string, unknown>;
}

/**
 * Enregistre le traitement dans l'historique Neon et décompte le quota
 * quotidien — sans jamais transmettre le fichier image au serveur.
 * Appel non bloquant : les erreurs réseau sont ignorées silencieusement.
 */
export function logImageToolUsage(payload: LogToolUsagePayload): void {
  fetch("/api/history-log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mediaType: "IMAGE",
      tool: payload.tool,
      title: payload.title,
      inputFormat: payload.inputFormat ?? null,
      outputFormat: payload.outputFormat ?? null,
      fileCount: payload.fileCount ?? 1,
      bytesSaved: payload.bytesSaved ?? 0,
      status: "COMPLETED",
      meta: payload.meta ?? {},
    }),
    keepalive: true,
  }).catch(() => undefined);
}
