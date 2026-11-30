"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { IconUpload, IconDownload, IconLoader2, IconTrash, IconArrowUp, IconArrowDown, IconSparkles } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useBatchStore } from "@/lib/batch-store";

interface GifFile {
  id: string;
  file: File;
  url: string;
}

/**
 * Créateur de GIF animé : plusieurs images JPG/PNG → GIF animé encodé
 * directement dans le navigateur (gifenc) : ordre, délai, taille.
 */
export function GifCreator() {
  const [files, setFiles] = useState<GifFile[]>([]);
  const [delay, setDelay] = useState(500);
  const [size, setSize] = useState(480);
  const [loop, setLoop] = useState(true);
  const [encoding, setEncoding] = useState(false);
  const addTask = useBatchStore((s) => s.addTask);
  const updateTask = useBatchStore((s) => s.updateTask);

  function addFiles(incoming: FileList | File[]) {
    const images = Array.from(incoming).filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      toast.error("Ajoutez des images (JPG, PNG…)");
      return;
    }
    setFiles((prev) => [
      ...prev,
      ...images.map((f) => ({ id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, file: f, url: URL.createObjectURL(f) })),
    ]);
  }

  function move(index: number, dir: -1 | 1) {
    setFiles((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function generate() {
    if (files.length < 2) {
      toast.error("Sélectionnez au moins 2 images pour créer un GIF animé");
      return;
    }
    setEncoding(true);
    const taskId = addTask({
      name: `gif-anime-${files.length}-frames.gif`,
      tool: "convert-from-jpg",
      toolLabel: "Créateur de GIF animé",
      kind: "image",
      status: "processing",
    });
    try {
      const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
      const gif = GIFEncoder();

      for (const f of files) {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = f.url;
        });
        const scale = Math.min(1, size / Math.max(img.width, img.height));
        const w = Math.max(2, Math.round(img.width * scale));
        const h = Math.max(2, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const palette = quantize(data, 256);
        const index = applyPalette(data, palette);
        gif.writeFrame(index, w, h, { palette, delay: Math.round(delay), repeat: loop ? 0 : -1 });
      }
      gif.finish();
      const blob = new Blob([gif.bytes()], { type: "image/gif" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "webgiverse-gif-anime.gif";
      a.click();
      URL.revokeObjectURL(a.href);

      await fetch("/api/history-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: "IMAGE",
          tool: "gif-creator",
          title: `GIF animé (${files.length} images)`,
          outputFormat: "gif",
          fileCount: files.length,
          meta: { delay, size, loop },
        }),
      });
      updateTask(taskId, { status: "done" });
      toast.success("GIF animé créé et téléchargé");
    } catch (err) {
      updateTask(taskId, { status: "error" });
      toast.error("Encodage impossible : " + (err instanceof Error ? err.message : "erreur"));
    } finally {
      setEncoding(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* Liste des images (ordre du GIF) */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h3 className="mb-3 text-base font-semibold">Images du GIF ({files.length}) — ordre de lecture</h3>
        <label className="flex h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-sm text-muted-foreground hover:border-[#1D4ED8]">
          <IconUpload size={16} /> Ajouter des images (JPG, PNG, WEBP)
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files ?? []); e.target.value = ""; }} />
        </label>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {files.map((f, i) => (
            <div key={f.id} className="group relative overflow-hidden rounded-xl border border-border">
              { }
              <img src={f.url} alt={`Image ${i + 1}`} className="aspect-square w-full object-cover" />
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/75 px-2 py-0.5 text-xs font-bold text-white">
                {i + 1}
              </span>
              <div className="absolute right-1.5 top-1.5 flex gap-1">
                <button onClick={() => move(i, -1)} aria-label="Monter" className="rounded-md bg-black/75 p-1 text-white hover:text-[#60A5FA]">
                  <IconArrowUp size={13} />
                </button>
                <button onClick={() => move(i, 1)} aria-label="Descendre" className="rounded-md bg-black/75 p-1 text-white hover:text-[#60A5FA]">
                  <IconArrowDown size={13} />
                </button>
                <button onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))} aria-label="Retirer" className="rounded-md bg-black/75 p-1 text-white hover:text-[#FCA5A5]">
                  <IconTrash size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Réglages */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-net">
        <div className="space-y-2">
          <Label>Délai entre images — {delay} ms</Label>
          <Slider value={[delay]} min={60} max={2000} step={20} onValueChange={([v]) => setDelay(v)} />
        </div>
        <div className="space-y-2">
          <Label>Largeur — {size} px</Label>
          <Slider value={[size]} min={120} max={800} step={20} onValueChange={([v]) => setSize(v)} />
        </div>
        <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium">
          Boucle infinie
          <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} className="size-4 accent-[#1D4ED8]" />
        </label>

        <Button
          onClick={generate}
          disabled={encoding || files.length < 2}
          className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF]"
        >
          {encoding ? <IconLoader2 size={16} className="animate-spin" /> : <IconSparkles size={16} />}
          Générer le GIF animé
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Encodage quantifié 256 couleurs directement dans votre navigateur — vos images ne quittent jamais votre
          machine pour cette étape.
        </p>
      </div>
    </div>
  );
}
