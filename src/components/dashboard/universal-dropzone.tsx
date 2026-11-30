"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { IconDownload, IconPhoto, IconLink, IconUpload } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBatchStore } from "@/lib/batch-store";
import { detectPlatform, VIDEO_PLATFORMS } from "@/lib/tools";
import { VIDEO_PLATFORM_ICON_BY_ID } from "@/components/dashboard/platform-icons";

/**
 * Zone d'action rapide — Dropzone universelle :
 * collez une URL sociale (→ téléchargeur vidéo) ou déposez des images
 * (→ suite Édition d'images, outil suggéré par le type de fichier).
 */
export function UniversalDropzone() {
  const router = useRouter();
  const setPendingFiles = useBatchStore((s) => s.setPendingFiles);
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function analyze() {
    const trimmed = url.trim();
    if (!trimmed) {
      toast.error("Collez un lien de vidéo (YouTube, TikTok, Instagram…)");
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
        toast.error(data.error ?? "Lien non reconnu");
        return;
      }
      sessionStorage.setItem("wd_pending_url", trimmed);
      router.push("/dashboard/video");
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setAnalyzing(false);
    }
  }

  function handleFiles(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      toast.error("Déposez des fichiers images (JPG, PNG, WEBP, GIF, SVG…)");
      return;
    }
    const suggested = images.some((f) => f.type === "image/gif")
      ? "convert-from-jpg"
      : images.some((f) => f.size > 1024 * 1024)
        ? "compress-image"
        : undefined;
    setPendingFiles(images.map((file) => ({ file, suggestedTool: suggested })));
    toast.success(`${images.length} image(s) prête(s) — choisissez un outil`);
    router.push(suggested ? `/dashboard/images/${suggested}` : "/dashboard/images/compress-image");
  }

  const platform = detectPlatform(url);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card p-6 shadow-net"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Zone d&apos;action rapide</h2>
          <p className="text-sm text-muted-foreground">Collez une URL sociale ou déposez vos images</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#1D4ED8]">
          <IconDownload size={20} className="text-white" />
        </span>
      </div>

      <div
        className={`mt-5 rounded-xl border-2 border-dashed p-5 transition-colors ${
          dragOver ? "border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#16203A]" : "border-border bg-background"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            {platform && VIDEO_PLATFORM_ICON_BY_ID[platform] ? (
              (() => {
                const PIcon = VIDEO_PLATFORM_ICON_BY_ID[platform];
                return <PIcon size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1D4ED8]" />;
              })()
            ) : (
              <IconLink size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            )}
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && analyze()}
              placeholder="https://youtube.com/watch?v=… ou tiktok.com/@…"
              className="h-11 pl-9"
              aria-label="URL de la vidéo"
            />
          </div>
          <Button
            onClick={analyze}
            disabled={analyzing}
            className="h-11 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
          >
            <IconDownload size={17} />
            {analyzing ? "Analyse…" : "Analyser"}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {VIDEO_PLATFORMS.map((p) => {
            const PIcon = VIDEO_PLATFORM_ICON_BY_ID[p.id];
            return (
              <span key={p.id} title={p.name} className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-[10px] font-medium text-muted-foreground">
                <PIcon size={12} className="text-[#1D4ED8]" />
                {p.name}
              </span>
            );
          })}
        </div>

        <div className="my-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full rounded-lg border border-border bg-card p-4 text-center hover:border-[#1D4ED8] transition-colors"
        >
          <IconUpload size={22} className="mx-auto text-[#6D28D9]" />
          <p className="mt-2 text-sm font-semibold">Glissez-déposez vos images ici</p>
          <p className="text-xs text-muted-foreground">
            JPG, PNG, WEBP, GIF, SVG, TIFF · plusieurs fichiers acceptés
          </p>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(Array.from(e.target.files ?? []))}
        />
      </div>
    </motion.div>
  );
}
