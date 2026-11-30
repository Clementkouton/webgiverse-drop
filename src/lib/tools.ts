export interface ImageTool {
  slug: string;
  name: string;
  shortDesc: string;
  category: ToolCategory;
  batch: boolean;
  icon: string; // nom d'icône Tabler (résolu côté client)
}

export type ToolCategory = "optimiser" | "creer" | "modifier" | "convertir" | "securite";

export const TOOL_CATEGORIES: {
  id: ToolCategory;
  label: string;
  description: string;
}[] = [
  { id: "optimiser", label: "Optimiser", description: "Allégez et améliorez vos images sans perte visible" },
  { id: "creer", label: "Créer", description: "Éditeur photos, mèmes et captures de pages web" },
  { id: "modifier", label: "Modifier", description: "Recadrer, pivoter et appliquer un filigrane" },
  { id: "convertir", label: "Convertir", description: "Conversions JPG dans tous les sens et GIF animé" },
  { id: "securite", label: "Sécurité", description: "Détourage et anonymisation des visages / zones sensibles" },
];

/** Les 13 outils de la suite Image (100 % du cahier des charges iLoveIMG) */
export const IMAGE_TOOLS: ImageTool[] = [
  {
    slug: "compress-image",
    name: "Compresser IMAGE",
    shortDesc: "Réduisez le poids de vos JPG, PNG, SVG et GIF sans perte visuelle visible.",
    category: "optimiser",
    batch: true,
    icon: "IconArrowsMinimize",
  },
  {
    slug: "resize-image",
    name: "Redimensionner IMAGE",
    shortDesc: "Modifiez les dimensions en pixels ou en pourcentage, avec verrouillage des proportions.",
    category: "optimiser",
    batch: true,
    icon: "IconResize",
  },
  {
    slug: "upscale-image",
    name: "Améliorer l'image (Upscaler)",
    shortDesc: "Agrandissez la résolution x2 ou x4 en préservant la netteté des contours.",
    category: "optimiser",
    batch: true,
    icon: "IconArrowsDiagonal",
  },
  {
    slug: "edit-photo",
    name: "Éditeur de photos",
    shortDesc: "Canvas interactif : texte, filtres de couleur, cadres, formes et autocollants.",
    category: "creer",
    batch: false,
    icon: "IconPhotoEdit",
  },
  {
    slug: "meme-generator",
    name: "Générateur de Mèmes",
    shortDesc: "Texte supérieur/inférieur style Impact avec contour, sur votre image ou un modèle.",
    category: "creer",
    batch: false,
    icon: "IconMoodSmile",
  },
  {
    slug: "html-to-image",
    name: "HTML en IMAGE",
    shortDesc: "Collez du code HTML ou une URL de page web et exportez le rendu en JPG, PNG ou SVG.",
    category: "creer",
    batch: false,
    icon: "IconCode",
  },
  {
    slug: "crop-image",
    name: "Recadrer IMAGE",
    shortDesc: "Recadrage interactif à la souris : 1:1, 16:9, 4:5 Instagram, 9:16 Story ou pixels manuels.",
    category: "modifier",
    batch: true,
    icon: "IconCrop",
  },
  {
    slug: "rotate-image",
    name: "Faire pivoter IMAGE",
    shortDesc: "Rotation 90°, 180°, 270°, miroir H/V et filtre intelligent paysage/portrait.",
    category: "modifier",
    batch: true,
    icon: "IconRotate",
  },
  {
    slug: "watermark-image",
    name: "Ajouter un filigrane",
    shortDesc: "Filigrane texte ou logo par lot : police, opacité, rotation et grille de position 3x3.",
    category: "modifier",
    batch: true,
    icon: "IconShieldLock",
  },
  {
    slug: "convert-to-jpg",
    name: "Convertir en JPG",
    shortDesc: "PNG, GIF, TIF, SVG, WEBP, AVIF → JPG universel, traitement par lot.",
    category: "convertir",
    batch: true,
    icon: "IconFileDescription",
  },
  {
    slug: "convert-from-jpg",
    name: "Convertir depuis JPG",
    shortDesc: "JPG → PNG ou GIF, avec mode Créateur de GIF animé à partir de plusieurs images.",
    category: "convertir",
    batch: true,
    icon: "IconFileZip",
  },
  {
    slug: "remove-background",
    name: "Supprimer l'arrière-plan",
    shortDesc: "Détection automatique du fond par analyse des couleurs de bord → PNG transparent.",
    category: "securite",
    batch: true,
    icon: "IconEraser",
  },
  {
    slug: "blur-face",
    name: "Flouter visage / zone",
    shortDesc: "Flou gaussien ou pixellisation sur les visages, plaques et données privées (sélection rectangle).",
    category: "securite",
    batch: true,
    icon: "IconEyeOff",
  },
];

export function getTool(slug: string): ImageTool | undefined {
  return IMAGE_TOOLS.find((t) => t.slug === slug);
}

export function getToolsByCategory(category: ToolCategory): ImageTool[] {
  return IMAGE_TOOLS.filter((t) => t.category === category);
}

/** Métadonnées des plateformes vidéo supportées */
export const VIDEO_PLATFORMS = [
  { id: "youtube", name: "YouTube", color: "#FF0000", domains: ["youtube.com", "youtu.be"] },
  { id: "tiktok", name: "TikTok", color: "#010101", domains: ["tiktok.com", "vm.tiktok.com"] },
  { id: "instagram", name: "Instagram", color: "#E1306C", domains: ["instagram.com", "instagr.am"] },
  { id: "facebook", name: "Facebook", color: "#1877F2", domains: ["facebook.com", "fb.watch", "fb.com"] },
  { id: "twitter", name: "X / Twitter", color: "#0F172A", domains: ["twitter.com", "x.com", "t.co"] },
  { id: "pinterest", name: "Pinterest", color: "#BD081C", domains: ["pinterest.com", "pin.it"] },
  { id: "reddit", name: "Reddit", color: "#FF4500", domains: ["reddit.com", "redd.it"] },
] as const;

export type PlatformId = (typeof VIDEO_PLATFORMS)[number]["id"];

export function detectPlatform(url: string): PlatformId | null {
  let host: string;
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return null;
    host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
  for (const p of VIDEO_PLATFORMS) {
    if (p.domains.some((d) => host === d || host.endsWith("." + d))) return p.id;
  }
  return null;
}
