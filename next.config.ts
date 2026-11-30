import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pas de output: "standalone" — inutile sur Vercel (le runtime Next est géré
  // par la plateforme). Les binaires yt-dlp/ffmpeg ne sont plus des dépendances :
  // toute la partie vidéo est déléguée au Worker Render (PILIER 2).
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  serverExternalPackages: ["bcryptjs", "@prisma/client"],
  allowedDevOrigins: ["space-z.ai", "*.space-z.ai"],
  images: {
    // Miniatures de tous les réseaux sociaux (YouTube, TikTok, Instagram, X...)
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
