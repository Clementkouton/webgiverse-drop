"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { IconDownload, IconTrash, IconUpload, IconLoader2, IconSparkles } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBatchStore } from "@/lib/batch-store";

interface TextLayer {
  id: string;
  text: string;
  x: number; // relative 0..1
  y: number;
  size: number;
  color: string;
  bold: boolean;
}

interface ShapeLayer {
  id: string;
  kind: "rect" | "circle";
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  opacity: number;
}

/**
 * Éditeur de photos complet (client, canvas) :
 * filtres de couleur, texte, formes, autocollants emoji, cadre.
 */
export function PhotoEditor() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [filters, setFilters] = useState({
    brightness: 100,
    contrast: 100,
    saturation: 100,
    grayscale: 0,
    sepia: 0,
    blur: 0,
  });
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [shapes, setShapes] = useState<ShapeLayer[]>([]);
  const [stickers, setStickers] = useState<TextLayer[]>([]);
  const [frame, setFrame] = useState({ enabled: false, width: 20, color: "#1D4ED8" });
  const [newText, setNewText] = useState("Votre texte");
  const [dragTarget, setDragTarget] = useState<{ list: "texts" | "stickers"; id: string } | null>(null);
  const [exporting, setExporting] = useState(false);
  const addTask = useBatchStore((s) => s.addTask);
  const updateTask = useBatchStore((s) => s.updateTask);

  function onFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => setImageSrc(String(reader.result));
    reader.readAsDataURL(file);
  }

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageSrc) return;
    const img = new Image();
    img.onload = () => {
      const maxW = 900;
      const scale = Math.min(1, maxW / img.width);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, w, h);

      ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%) blur(${filters.blur}px)`;
      ctx.drawImage(img, 0, 0, w, h);
      ctx.filter = "none";

      // Formes
      for (const s of shapes) {
        ctx.globalAlpha = s.opacity / 100;
        ctx.fillStyle = s.color;
        if (s.kind === "rect") {
          ctx.fillRect(s.x * w, s.y * h, s.w * w, s.h * h);
        } else {
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, Math.max(2, s.w * w), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Textes et autocollants
      const drawLayer = (layer: TextLayer, emoji: boolean) => {
        ctx.fillStyle = layer.color;
        ctx.font = `${layer.bold ? "bold " : ""}${Math.round(layer.size / 100 * h / 12)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const draw = (x: number, y: number) => ctx.fillText(layer.text, x, y);
        if (emoji) draw(layer.x * w, layer.y * h);
        else {
          ctx.strokeStyle = "rgba(0,0,0,0.5)";
          ctx.lineWidth = 2;
          ctx.strokeText(layer.text, layer.x * w, layer.y * h);
          draw(layer.x * w, layer.y * h);
        }
      };
      texts.forEach((t) => drawLayer(t, false));
      stickers.forEach((t) => drawLayer(t, true));

      // Cadre
      if (frame.enabled) {
        ctx.strokeStyle = frame.color;
        ctx.lineWidth = (frame.width / 100) * Math.min(w, h);
        ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
      }
    };
    img.src = imageSrc;
  }, [imageSrc, filters, texts, stickers, shapes, frame]);

  useEffect(() => {
    render();
  }, [render]);

  function canvasPos(e: React.MouseEvent): { x: number; y: number } {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }

  function onMouseDown(e: React.MouseEvent) {
    const p = canvasPos(e);
    // Démarrer un drag si on touche une couche texte/sticker
    for (const t of [...texts, ...stickers]) {
      const list = texts.includes(t) ? "texts" : "stickers";
      if (Math.abs(t.x - p.x) < 0.08 && Math.abs(t.y - p.y) < 0.08) {
        setDragTarget({ list, id: t.id });
        return;
      }
    }
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragTarget) return;
    const p = canvasPos(e);
    if (dragTarget.list === "texts") {
      setTexts((prev) => prev.map((t) => (t.id === dragTarget.id ? { ...t, x: p.x, y: p.y } : t)));
    } else {
      setStickers((prev) => prev.map((t) => (t.id === dragTarget.id ? { ...t, x: p.x, y: p.y } : t)));
    }
  }

  async function exportImage(format: "png" | "jpeg") {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    const taskId = addTask({
      name: `éditeur-photo.${format}`,
      tool: "edit-photo",
      toolLabel: "Éditeur de photos",
      kind: "image",
      status: "processing",
    });
    try {
      const dataUrl = canvas.toDataURL(format === "png" ? "image/png" : "image/jpeg", 0.92);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `webgiverse-edit.${format === "png" ? "png" : "jpg"}`;
      a.click();

      // Journalisation historique
      await fetch("/api/history-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: "IMAGE",
          tool: "edit-photo",
          title: "Édition photos (canvas)",
          outputFormat: format,
          fileCount: 1,
          meta: { filters, texts: texts.length, stickers: stickers.length, shapes: shapes.length },
        }),
      });
      updateTask(taskId, { status: "done" });
      toast.success("Image exportée");
    } catch {
      updateTask(taskId, { status: "error" });
      toast.error("Export impossible");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      {/* Canvas */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        {imageSrc ? (
          <div className="flex justify-center">
            <canvas
              ref={canvasRef}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={() => setDragTarget(null)}
              onMouseLeave={() => setDragTarget(null)}
              className="max-h-[540px] cursor-move rounded-lg border border-border"
            />
          </div>
        ) : (
          <label className="flex h-72 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border text-center hover:border-[#1D4ED8]">
            <IconUpload size={28} className="text-[#1D4ED8]" />
            <p className="mt-3 font-semibold">Importez une photo à éditer</p>
            <p className="mt-1 text-xs text-muted-foreground">filtres, texte, formes, autocollants, cadre</p>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          </label>
        )}
      </div>

      {/* Contrôles */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-net max-h-[720px] overflow-y-auto">
        <Tabs defaultValue="filters">
          <TabsList className="w-full">
            <TabsTrigger value="filters" className="flex-1">Filtres</TabsTrigger>
            <TabsTrigger value="text" className="flex-1">Texte</TabsTrigger>
            <TabsTrigger value="shapes" className="flex-1">Formes</TabsTrigger>
          </TabsList>

          <TabsContent value="filters" className="mt-4 space-y-3">
            {(
              [
                ["brightness", "Luminosité"],
                ["contrast", "Contraste"],
                ["saturation", "Saturation"],
                ["grayscale", "Noir & blanc"],
                ["sepia", "Sépia"],
                ["blur", "Flou"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center gap-2">
                <span className="w-24 text-xs font-medium">{label}</span>
                <Slider
                  value={[filters[key]]}
                  min={key === "blur" ? 0 : 0}
                  max={key === "blur" ? 20 : key === "grayscale" || key === "sepia" ? 100 : 200}
                  onValueChange={([v]) => setFilters((f) => ({ ...f, [key]: v }))}
                  className="flex-1"
                />
                <span className="w-10 text-right text-[10px] text-muted-foreground">{filters[key]}</span>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setFilters({ brightness: 100, contrast: 100, saturation: 100, grayscale: 0, sepia: 0, blur: 0 })}
            >
              Réinitialiser les filtres
            </Button>
          </TabsContent>

          <TabsContent value="text" className="mt-4 space-y-3">
            <div className="flex gap-2">
              <Input value={newText} onChange={(e) => setNewText(e.target.value)} placeholder="Votre texte" />
              <Button
                onClick={() =>
                  texts.push === undefined ? null : setTexts((prev) => [
                      ...prev,
                      { id: `t_${Date.now()}`, text: newText || "Texte", x: 0.5, y: 0.2, size: 8, color: "#FFFFFF", bold: true },
                    ])
                }
                className="bg-[#1D4ED8] hover:bg-[#1E40AF] shrink-0"
              >
                Ajouter
              </Button>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Autocollant (emoji) 😎"
                id="sticker-input"
              />
              <Button
                variant="outline"
                className="shrink-0"
                onClick={() => {
                  const input = document.getElementById("sticker-input") as HTMLInputElement;
                  const value = input?.value?.trim();
                  if (!value) return;
                  setStickers((prev) => [...prev, { id: `s_${Date.now()}`, text: value, x: 0.5, y: 0.7, size: 14, color: "#FFFFFF", bold: false }]);
                  input.value = "";
                }}
              >
                Sticker
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Glissez les éléments directement sur le canvas.</p>
            {[...texts.map((t) => ({ t, list: "texts" as const })), ...stickers.map((t) => ({ t, list: "stickers" as const }))].map(
              ({ t, list }) => (
                <div key={t.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs">
                  <span className="min-w-0 flex-1 truncate">{t.text}</span>
                  <input
                    type="color"
                    value={t.color}
                    onChange={(e) => {
                      const upd = list === "texts"
                        ? () => setTexts((prev) => prev.map((x) => (x.id === t.id ? { ...x, color: e.target.value } : x)))
                        : () => setStickers((prev) => prev.map((x) => (x.id === t.id ? { ...x, color: e.target.value } : x)));
                      upd();
                    }}
                    className="size-6 cursor-pointer rounded border border-border"
                    aria-label="Couleur du texte"
                  />
                  <button
                    aria-label="Supprimer"
                    onClick={() => (list === "texts" ? setTexts((p) => p.filter((x) => x.id !== t.id)) : setStickers((p) => p.filter((x) => x.id !== t.id)))}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <IconTrash size={13} />
                  </button>
                </div>
              )
            )}
          </TabsContent>

          <TabsContent value="shapes" className="mt-4 space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShapes((p) => [...p, { id: `r_${Date.now()}`, kind: "rect", x: 0.3, y: 0.4, w: 0.3, h: 0.2, color: "#1D4ED8", opacity: 60 }])}
              >
                + Rectangle
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShapes((p) => [...p, { id: `c_${Date.now()}`, kind: "circle", x: 0.5, y: 0.5, w: 0.12, h: 0, color: "#6D28D9", opacity: 60 }])}
              >
                + Cercle
              </Button>
            </div>
            {shapes.map((s) => (
              <div key={s.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs">
                <span className="flex-1">{s.kind === "rect" ? "Rectangle" : "Cercle"}</span>
                <input
                  type="color"
                  value={s.color}
                  onChange={(e) => setShapes((prev) => prev.map((x) => (x.id === s.id ? { ...x, color: e.target.value } : x)))}
                  className="size-6 cursor-pointer rounded border border-border"
                  aria-label="Couleur de la forme"
                />
                <button aria-label="Supprimer" onClick={() => setShapes((p) => p.filter((x) => x.id !== s.id))} className="text-muted-foreground hover:text-destructive">
                  <IconTrash size={13} />
                </button>
              </div>
            ))}
          </TabsContent>
        </Tabs>

        {/* Cadre */}
        <div className="rounded-lg border border-border bg-background p-3">
          <label className="flex items-center justify-between text-sm font-medium">
            Cadre décoratif
            <input
              type="checkbox"
              checked={frame.enabled}
              onChange={(e) => setFrame((f) => ({ ...f, enabled: e.target.checked }))}
              className="size-4 accent-[#1D4ED8]"
            />
          </label>
          {frame.enabled && (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-20 text-xs">Épaisseur</span>
                <Slider value={[frame.width]} min={4} max={60} onValueChange={([v]) => setFrame((f) => ({ ...f, width: v }))} className="flex-1" />
              </div>
              <input
                type="color"
                value={frame.color}
                onChange={(e) => setFrame((f) => ({ ...f, color: e.target.value }))}
                className="h-9 w-full cursor-pointer rounded-lg border border-input p-1"
                aria-label="Couleur du cadre"
              />
            </div>
          )}
        </div>

        <Button
          onClick={() => exportImage("png")}
          disabled={!imageSrc || exporting}
          className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF]"
        >
          {exporting ? <IconLoader2 size={16} className="animate-spin" /> : <IconDownload size={16} />}
          Exporter PNG
        </Button>
        <Button onClick={() => exportImage("jpeg")} disabled={!imageSrc || exporting} variant="outline" className="w-full">
          <IconDownload size={16} /> Exporter JPG
        </Button>
      </div>
    </div>
  );
}
