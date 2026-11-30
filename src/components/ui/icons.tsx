"use client";

import {
  IconArrowsMinimize,
  IconResize,
  IconArrowsDiagonal,
  IconPhotoEdit,
  IconMoodSmile,
  IconCode,
  IconCrop,
  IconRotate,
  IconShieldLock,
  IconFileDescription,
  IconFileZip,
  IconEraser,
  IconEyeOff,
  IconVideo,
  IconMusic,
  IconHistory,
  IconSettings,
  IconLayoutDashboard,
  IconDownload,
  IconShieldCheck,
  type Icon as TablerIconType,
} from "@tabler/icons-react";

/**
 * Registre central des icônes Tabler utilisées dynamiquement
 * (métadonnées des outils dans src/lib/tools.ts, sidebar, etc.)
 */
export const ICON_REGISTRY: Record<string, TablerIconType> = {
  IconArrowsMinimize,
  IconResize,
  IconArrowsDiagonal,
  IconPhotoEdit,
  IconMoodSmile,
  IconCode,
  IconCrop,
  IconRotate,
  IconShieldLock,
  IconFileDescription,
  IconFileZip,
  IconEraser,
  IconEyeOff,
  IconVideo,
  IconMusic,
  IconHistory,
  IconSettings,
  IconLayoutDashboard,
  IconDownload,
  IconShieldCheck,
};

export function TablerIcon({
  name,
  size = 20,
  className,
  stroke = 1.75,
}: {
  name: string;
  size?: number;
  className?: string;
  stroke?: number;
}) {
  const IconComponent = ICON_REGISTRY[name];
  if (!IconComponent) return <IconVideo size={size} className={className} stroke={stroke} />;
  return <IconComponent size={size} className={className} stroke={stroke} />;
}

export type { TablerIconType };
