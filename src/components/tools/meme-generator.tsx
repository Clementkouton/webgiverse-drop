"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { IconDownload, IconUpload, IconLoader2 } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useBatchStore } from "@/lib/batch-store";

/**
 * Générateur de Mèmes : texte supérieur / inférieur style Impact avec contour,
 * taille, couleur réglables — export direct depuis le navigateur.
 */
export function MemeGenerator() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [topText, setTopText] = useState("QUAND WEBGIVERSE DROP");
  const [bottomText, setBottomText] = useState("TOUT FAIT EN UN CLIC");
  const [fontSize, setFontSize] = useState(9);
  const [color, setColor] = useState("#FFFFFF");
  const [strokeWidth, setStrokeWidth] = useState(8);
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
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    if (!imageSrc) {
      // Modèle par défaut (fond uni, sans dégradé)
      canvas.width = 800;
      canvas.height = 800;
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, 800, 800);
      ctx.fillStyle = "#1D4ED8";
      ctx.fillRect(40, 40, 720, 720);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Importez une image ou", 400, 340);
      ctx.fillText("utilisez ce modèle", 400, 380);
    } else {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawTexts();
      };
      img.src = imageSrc;
      return;
    }
    drawTexts();

    function drawTexts() {
      if (!canvas) return;
      const size = (fontSize / 100) * canvas.width;
      ctx.font = `${size}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = color;
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = (strokeWidth / 100) * (size / 4);
      ctx.lineJoin = "round";

      if (topText) {
        ctx.textBaseline = "top";
        ctx.strokeText(topText.toUpperCase(), canvas.width / 2, 20, canvas.width - 40);
        ctx.fillText(topText.toUpperCase(), canvas.width / 2, 20, canvas.width - 40);
      }
      if (bottomText) {
        ctx.textBaseline = "bottom";
        ctx.strokeText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 20, canvas.width - 40);
        ctx.fillText(bottomText.toUpperCase(), canvas.width / 2, canvas.height - 20, canvas.width - 40);
      }
    }
  }, [imageSrc, topText, bottomText, fontSize, color, strokeWidth]);

  useEffect(() => {
    render();
  }, [render]);

  async function exportMeme() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExporting(true);
    const taskId = addTask({
      name: "meme.jpg",
      tool: "meme-generator",
      toolLabel: "Générateur de Mèmes",
      kind: "image",
      status: "processing",
    });
    try {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/jpeg", 0.92);
      a.download = "webgiverse-meme.jpg";
      a.click();
      await fetch("/api/history-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaType: "IMAGE", tool: "meme-generator", title: topText || "Mème", outputFormat: "jpg", fileCount: 1 }),
      });
      updateTask(taskId, { status: "done" });
      toast.success("Mème téléchargé");
    } catch {
      updateTask(taskId, { status: "error" });
      toast.error("Export impossible");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-6 shadow-net">
        <canvas ref={canvasRef} className="max-h-[520px] rounded-lg border border-border" />
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-net">
        <label className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm text-muted-foreground hover:border-[#1D4ED8]">
          <IconUpload size={16} /> Importer une image (ou garder le modèle)
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>

        <div className="space-y-2">
          <Label>Texte supérieur</Label>
          <Input value={topText} onChange={(e) => setTopText(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Texte inférieur</Label>
          <Input value={bottomText} onChange={(e) => setBottomText(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-20 text-xs font-medium">Taille</span>
          <Slider value={[fontSize]} min={4} max={16} onValueChange={([v]) => setFontSize(v)} className="flex-1" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-20 text-xs font-medium">Contour</span>
          <Slider value={[strokeWidth]} min={0} max={20} onValueChange={([v]) => setStrokeWidth(v)} className="flex-1" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-20 text-xs font-medium">Couleur</span>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 flex-1 cursor-pointer rounded-lg border border-input p-1" aria-label="Couleur du texte" />
        </div>

        <Button
          onClick={exportMeme}
          disabled={exporting}
          className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF]"
        >
          {exporting ? <IconLoader2 size={16} className="animate-spin" /> : <IconDownload size={16} />}
          Télécharger le mème
        </Button>
      </div>
    </div>
  );
}
