"use client";

import { IconBrandYoutube, IconBrandTiktok, IconBrandInstagram, IconBrandFacebook, IconBrandX, IconBrandPinterest, IconBrandReddit } from "@tabler/icons-react";
import { IconVideo } from "@tabler/icons-react";

/** Icônes Tabler par plateforme vidéo */
export const VIDEO_PLATFORM_ICON_BY_ID: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  youtube: IconBrandYoutube,
  tiktok: IconBrandTiktok,
  instagram: IconBrandInstagram,
  facebook: IconBrandFacebook,
  twitter: IconBrandX,
  pinterest: IconBrandPinterest,
  reddit: IconBrandReddit,
};

export const DEFAULT_VIDEO_PLATFORM_ICON = IconVideo;
