"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  IconDownload,
  IconPhoto,
  IconLoader2,
  IconPlayerPlay,
  IconBrandYoutube,
  IconBrandTiktok,
  IconBrandInstagram,
  IconBrandFacebook,
  IconBrandX,
  IconBrandPinterest,
  IconBrandReddit,
  IconCheck,
  IconHistory,
  IconSettings,
  IconLayoutDashboard,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PLATFORM_ICONS = [
  { icon: IconBrandYoutube, name: "YouTube" },
  { icon: IconBrandTiktok, name: "TikTok" },
  { icon: IconBrandInstagram, name: "Instagram" },
  { icon: IconBrandFacebook, name: "Facebook" },
  { icon: IconBrandX, name: "X / Twitter" },
  { icon: IconBrandPinterest, name: "Pinterest" },
  { icon: IconBrandReddit, name: "Reddit" },
];

export function LandingHero() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function analyzeUrl() {
    const trimmed = url.trim();
    if (!trimmed) {
      toast.error("Collez d'abord un lien de vidéo (YouTube, TikTok, Instagram…)");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await fetch("/api/video/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Lien non reconnu. Essayez un lien YouTube, TikTok, Instagram, Facebook, X, Pinterest ou Reddit.");
        return;
      }
      sessionStorage.setItem("wd_pending_url", trimmed);
      router.push("/dashboard/video");
    } catch {
      toast.error("Erreur réseau — vérifiez votre connexion.");
    } finally {
      setAnalyzing(false);
    }
  }

  function onDropImages(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length === 0) return;
    if (files.some((f) => !f.type.startsWith("image/"))) {
      toast.error("Seules les images sont acceptées dans cette zone.");
      return;
    }
    toast.success(`${files.length} image(s) détectée(s) — connectez-vous pour ouvrir la suite Image.`);
    router.push("/dashboard");
  }

  return (
    <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          {/* Badge uni */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-[#F5F3FF] dark:bg-[#2A1B4D] px-4 py-1.5 text-sm font-medium text-[#6D28D9] dark:text-[#C4B5FD]"
          >
            <span className="inline-block size-2 rounded-full bg-[#6D28D9]" aria-hidden />
            Nouveau • Suite Médias &amp; Images Propulsée par Webgiverse
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Téléchargez vos vidéos et éditez vos images en un{" "}
            <span className="text-[#1D4ED8]">seul espace SaaS</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className="mt-6 text-pretty text-lg leading-relaxed text-muted-foreground"
          >
            Webgiverse Drop extrait vidéos et audios de 7 réseaux sociaux — TikTok et Reels{" "}
            <strong className="font-semibold text-foreground">sans filigrane</strong>, jusqu&apos;en 4K — et regroupe
            les 13 outils d&apos;édition d&apos;images essentiels dans un workspace par lots. Sans installation, sans
            Docker, directement dans votre navigateur.
          </motion.p>

          {/* Testeur rapide interactif */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 rounded-2xl border border-border bg-card p-2 shadow-net"
          >
            <div
              className={`rounded-xl border border-dashed p-4 transition-colors ${
                dragOver
                  ? "border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#16203A]"
                  : "border-[#C7D2FE] dark:border-[#312E81] bg-[#EFF6FF] dark:bg-[#0D1526]"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDropImages}
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <IconDownload size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && analyzeUrl()}
                    placeholder="Collez un lien vidéo (YouTube, TikTok, Instagram, X…) ou glissez une image ici"
                    className="h-12 pl-10 bg-card border-border text-sm sm:text-base"
                    aria-label="Lien de la vidéo à télécharger"
                  />
                </div>
                <Button
                  onClick={analyzeUrl}
                  disabled={analyzing}
                  className="h-12 px-6 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
                >
                  {analyzing ? (
                    <IconLoader2 size={18} className="animate-spin" />
                  ) : (
                    <IconPlayerPlay size={18} />
                  )}
                  {analyzing ? "Analyse…" : "Analyser le lien"}
                </Button>
              </div>
              <p className={`mt-3 text-xs text-muted-foreground ${dragOver ? "text-[#1D4ED8] font-medium" : ""}`}>
                {dragOver
                  ? "Relâchez pour détecter vos images → suite Édition d'images"
                  : "ou glissez-déposez une image dans cette zone pour ouvrir la suite Image (13 outils)"}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-3">
              {PLATFORM_ICONS.map((p) => (
                <span
                  key={p.name}
                  title={p.name}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground"
                >
                  <p.icon size={15} className="text-[#1D4ED8]" />
                  {p.name}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
          >
            <span className="inline-flex items-center gap-1.5">
              <IconCheck size={15} className="text-[#059669]" /> Sans filigrane (TikTok &amp; Reels)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconCheck size={15} className="text-[#059669]" /> Jusqu&apos;en 4K + MP3 320 kbps
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconCheck size={15} className="text-[#059669]" /> 13 outils image inclus
            </span>
          </motion.div>
        </div>

        {/* Aperçu du Dashboard (mockup CSS, sans dégradé) */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-16"
        >
          <Link href="/dashboard" aria-label="Ouvrir le dashboard Webgiverse Drop">
            <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-net">
              {/* Barre de fenêtre */}
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] px-4 py-3">
                <span className="size-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="size-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="size-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                <div className="ml-4 h-6 flex-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 text-xs leading-6 text-slate-400">
                  app.webgiverse.com/dashboard
                </div>
              </div>

              <div className="grid grid-cols-[56px] md:grid-cols-[200px_1fr] min-h-[380px]">
                {/* Sidebar */}
                <div className="border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1220] p-3 hidden md:flex md:flex-col gap-1">
                  {[
                    { icon: IconLayoutDashboard, label: "Vue d'ensemble", active: true },
                    { icon: IconDownload, label: "Téléchargeur Vidéo" },
                    { icon: IconPhoto, label: "Suite Édition d'Images" },
                    { icon: IconHistory, label: "Historique & Fichiers" },
                    { icon: IconSettings, label: "Paramètres" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium ${
                        item.active
                          ? "bg-[#EFF6FF] dark:bg-[#16203A] text-[#1D4ED8]"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <item.icon size={16} />
                      {item.label}
                    </div>
                  ))}
                </div>

                {/* Zone principale */}
                <div className="p-5 grid gap-4">
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { label: "Vidéos extraites", value: "128", color: "#1D4ED8" },
                      { label: "Images traitées", value: "1 042", color: "#6D28D9" },
                      { label: "Espace économisé", value: "3,7 Go", color: "#059669" },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4"
                      >
                        <div className="text-2xl font-bold" style={{ color: kpi.color }}>
                          {kpi.value}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.label}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Dropzone */}
                    <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] p-6 flex flex-col items-center justify-center text-center gap-2">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-[#1D4ED8]">
                        <IconDownload size={20} className="text-white" />
                      </div>
                      <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Dropzone universelle
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Collez une URL sociale ou déposez vos images
                      </div>
                    </div>

                    {/* Kanban */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-3">
                        Suivi des tâches par lot
                      </div>
                      <div className="space-y-2">
                        {[
                          { label: "compress-batch-01.webp", status: "Terminé", cls: "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]" },
                          { label: "tiktok-clip.mp4", status: "En traitement", cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]" },
                          { label: "miniatures-12.jpg", status: "En attente", cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700" },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1.5"
                          >
                            <span className="truncate text-[11px] text-slate-600 dark:text-slate-300">{row.label}</span>
                            <span className={`shrink-0 ml-2 rounded-full border px-2 py-0.5 text-[10px] font-medium ${row.cls}`}>
                              {row.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
