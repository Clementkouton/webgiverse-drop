"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  IconDownload,
  IconMusic,
  IconPhoto,
  IconLoader2,
  IconClock,
  IconEye,
  IconHeart,
  IconCalendar,
  IconUser,
  IconRefresh,
  IconTrash,
  IconX,
  IconSearch,
  IconVideo,
  IconSparkles,
  IconCopy,
  IconFileText,
  IconFileDescription,
  IconHash,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBatchStore } from "@/lib/batch-store";
import { VIDEO_PLATFORMS } from "@/lib/tools";
import { VIDEO_PLATFORM_ICON_BY_ID, DEFAULT_VIDEO_PLATFORM_ICON } from "@/components/dashboard/platform-icons";

interface FormatOption {
  id: string;
  label: string;
  kind: "video" | "audio" | "thumbnail";
  height?: number;
  fps?: number;
  bitrate?: string;
  ext: string;
  sizeBytes?: number;
  noWatermark: boolean;
}

interface VideoInfo {
  platform: string;
  id: string;
  title: string;
  author: string;
  duration: number;
  durationLabel: string;
  viewCount?: number;
  likeCount?: number;
  uploadDate?: string;
  thumbnail: string;
  isLive: boolean;
  formats: FormatOption[];
}

interface AiMetadata {
  titles: string[];
  description: string;
  hashtags: string[];
  provider: string;
}

function formatViews(n?: number): string {
  if (!n) return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} k`;
  return String(n);
}

export function VideoDownloader() {
  const searchParams = useSearchParams();
  const [url, setUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [info, setInfo] = useState<VideoInfo | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  // --- Fonctionnalités IA (Groq + bascule Cloudflare Workers AI) ---
  const [aiMeta, setAiMeta] = useState<AiMetadata | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [transcribing, setTranscribing] = useState<"txt" | "srt" | null>(null);

  async function generateMetadata() {
    if (!info) return;
    setAiLoading(true);
    setAiMeta(null);
    try {
      const res = await fetch("/api/ai/social-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform: info.platform,
          title: info.title,
          author: info.author,
          language: "fr",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Génération impossible");
      setAiMeta(data);
      toast.success("Métadonnées virales générées — copiez-les en un clic !");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Génération IA impossible");
    } finally {
      setAiLoading(false);
    }
  }

  async function transcribe(kind: "txt" | "srt") {
    if (!info || !url) return;
    setTranscribing(kind);
    try {
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), format: kind, language: "fr" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Transcription impossible" }));
        throw new Error(data.error ?? "Transcription impossible");
      }
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${info.title.replace(/[\\/:*?"<>|]/g, "").slice(0, 80)}.${kind}`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success(kind === "srt" ? "Sous-titres .srt téléchargés" : "Transcription .txt téléchargée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transcription impossible");
    } finally {
      setTranscribing(null);
    }
  }

  function copyText(text: string, label: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success(`${label} copié !`))
      .catch(() => toast.error("Copie impossible"));
  }
  const addTask = useBatchStore((s) => s.addTask);
  const updateTask = useBatchStore((s) => s.updateTask);
  const removeTask = useBatchStore((s) => s.removeTask);

  // Auto-analyse si une URL a été déposée depuis le hero / la dropzone
  useEffect(() => {
    const pending = sessionStorage.getItem("wd_pending_url");
    const queryUrl = searchParams.get("url");
    const target = queryUrl ?? pending;
    if (target && !info) {
      setUrl(target);
      sessionStorage.removeItem("wd_pending_url");
      analyzeUrl(target);
    }
     
  }, []);

  const analyzeUrl = useCallback(
    async (targetUrl?: string) => {
      const value = (targetUrl ?? url).trim();
      if (!value) {
        toast.error("Collez d'abord un lien vidéo");
        return;
      }
      setAnalyzing(true);
      setInfo(null);
      setAiMeta(null);
      try {
        const res = await fetch("/api/video/info", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: value }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? "Analyse impossible");
          return;
        }
        setInfo(data);
        toast.success("Vidéo analysée — choisissez un format");
      } catch {
        toast.error("Erreur réseau pendant l'analyse");
      } finally {
        setAnalyzing(false);
      }
    },
    [url]
  );

  async function download(format: FormatOption) {
    if (!info) return;
    const taskId = addTask({
      name: format.kind === "thumbnail" ? `${info.title}-miniature` : `${info.title.slice(0, 40)}`,
      tool: "video-downloader",
      toolLabel: format.label,
      kind: format.kind === "thumbnail" ? "image" : format.kind,
      status: "processing",
    });

    setDownloadingFormat(format.id);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // 1. Résolution du lien CDN direct par le Worker Render (Vercel ne transite rien)
      const res = await fetch("/api/video/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          format: format.id,
          quality: format.height ? `${format.height}p` : format.bitrate ?? "",
          title: info.title,
          platform: info.platform,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Téléchargement impossible" }));
        throw new Error(data.error ?? "Téléchargement impossible");
      }
      const resolved = (await res.json()) as {
        downloadUrl: string;
        filename: string;
        mimeType?: string;
        sizeBytes?: number | null;
      };

      const filename =
        resolved.filename ?? `${info.title.replace(/[\\/:*?"<>|]/g, "").slice(0, 80)}.${format.ext}`;
      setProgress(10);

      // 2a. Le NAVIGATEUR télécharge directement depuis le CDN source avec
      // progression (CORS permisif des CDN média : googlevideo, TikTok, IG...).
      try {
        const media = await fetch(resolved.downloadUrl, { signal: controller.signal });
        if (!media.ok) throw new Error(`CDN ${media.status}`);
        const total = Number(media.headers.get("Content-Length") ?? resolved.sizeBytes ?? 0);
        const reader = media.body?.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value as BlobPart);
            received += value?.length ?? 0;
            if (total > 0) setProgress(Math.min(99, Math.max(10, Math.round((received / total) * 100))));
          }
        }
        const blob = new Blob(chunks, { type: resolved.mimeType ?? media.type ?? "application/octet-stream" });
        setProgress(100);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);

        updateTask(taskId, {
          status: "done",
          detail:
            blob.size > 1024 * 1024 * 1024
              ? `${(blob.size / (1024 * 1024 * 1024)).toFixed(2)} Go`
              : blob.size > 1024 * 1024
                ? `${(blob.size / (1024 * 1024)).toFixed(1)} Mo`
                : `${(blob.size / 1024).toFixed(0)} Ko`,
        });
        toast.success(`Téléchargé : ${filename}`);
      } catch {
        // 2b. Secours sans CORS : navigation directe vers le CDN (aucun proxy)
        if (controller.signal.aborted) throw new Error("abort");
        setProgress(100);
        const a = document.createElement("a");
        a.href = resolved.downloadUrl;
        a.download = filename;
        a.target = "_blank";
        a.rel = "noopener";
        a.click();
        updateTask(taskId, { status: "done", detail: "livraison directe CDN" });
        toast.success(`Téléchargement lancé depuis la source : ${filename}`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur de téléchargement";
      if (message.includes("abort")) {
        removeTask(taskId);
        toast.info("Téléchargement annulé");
      } else {
        updateTask(taskId, { status: "error", detail: message.slice(0, 60) });
        toast.error(message);
      }
    } finally {
      setDownloadingFormat(null);
      abortRef.current = null;
    }
  }

  const platformMeta = info ? VIDEO_PLATFORMS.find((p) => p.id === info.platform) : null;
  const PlatformIcon = info ? (VIDEO_PLATFORM_ICON_BY_ID[info.platform] ?? DEFAULT_VIDEO_PLATFORM_ICON) : DEFAULT_VIDEO_PLATFORM_ICON;

  const videoFormats = info?.formats.filter((f) => f.kind === "video") ?? [];
  const audioFormats = info?.formats.filter((f) => f.kind === "audio") ?? [];
  const thumbnailOptions: FormatOption[] = info
    ? [{ id: "thumbnail", label: "Miniature JPG · résolution maximale", kind: "thumbnail", ext: "jpg", noWatermark: true }]
    : [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <IconDownload size={24} className="text-[#1D4ED8]" />
          Téléchargeur Vidéo &amp; Audio
        </h1>
        <p className="mt-1 text-muted-foreground">
          YouTube, TikTok (sans filigrane), Instagram, Facebook, X/Twitter, Pinterest, Reddit — MP4 jusqu&apos;en 4K,
          MP3 128/320 kbps, M4A et miniature JPG.
        </p>
      </div>

      {/* Barre de recherche */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <IconSearch size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && analyzeUrl()}
              placeholder="Collez votre lien vidéo ici (youtube.com, tiktok.com, instagram.com…)"
              className="h-12 pl-9 text-sm sm:text-base"
              aria-label="Lien de la vidéo"
            />
          </div>
          <Button
            onClick={() => analyzeUrl()}
            disabled={analyzing}
            className="h-12 px-6 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
          >
            {analyzing ? <IconLoader2 size={18} className="animate-spin" /> : <IconDownload size={18} />}
            {analyzing ? "Analyse…" : "Analyser"}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {VIDEO_PLATFORMS.map((p) => {
            const PIcon = VIDEO_PLATFORM_ICON_BY_ID[p.id];
            return (
              <span key={p.id} className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground">
                <PIcon size={12} className="text-[#1D4ED8]" /> {p.name}
              </span>
            );
          })}
        </div>
      </div>

      {/* Analyse en cours */}
      {analyzing && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
          <div className="flex gap-4">
            <Skeleton className="h-40 w-64 rounded-xl" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Extraction des métadonnées et formats via le moteur vidéo distant…
          </p>
        </div>
      )}

      {/* Carte de la vidéo */}
      {info && !analyzing && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
            <div className="flex flex-col md:flex-row gap-5">
              {/* Miniature */}
              <div className="relative shrink-0 w-full md:w-72 overflow-hidden rounded-xl border border-border bg-secondary">
                {info.thumbnail ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={info.thumbnail} alt={`Miniature : ${info.title}`} className="w-full h-auto object-cover" />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center text-muted-foreground">
                    <IconVideo size={40} className="opacity-40" />
                  </div>
                )}
                <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-xs font-semibold text-white">
                  {info.durationLabel}
                </span>
                <span
                  className="absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: platformMeta?.color ?? "#1D4ED8" }}
                >
                  <PlatformIcon size={13} /> {platformMeta?.name ?? info.platform}
                </span>
              </div>

              {/* Métadonnées */}
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold leading-snug">{info.title}</h2>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <IconUser size={14} /> {info.author}
                  </span>
                  {info.viewCount ? (
                    <span className="inline-flex items-center gap-1.5">
                      <IconEye size={14} /> {formatViews(info.viewCount)} vues
                    </span>
                  ) : null}
                  {info.likeCount ? (
                    <span className="inline-flex items-center gap-1.5">
                      <IconHeart size={14} /> {formatViews(info.likeCount)}
                    </span>
                  ) : null}
                  {info.uploadDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <IconCalendar size={14} /> {info.uploadDate}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => analyzeUrl()}>
                    <IconRefresh size={14} /> Réanalyser
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setInfo(null);
                      setUrl("");
                    }}
                  >
                    <IconX size={14} /> Effacer
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Assistant IA : métadonnées virales + transcription Whisper */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <IconSparkles size={18} className="text-[#6D28D9]" /> Assistant IA
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Générez des métadonnées virales prêtes à publier et transcrivez l&apos;audio en texte ou en
              sous-titres (Groq · llama-3.3-70b &amp; whisper-large-v3, avec bascule automatique Cloudflare).
            </p>

            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                onClick={generateMetadata}
                disabled={aiLoading}
                className="bg-[#6D28D9] hover:bg-[#5B21B6] text-white"
              >
                {aiLoading ? <IconLoader2 size={16} className="animate-spin" /> : <IconSparkles size={16} />}
                {aiLoading ? "Génération…" : "Générer Titre, Description & Hashtags IA"}
              </Button>
              <Button
                variant="outline"
                onClick={() => transcribe("txt")}
                disabled={transcribing !== null}
                className="border-[#BFDBFE] text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                {transcribing === "txt" ? <IconLoader2 size={16} className="animate-spin" /> : <IconFileText size={16} />}
                Transcrire (TXT)
              </Button>
              <Button
                variant="outline"
                onClick={() => transcribe("srt")}
                disabled={transcribing !== null}
                className="border-[#BFDBFE] text-[#1D4ED8] hover:bg-[#EFF6FF]"
              >
                {transcribing === "srt" ? <IconLoader2 size={16} className="animate-spin" /> : <IconFileDescription size={16} />}
                Sous-titres (SRT)
              </Button>
            </div>

            {aiMeta && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-4">
                {/* Titres */}
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <IconSparkles size={13} className="text-[#6D28D9]" /> Titres suggérés
                  </p>
                  <div className="mt-2 space-y-2">
                    {aiMeta.titles.map((t, i) => (
                      <div key={i} className="flex items-center justify-between gap-3">
                        <p className="min-w-0 flex-1 truncate text-sm font-medium" title={t}>{t}</p>
                        <Button size="sm" variant="outline" className="h-7 shrink-0 px-2 text-xs" onClick={() => copyText(t, "Titre")}>
                          <IconCopy size={13} /> Copier
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <IconFileText size={13} className="text-[#1D4ED8]" /> Description optimisée
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{aiMeta.description}</p>
                  <Button size="sm" variant="outline" className="mt-3 h-7 px-2 text-xs" onClick={() => copyText(aiMeta.description, "Description")}>
                    <IconCopy size={13} /> Copier la description
                  </Button>
                </div>

                {/* Hashtags */}
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <IconHash size={13} className="text-[#059669]" /> Hashtags
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {aiMeta.hashtags.map((h) => (
                      <span key={h} className="rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-[#1D4ED8]">
                        {h}
                      </span>
                    ))}
                  </div>
                  <Button size="sm" variant="outline" className="mt-3 h-7 px-2 text-xs" onClick={() => copyText(aiMeta.hashtags.join(" "), "Groupe de hashtags")}>
                    <IconCopy size={13} /> Copier tous les hashtags
                  </Button>
                </div>

                <p className="text-[11px] text-muted-foreground">Généré par {aiMeta.provider === "groq" ? "Groq (llama-3.3-70b)" : "Cloudflare Workers AI (llama-3.1-8b)"}.</p>
              </motion.div>
            )}
          </div>

          {/* Formats vidéo */}
          {videoFormats.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <IconDownload size={18} className="text-[#1D4ED8]" /> Vidéo MP4 (flux fusionnés)
              </h3>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {videoFormats.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{f.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {f.fps ? `${f.fps} fps · ` : ""}
                        {f.sizeBytes ? `${(f.sizeBytes / (1024 * 1024)).toFixed(1)} Mo` : "taille estimée à l'exécution"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!f.noWatermark && (
                        <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                          filigrane possible
                        </span>
                      )}
                      <Button
                        size="sm"
                        disabled={downloadingFormat !== null}
                        onClick={() => download(f)}
                        className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                      >
                        {downloadingFormat === f.id ? (
                          <>
                            <IconLoader2 size={14} className="animate-spin" />
                            {progress > 0 ? `${progress}%` : "…"}
                          </>
                        ) : (
                          <>
                            <IconDownload size={14} /> MP4
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Audio + miniature */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <IconMusic size={18} className="text-[#6D28D9]" /> Audio seul
              </h3>
              <div className="mt-4 space-y-2.5">
                {audioFormats.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-2.5">
                    <p className="text-sm font-medium">{f.label}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={downloadingFormat !== null}
                      onClick={() => download(f)}
                    >
                      {downloadingFormat === f.id ? <IconLoader2 size={14} className="animate-spin" /> : <IconDownload size={14} />}
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
              <h3 className="flex items-center gap-2 text-base font-semibold">
                <IconPhoto size={18} className="text-[#059669]" /> Miniature / couverture
              </h3>
              <div className="mt-4 space-y-2.5">
                {thumbnailOptions.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-2.5">
                    <p className="text-sm font-medium">{f.label}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={downloadingFormat !== null}
                      onClick={() => download(f)}
                    >
                      {downloadingFormat === f.id ? <IconLoader2 size={14} className="animate-spin" /> : <IconDownload size={14} />}
                    </Button>
                  </div>
                ))}
                <p className="pt-1 text-xs text-muted-foreground">
                  L&apos;image de couverture est enregistrée en JPG haute résolution.
                </p>
              </div>
            </div>
          </div>

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <IconClock size={13} />
            Les téléchargements en cours apparaissent dans le tableau Kanban de la vue d&apos;ensemble. Respectez le
            droit d&apos;auteur des créateurs originaux.
          </p>
        </motion.div>
      )}
    </div>
  );
}
