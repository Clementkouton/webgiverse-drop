/* Génère les logos Webgiverse Drop (aplat franc, sans dégradé) :
 * - public/logo.png       (light, 720x200 -> affiché 180x50)
 * - public/logo-dark.png  (variante pour fonds sombres)
 * - public/icon.png       (favicon 64x64, goutte seule)
 * - public/icon-512.png   (PWA/og 512x512)
 */
const sharp = require("sharp");

const dropIcon = (fill) => `
  <path d="M100 14 C 100 14 34 92 34 132 a66 66 0 0 0 132 0 C 200 92 166 46 118 22 Z" fill="${fill}"/>
  <circle cx="141" cy="150" r="15" fill="#6D28D9"/>
  <path d="M72 128 a28 30 0 0 0 14 26" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.9"/>
`;

function wordmark(textColor, brandColor) {
  return `
  <text x="228" y="112" font-family="Noto Sans SC" font-weight="700" font-size="74" fill="${textColor}" letter-spacing="-1">Webgiverse</text>
  <text x="231" y="180" font-family="Noto Sans SC" font-weight="700" font-size="44" fill="${brandColor}" letter-spacing="16">DROP</text>`;
}

const svgLight = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="200" viewBox="0 0 720 200">
  ${dropIcon("#1D4ED8")}
  ${wordmark("#0F172A", "#1D4ED8")}
</svg>`;

const svgDark = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="200" viewBox="0 0 720 200">
  ${dropIcon("#3B82F6")}
  ${wordmark("#F8FAFC", "#60A5FA")}
</svg>`;

const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
  <rect width="200" height="200" rx="44" fill="#0F172A"/>
  ${dropIcon("#3B82F6")}
</svg>`;

(async () => {
  await sharp(Buffer.from(svgLight)).png().toFile("/home/z/my-project/public/logo.png");
  await sharp(Buffer.from(svgDark)).png().toFile("/home/z/my-project/public/logo-dark.png");
  await sharp(Buffer.from(svgIcon)).resize(64, 64).png().toFile("/home/z/my-project/public/icon.png");
  await sharp(Buffer.from(svgIcon)).resize(512, 512).png().toFile("/home/z/my-project/public/icon-512.png");
  console.log("Logos générés");
})();
