"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  IconDownload,
  IconPhoto,
  IconDeviceSdCard,
  IconHistory,
  IconArrowRight,
  IconVideo,
  IconMusic,
  IconPhotoEdit,
} from "@tabler/icons-react";
import { useBatchStore } from "@/lib/batch-store";
import { KanbanBoard } from "@/components/dashboard/kanban-board";
import { UniversalDropzone } from "@/components/dashboard/universal-dropzone";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { VIDEO_PLATFORM_ICON_BY_ID, DEFAULT_VIDEO_PLATFORM_ICON } from "@/components/dashboard/platform-icons";

interface Stats {
  videosExtracted: number;
  audiosExtracted: number;
  imagesProcessed: number;
  bytesSaved: number;
  bytesSavedLabel: string;
  recent: Array<{
    id: string;
    mediaType: "VIDEO" | "AUDIO" | "IMAGE";
    tool: string;
    title: string;
    platform: string | null;
    thumbnailUrl: string | null;
    outputFormat: string | null;
    fileCount: number;
    createdAt: string;
  }>;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

export function DashboardOverview({ userName }: { userName: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const tasks = useBatchStore((s) => s.tasks);

  useEffect(() => {
    let alive = true;
    fetch("/api/stats")
      .then((r) => r.json())
      .then((data) => {
        if (alive) {
          setStats(data);
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
    return () => {
      alive = false;
    };
  }, [tasks.length]);

  const kpis = [
    {
      label: "Vidéos extraites",
      value: stats?.videosExtracted ?? 0,
      icon: IconDownload,
      color: "#1D4ED8",
      bg: "bg-[#EFF6FF] dark:bg-[#16203A]",
    },
    {
      label: "Images traitées",
      value: stats?.imagesProcessed ?? 0,
      icon: IconPhoto,
      color: "#6D28D9",
      bg: "bg-[#F5F3FF] dark:bg-[#2A1B4D]",
    },
    {
      label: "Audios convertis",
      value: stats?.audiosExtracted ?? 0,
      icon: IconMusic,
      color: "#059669",
      bg: "bg-[#ECFDF5] dark:bg-[#0D1E17]",
    },
    {
      label: "Espace économisé",
      value: stats?.bytesSavedLabel ?? "0 Mo",
      icon: IconDeviceSdCard,
      color: "#D97706",
      bg: "bg-[#FFFBEB] dark:bg-[#271A05]",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bonjour {userName.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-muted-foreground">
          Votre workspace Webgiverse Drop — téléchargez, éditez, suivez.
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-net"
          >
            <span className={`flex size-10 items-center justify-center rounded-xl ${kpi.bg}`}>
              <kpi.icon size={20} style={{ color: kpi.color }} />
            </span>
            {loading ? (
              <Skeleton className="mt-4 h-8 w-20" />
            ) : (
              <div className="mt-4 text-3xl font-bold tracking-tight" style={{ color: kpi.color }}>
                {kpi.value}
              </div>
            )}
            <div className="mt-1 text-sm text-muted-foreground">{kpi.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Dropzone universelle + raccourcis */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UniversalDropzone />
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
          <h2 className="text-lg font-semibold">Raccourcis</h2>
          <p className="text-sm text-muted-foreground">Accès direct aux outils les plus utilisés</p>
          <div className="mt-4 space-y-2">
            {[
              { href: "/dashboard/video", icon: IconVideo, label: "Téléchargeur Vidéo", desc: "MP4, MP3, miniature" },
              { href: "/dashboard/images/compress-image", icon: IconPhoto, label: "Compresser images", desc: "par lot" },
              { href: "/dashboard/images/remove-background", icon: IconPhotoEdit, label: "Supprimer arrière-plan", desc: "PNG transparent" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 hover:border-[#1D4ED8] transition-colors"
              >
                <span className="flex size-9 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#16203A]">
                  <item.icon size={17} className="text-[#1D4ED8]" />
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="block text-xs text-muted-foreground">{item.desc}</span>
                </span>
                <IconArrowRight size={15} className="text-muted-foreground" />
              </Link>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-border bg-background p-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Paramètres rapides
            </div>
            <div className="space-y-1.5">
              <Link href="/dashboard/settings" className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
                Clé de licence Chariow
              </Link>
              <Link href="/dashboard/settings" className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
                Nom d&apos;affichage du compte
              </Link>
              <Link href="/dashboard/history" className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground">
                Tout l&apos;historique
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Kanban */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <KanbanBoard />
      </div>

      {/* Historique récent */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Historique récent</h2>
            <p className="text-sm text-muted-foreground">Vos derniers médias traités</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/history">
              <IconHistory size={14} /> Tout voir
            </Link>
          </Button>
        </div>

        {!loading && (!stats || stats.recent.length === 0) ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            Aucun média traité pour l&apos;instant — commencez par la zone d&apos;action rapide ci-dessus.
          </p>
        ) : (
          <div className="space-y-2">
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)
              : stats?.recent.map((item) => {
                  const PIcon = item.platform
                    ? (VIDEO_PLATFORM_ICON_BY_ID[item.platform] ?? DEFAULT_VIDEO_PLATFORM_ICON)
                    : item.mediaType === "IMAGE"
                      ? IconPhoto
                      : item.mediaType === "AUDIO"
                        ? IconMusic
                        : IconVideo;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#16203A]">
                        <PIcon size={16} className="text-[#1D4ED8]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.tool} · {item.fileCount > 1 ? `${item.fileCount} fichiers · ` : ""}
                          {item.outputFormat?.toUpperCase()}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(item.createdAt)}</span>
                    </div>
                  );
                })}
          </div>
        )}
      </div>
    </div>
  );
}
