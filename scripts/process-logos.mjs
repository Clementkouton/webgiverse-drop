/**
 * Traitement des logos officiels Webgiverse Drop (fournis par le client).
 * - « webgiverse drop.jpg »        : logo complet (damier JPEG incrusté -> alpha réel)
 * - « webgiverse drop favicon.jpg »: marque « W » sur fond blanc -> transparent
 * Sorties dans public/ : logo.png (720x200), logo-dark.png (variante mode sombre),
 * icon.png (256), icon-512.png (512) et src/app/icon.png (256).
 */
import sharp from "sharp";
import path from "path";
import fs from "fs";

const ROOT = path.resolve("/home/z/my-project");
const FULL = path.join(ROOT, "upload", "webgiverse drop.jpg");
const MARK = path.join(ROOT, "upload", "webgiverse drop favicon.jpg");
const PUB = path.join(ROOT, "public");

/** Remplit depuis les bords tous les pixels clairs quasi-neutres (damier blanc/gris) */
function clearBackground(data, w, h, minLum, maxSpread) {
  const visited = new Uint8Array(w * h);
  const queue = [];
  const push = (x, y) => {
    const i = y * w + x;
    if (!visited[i]) {
      visited[i] = 1;
      queue.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (queue.length > 0) {
    const i = queue.pop();
    const o = i * 4;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    const lum = Math.min(r, g, b);
    if (lum >= minLum && spread <= maxSpread) {
      data[o + 3] = 0;
      const x = i % w, y = (i / w) | 0;
      if (x > 0) push(x - 1, y);
      if (x < w - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < h - 1) push(x, y + 1);
    }
  }
  return data;
}

/** Variante mode sombre : wordmark entier en blanc (x > xRatio, y < 56 %), badge et W intacts */
function whiteWordmark(data, w, h, xRatio) {
  const xMin = Math.floor(w * xRatio);
  const yMax = Math.floor(h * 0.56);
  for (let y = 0; y < yMax; y++) {
    for (let x = xMin; x < w; x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] === 0) continue;
      const r = data[o], g = data[o + 1], b = data[o + 2];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      // Wordmark = pixels bleus/marins (dominante bleue) ; on les passe en blanc en gardant l'alpha
      if (spread > 8 && b >= g && b >= r) {
        data[o] = 241; data[o + 1] = 245; data[o + 2] = 249; // #F1F5F9
      }
    }
  }
  return data;
}

/** Passe finale : élimine les cases de damier enfermées entre les lettres.
 *  Nuances neutres (saturation quasi nulle) : gris 190-238 partout, blanc pur en zone texte. */
function removeCheckerResidue(data, w, h, xRatio) {
  const xText = Math.floor(w * xRatio);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (spread > 6) continue;
    const minLum = Math.min(r, g, b);
    const x = i % w;
    const isGray = minLum >= 190 && minLum <= 238;
    const isWhiteInText = minLum > 238 && x >= xText;
    if (isGray || isWhiteInText) data[o + 3] = 0;
  }
  return data;
}

async function extractTransparent(input, minLum, maxSpread, textRatio = null) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let px = clearBackground(data, info.width, info.height, minLum, maxSpread);
  if (textRatio !== null) px = recolorTextZone(px, info.width, info.height, textRatio);
  return sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

/** Trim puis place sur un canvas au ratio exact (letterbox transparent) */
async function fitTo(pngBuffer, targetW, targetH) {
  const trimmed = await sharp(pngBuffer).trim({ threshold: 8 }).png().toBuffer();
  const meta = await sharp(trimmed).metadata();
  const scale = Math.min(targetW / meta.width, targetH / meta.height);
  const newW = Math.max(1, Math.round(meta.width * scale));
  const newH = Math.max(1, Math.round(meta.height * scale));
  const resized = await sharp(trimmed).resize(newW, newH).png().toBuffer();
  return sharp({
    create: { width: targetW, height: targetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: resized, gravity: "center" }])
    .png()
    .toBuffer();
}

async function main() {
  // --- Logo complet : damier (blanc 255 / gris 196-200) -> transparence ---
  let logoRaw = await extractTransparent(FULL, 185, 14);
  {
    const { data, info } = await sharp(logoRaw).raw().toBuffer({ resolveWithObject: true });
    removeCheckerResidue(data, info.width, info.height, 0.36);
    logoRaw = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  }
  fs.writeFileSync(path.join(PUB, "logo.png"), await fitTo(logoRaw, 720, 200));
  // Variante mode sombre : wordmark blanc (x > 36 %), badge « Drop » et W conservés
  {
    const { data, info } = await sharp(logoRaw).raw().toBuffer({ resolveWithObject: true });
    whiteWordmark(data, info.width, info.height, 0.36);
    const buf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    fs.writeFileSync(path.join(PUB, "logo-dark.png"), await fitTo(buf, 720, 200));
  }

  // --- Marque W : fond blanc -> transparence, carré ---
  const markRaw = await extractTransparent(MARK, 235, 12);
  const icon512 = await fitTo(markRaw, 512, 512);
  fs.writeFileSync(path.join(PUB, "icon-512.png"), icon512);
  fs.writeFileSync(path.join(PUB, "icon.png"), await sharp(icon512).resize(256, 256).png().toBuffer());
  fs.writeFileSync(path.join(ROOT, "src", "app", "icon.png"), await sharp(icon512).resize(256, 256).png().toBuffer());

  for (const f of ["logo.png", "logo-dark.png", "icon.png", "icon-512.png"]) {
    const m = await sharp(path.join(PUB, f)).metadata();
    console.log(`${f}: ${m.width}x${m.height} ${(fs.statSync(path.join(PUB, f)).size / 1024).toFixed(1)} Ko`);
  }
  console.log("OK src/app/icon.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
