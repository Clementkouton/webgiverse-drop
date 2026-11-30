"use client";

/**
 * Outil image 100 % NAVIGATEUR (PILIER 1)
 * =======================================
 * Dropzone → options → traitement local (canvas / browser-image-compression /
 * @imgly/background-removal) → avant/après → téléchargement unitaire ou ZIP
 * (jszip). Aucun fichier image n'est envoyé au serveur : seule une requête
 * JSON de métadonnées journalise l'action et décompte le quota quotidien
 * après le téléchargement (POST /api/history-log).
 */

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import JSZip from "jszip";
import { motion } from "framer-motion";
import {
  IconUpload,
  IconX,
  IconLoader2,
  IconCircleCheck,
  IconAlertCircle,
  IconDownload,
  IconFileZip,
  IconPhoto,
  IconSparkles,
  IconArrowsHorizontal,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { useBatchStore } from "@/lib/batch-store";
import { PLANS, type PlanId } from "@/lib/plans";
import type { ImageTool } from "@/lib/tools";
import { ToolOptionsPanel } from "@/components/tools/options-panels";
import { cn } from "@/lib/utils";
import {
  compressImage,
  resizeImage,
  cropImage,
  rotateImage,
  upscaleImage,
  watermarkImage,
  blurRegionsImage,
  removeBackground,
  convertToJpg,
  convertFromJpg,
  downloadBlob,
  logImageToolUsage,
  type ClientProcessResult,
} from "@/lib/image/client-processor";

export interface ClientImageToolProps {
  tool: ImageTool;
  plan: PlanId;
}

interface ToolFile {
  id: string;
  file: File;
  previewUrl: string;
  status: "queued" | "processing" | "done" | "error" | "skipped";
  result?: {
    name: string;
    mime: string;
    url: string;
    blob: Blob;
    bytes: number;
    savedBytes: number;
    width?: number;
    height?: number;
  };
  error?: string;
}

interface QuotaSnapshot {
  remaining: number;
  unlimited: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
  return `${(bytes / 1024).toFixed(0)} Ko`;
}

/** Vérifie le quota image restant (GET /api/history-log) avant traitement */
async function fetchImageQuota(): Promise<QuotaSnapshot | null> {
  try {
    const res = await fetch("/api/history-log", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { imageQuota?: { remaining: number; unlimited: boolean } };
    if (!data.imageQuota) return null;
    return { remaining: Number(data.imageQuota.remaining), unlimited: Boolean(data.imageQuota.unlimited) };
  } catch {
    return null; // hors ligne : le traitement local reste possible
  }
}

export function ClientImageTool({ tool, plan }: ClientImageToolProps) {
  const batchLimit = PLANS.find((p) => p.id === plan)?.limits.imagesPerBatch ?? 3;
  const [files, setFiles] = useState<ToolFile[]>([]);
  const [options, setOptions] = useState<Record<string, unknown>>({});
  const [processing, setProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const loggedFileIds = useRef<Set<string>>(new Set());
  const addTask = useBatchStore((s) => s.addTask);
  const updateTask = useBatchStore((s) => s.updateTask);
  const consumePendingFiles = useBatchStore((s) => s.consumePendingFiles);

  // Consomme les fichiers déposés dans la Dropzone universelle
  useEffect(() => {
    const pending = consumePendingFiles();
    if (pending.length > 0) {
      addFiles(pending.map((p) => p.file));
    }
     
  }, []);

  function addFiles(incoming: File[]) {
    const images = incoming.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      toast.error("Seules les images sont acceptées (JPG, PNG, WEBP, GIF, SVG, TIFF, AVIF)");
      return;
    }
    setFiles((prev) => {
      const total = prev.length + images.length;
      const allowed = images.slice(0, Math.max(0, batchLimit - prev.length));
      if (total > batchLimit) {
        toast.warning(
          `Votre plan ${plan} autorise ${batchLimit} fichiers par lot — ${images.length - allowed.length} fichier(s) ignoré(s).`
        );
      }
      return [
        ...prev,
        ...allowed.map((f) => ({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          file: f,
          previewUrl: URL.createObjectURL(f),
          status: "queued" as const,
        })),
      ];
    });
  }

  function removeFile(id: string) {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  /** Dispatch vers le moteur 100 % navigateur selon l'outil */
  async function processOne(file: File, opts: Record<string, unknown>, referenceSize?: { width: number; height: number }): Promise<ClientProcessResult> {
    switch (tool.slug) {
      case "compress-image":
        return compressImage(file, opts);
      case "resize-image":
        return resizeImage(file, opts);
      case "crop-image":
        return cropImage(file, opts, referenceSize);
      case "rotate-image":
        return rotateImage(file, opts);
      case "upscale-image":
        return upscaleImage(file, opts);
      case "watermark-image":
        return watermarkImage(file, opts);
      case "convert-to-jpg":
        return convertToJpg(file);
      case "convert-from-jpg":
        return convertFromJpg(file, opts);
      case "remove-background":
        return removeBackground(file, opts);
      case "blur-face":
        return blurRegionsImage(file, opts);
      default:
        throw new Error("Outil non disponible côté navigateur.");
    }
  }

  async function process() {
    if (files.length === 0) {
      toast.error("Ajoutez au moins une image");
      return;
    }

    // Garde-fou quota (plan FREE : 10 traitements / jour) — vérification légère JSON
    const quota = await fetchImageQuota();
    if (quota && !quota.unlimited && quota.remaining <= 0) {
      toast.error(
        "Limite quotidienne atteinte (10 traitements d'images par jour pour le plan Gratuit). Passez au plan Pro pour un traitement illimité."
      );
      return;
    }

    setProcessing(true);
    const taskId = addTask({
      name: `${tool.name} — ${files.length} fichier(s)`,
      tool: tool.slug,
      toolLabel: tool.name,
      kind: "image",
      status: "processing",
    });

    setFiles((prev) => prev.map((f) => ({ ...f, status: "processing" as const })));

    if (tool.slug === "remove-background") {
      toast.info("Modèle IA chargé dans votre navigateur (WASM/ONNX) — premier lancement plus long, aucune donnée envoyée.");
    }

    try {
      // Taille de référence pour le recadrage proportionnel par lot
      let referenceSize: { width: number; height: number } | undefined;
      if (tool.slug === "crop-image" && files.length > 0) {
        try {
          const refImg = new Image();
          refImg.src = files[0].previewUrl;
          await new Promise<void>((resolve) => {
            refImg.onload = () => resolve();
            refImg.onerror = () => resolve();
          });
          if (refImg.naturalWidth > 0) referenceSize = { width: refImg.naturalWidth, height: refImg.naturalHeight };
        } catch {
          /* recadrage absolu */
        }
      }

      let okCount = 0;
      let savedTotal = 0;
      const results: Array<{ id: string; result: ClientProcessResult | null; error?: string }> = [];

      for (const f of files) {
        try {
          const result = await processOne(f.file, options, referenceSize);
          results.push({ id: f.id, result });
          if (!result.skipped) okCount += 1;
          savedTotal += result.savedBytes;
        } catch (err) {
          results.push({ id: f.id, result: null, error: err instanceof Error ? err.message : "Erreur de traitement" });
        }
        // Cède le thread à l'UI entre chaque fichier (fluidité)
        await new Promise((r) => setTimeout(r, 0));
      }

      setFiles((prev) =>
        prev.map((f) => {
          const r = results.find((x) => x.id === f.id);
          if (!r) return { ...f, status: "error" as const, error: "Résultat manquant" };
          if (!r.result) return { ...f, status: "error" as const, error: r.error ?? "Erreur" };
          return {
            ...f,
            status: r.result.skipped ? ("skipped" as const) : ("done" as const),
            result: {
              name: r.result.name,
              mime: r.result.mime,
              url: URL.createObjectURL(r.result.blob),
              blob: r.result.blob,
              bytes: r.result.bytes,
              savedBytes: r.result.savedBytes,
              width: r.result.width,
              height: r.result.height,
            },
          };
        })
      );

      updateTask(taskId, { status: okCount > 0 ? "done" : "error", detail: `${okCount}/${files.length} OK` });
      if (okCount > 0) toast.success(`${okCount} image(s) traitée(s) localement — vos fichiers n'ont pas quitté votre appareil`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur de traitement";
      setFiles((prev) => prev.map((f) => (f.status === "processing" ? { ...f, status: "error", error: message } : f)));
      updateTask(taskId, { status: "error", detail: message.slice(0, 50) });
      toast.error(message);
    } finally {
      setProcessing(false);
    }
  }

  /** Journalise (JSON léger) puis télécharge — quota décompté côté serveur */
  function downloadOne(file: ToolFile) {
    if (!file.result) return;
    downloadBlob(file.result.blob, file.result.name);
    if (!loggedFileIds.current.has(file.id)) {
      loggedFileIds.current.add(file.id);
      logImageToolUsage({
        tool: tool.slug,
        title: file.file.name,
        inputFormat: (file.file.name.split(".").pop() ?? "").toLowerCase(),
        outputFormat: (file.result.name.split(".").pop() ?? "").toLowerCase(),
        fileCount: 1,
        bytesSaved: Math.max(0, file.result.savedBytes),
        meta: { engine: "browser", sizeBytes: file.result.bytes },
      });
    }
  }

  async function downloadAllZip() {
    const done = files.filter((f) => f.result);
    if (done.length === 0) return;
    const zip = new JSZip();
    const usedNames = new Set<string>();
    for (const f of done) {
      let name = f.result!.name;
      let i = 1;
      while (usedNames.has(name)) {
        const dot = name.lastIndexOf(".");
        name = `${name.slice(0, dot)}-${i}${name.slice(dot)}`;
        i++;
      }
      usedNames.add(name);
      zip.file(name, f.result!.blob);
    }
    const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    downloadBlob(blob, `webgiverse-drop-${tool.slug}.zip`);

    // Journalisation du lot : uniquement les fichiers pas encore logués individuellement
    const fresh = done.filter((f) => !loggedFileIds.current.has(f.id));
    const totalSaved = fresh.reduce((acc, f) => acc + f.result!.savedBytes, 0);
    if (fresh.length > 0) {
      fresh.forEach((f) => loggedFileIds.current.add(f.id));
      logImageToolUsage({
        tool: tool.slug,
        title: `${fresh[0].file.name}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ""}`,
        inputFormat: (fresh[0].file.name.split(".").pop() ?? "").toLowerCase(),
        outputFormat: (fresh[0].result!.name.split(".").pop() ?? "").toLowerCase(),
        fileCount: fresh.length,
        bytesSaved: Math.max(0, totalSaved),
        meta: { engine: "browser", delivery: "zip", sizeBytes: blob.size },
      });
    }
    toast.success(`ZIP téléchargé (${done.length} fichiers)`);
  }

  const hasResults = files.some((f) => f.result);
  const totalSaved = files.reduce((acc, f) => acc + (f.result?.savedBytes ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Bandeau confidentialité : traitement 100 % local */}
      <div className="flex items-start gap-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] dark:border-[#064E3B] dark:bg-[#0B2921] px-4 py-3">
        <IconCircleCheck size={18} className="mt-0.5 shrink-0 text-[#059669]" />
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground">Vos images restent sur votre appareil</strong> — le traitement s&apos;exécute
          entièrement dans votre navigateur. Seules les métadonnées (outil, taille, format) sont enregistrées dans votre
          historique après téléchargement.
        </p>
      </div>

      {/* Zone de dépôt */}
      <div
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          dragOver ? "border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#16203A]" : "border-border bg-card"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <IconUpload size={30} className="mx-auto text-[#1D4ED8]" />
        <p className="mt-3 font-semibold">Glissez-déposez vos images ici</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {tool.name} · traitement par lot jusqu&apos;à {batchLimit} fichiers (plan {plan}) · aucune limite de poids
        </p>
        <Button className="mt-4 bg-[#1D4ED8] hover:bg-[#1E40AF]" onClick={() => inputRef.current?.click()}>
          <IconPhoto size={16} /> Choisir des fichiers
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={tool.batch}
          className="hidden"
          onChange={(e) => {
            addFiles(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </div>

      {/* Panneau d'options + bouton */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <ToolOptionsPanel
          tool={tool}
          options={options}
          setOptions={setOptions}
          files={files}
          processing={processing}
        />
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            onClick={process}
            disabled={processing || files.length === 0}
            className="h-11 px-6 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
          >
            {processing ? <IconLoader2 size={18} className="animate-spin" /> : <IconSparkles size={18} />}
            {processing ? "Traitement en cours…" : `Lancer le traitement (${files.length})`}
          </Button>
          {hasResults && (
            <Button variant="outline" onClick={downloadAllZip} className="h-11">
              <IconFileZip size={16} /> Tout télécharger en ZIP
            </Button>
          )}
          {hasResults && totalSaved > 0 && (
            <span className="text-sm font-medium text-[#059669]">
              {formatBytes(totalSaved)} économisés
            </span>
          )}
        </div>
      </div>

      {/* Liste des fichiers avec avant/après */}
      {files.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-border bg-card p-6 shadow-net">
          <h3 className="mb-4 text-base font-semibold">Fichiers ({files.length})</h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {files.map((f) => (
              <div key={f.id} className="rounded-xl border border-border bg-background p-3">
                <div className="flex items-start gap-3">
                  {/* Avant / Après */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="relative size-20 overflow-hidden rounded-lg border border-border bg-secondary">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.previewUrl} alt={f.file.name} className="size-full object-cover" />
                      <span className="absolute bottom-0 right-0 bg-black/70 px-1 text-[9px] text-white">avant</span>
                    </div>
                    {f.result ? (
                      <>
                        <IconArrowsHorizontal size={14} className="text-muted-foreground" />
                        <div className="relative size-20 overflow-hidden rounded-lg border border-[#1D4ED8] bg-secondary">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={f.result.url} alt={f.result.name} className="size-full object-cover" />
                          <span className="absolute bottom-0 right-0 bg-[#1D4ED8] px-1 text-[9px] text-white">après</span>
                        </div>
                      </>
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={f.file.name}>
                      {f.file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(f.file.size)}
                      {f.result ? ` → ${formatBytes(f.result.bytes)}${f.result.width ? ` · ${f.result.width}×${f.result.height}` : ""}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusChip status={f.status} error={f.error} />
                      {f.result && (
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => downloadOne(f)}>
                          <IconDownload size={13} /> {f.result.name.split(".").pop()?.toUpperCase()}
                        </Button>
                      )}
                      <button
                        onClick={() => removeFile(f.id)}
                        aria-label="Retirer le fichier"
                        className="ml-auto text-muted-foreground hover:text-destructive"
                      >
                        <IconX size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function StatusChip({ status, error }: { status: ToolFile["status"]; error?: string }) {
  const config = {
    queued: { label: "En attente", cls: "bg-secondary text-muted-foreground border-border", icon: null },
    processing: { label: "Traitement…", cls: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]", icon: IconLoader2 },
    done: { label: "Terminé", cls: "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]", icon: IconCircleCheck },
    skipped: { label: "Ignoré (filtre)", cls: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]", icon: IconCircleCheck },
    error: { label: "Erreur", cls: "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]", icon: IconAlertCircle },
  }[status];

  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold", config.cls)}
      title={error}
    >
      {config.icon ? <config.icon size={11} className={status === "processing" ? "animate-spin" : undefined} /> : null}
      {status === "error" && error ? error.slice(0, 40) : config.label}
    </span>
  );
}
