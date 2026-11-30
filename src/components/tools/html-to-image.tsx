"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { IconDownload, IconCode, IconWorld, IconLoader2, IconInfoCircle } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBatchStore } from "@/lib/batch-store";

const DEFAULT_HTML = `<div style="font-family: sans-serif; padding: 48px; background: #0F172A; color: #F8FAFC; text-align: center;">
  <h1 style="color: #1D4ED8; font-size: 42px; margin: 0;">Webgiverse Drop</h1>
  <p style="font-size: 18px; color: #94A3B8;">Collez votre HTML et exportez-le en image.</p>
</div>`;

/**
 * HTML en IMAGE :
 *  - Mode « Code HTML » : rendu dans un iframe same-origin, capture html2canvas
 *    depuis le navigateur → JPG, PNG ou SVG (fonctionne partout, y compris ici).
 *  - Mode « URL » : nécessite un moteur headless (puppeteer) sur le serveur de
 *    production — le bouton affiche une instruction claire si non configuré.
 */
export function HtmlToImage() {
  const [html, setHtml] = useState(DEFAULT_HTML);
  const [url, setUrl] = useState("");
  const [width, setWidth] = useState(900);
  const [height, setHeight] = useState(500);
  const [format, setFormat] = useState<"jpg" | "png" | "svg">("png");
  const [rendering, setRendering] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const addTask = useBatchStore((s) => s.addTask);
  const updateTask = useBatchStore((s) => s.updateTask);

  async function capture() {
    const frame = frameRef.current;
    if (!frame || !frame.contentWindow?.document?.body) {
      toast.error("Le rendu n'est pas prêt — réessayez");
      return;
    }
    setRendering(true);
    const taskId = addTask({
      name: `html-to-image.${format}`,
      tool: "html-to-image",
      toolLabel: "HTML en IMAGE",
      kind: "image",
      status: "processing",
    });
    try {
      await new Promise((r) => setTimeout(r, 400));
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(frame.contentWindow.document.body, {
        width,
        height,
        useCORS: true,
        allowTaint: false,
        backgroundColor: format === "jpg" ? "#FFFFFF" : null,
        scale: 2,
      });

      if (format === "svg") {
        // Encapsulation du rendu dans un SVG vectoriel enveloppe
        const dataUrl = canvas.toDataURL("image/png");
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="${canvas.width}" height="${canvas.height}" xlink:href="${dataUrl}" href="${dataUrl}"/></svg>`;
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "webgiverse-page.svg";
        a.click();
        URL.revokeObjectURL(a.href);
      } else {
        const a = document.createElement("a");
        a.href = canvas.toDataURL(format === "jpg" ? "image/jpeg" : "image/png", 0.94);
        a.download = `webgiverse-page.${format === "jpg" ? "jpg" : "png"}`;
        a.click();
      }

      await fetch("/api/history-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: "IMAGE",
          tool: "html-to-image",
          title: url ? `Capture URL : ${url}` : "Capture HTML",
          outputFormat: format,
          fileCount: 1,
          meta: { width, height },
        }),
      });
      updateTask(taskId, { status: "done" });
      toast.success("Capture exportée");
    } catch {
      updateTask(taskId, { status: "error" });
      toast.error("La capture a échoué — vérifiez votre HTML");
    } finally {
      setRendering(false);
    }
  }

  async function captureUrl() {
    if (!url.trim()) {
      toast.error("Saisissez une URL de page web");
      return;
    }
    setRendering(true);
    const taskId = addTask({
      name: `capture-${url.replace(/^https?:\/\//, "").slice(0, 40)}.${format}`,
      tool: "html-to-image",
      toolLabel: "HTML en IMAGE (URL)",
      kind: "image",
      status: "processing",
    });
    try {
      // API externe légère sécurisée par validateSafeExternalUrl côté serveur (anti-SSRF)
      const res = await fetch("/api/tools/screenshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), width, height }),
      });
      const data = (await res.json()) as { dataUrl?: string; error?: string };
      if (!res.ok || !data.dataUrl) {
        throw new Error(data.error ?? "Capture impossible");
      }

      const a = document.createElement("a");
      a.href = data.dataUrl;
      a.download = `webgiverse-capture.${format === "svg" ? "png" : format}`;
      a.click();

      await fetch("/api/history-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mediaType: "IMAGE",
          tool: "html-to-image",
          title: `Capture URL : ${url}`,
          outputFormat: format,
          fileCount: 1,
          meta: { width, height, mode: "url" },
        }),
      });
      updateTask(taskId, { status: "done" });
      toast.success("Capture de la page téléchargée");
    } catch (err) {
      updateTask(taskId, { status: "error" });
      toast.error(err instanceof Error ? err.message : "Capture impossible");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      {/* Aperçu rendu */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">Aperçu du rendu</h3>
          <span className="text-xs text-muted-foreground">{width} × {height} px</span>
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-white">
          <iframe
            ref={frameRef}
            title="Rendu HTML"
            className="h-[440px] w-full border-0"
            sandbox="allow-same-origin"
            srcDoc={html}
          />
        </div>
      </div>

      {/* Contrôles */}
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-net">
        <Tabs defaultValue="code">
          <TabsList className="w-full">
            <TabsTrigger value="code" className="flex-1">
              <IconCode size={14} className="mr-1" /> Code HTML
            </TabsTrigger>
            <TabsTrigger value="url" className="flex-1">
              <IconWorld size={14} className="mr-1" /> URL
            </TabsTrigger>
          </TabsList>

          <TabsContent value="code" className="mt-3 space-y-3">
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              spellCheck={false}
              className="h-64 w-full rounded-lg border border-input bg-[#0B1220] p-3 font-mono text-xs text-slate-200"
            />
          </TabsContent>

          <TabsContent value="url" className="mt-3 space-y-3">
            <div className="space-y-2">
              <Label>URL de la page</Label>
              <Input
                type="url"
                placeholder="https://exemple.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <Button onClick={captureUrl} disabled={rendering} variant="outline" className="w-full">
              {rendering ? <IconLoader2 size={15} className="animate-spin" /> : <IconWorld size={15} />} Capturer la page
            </Button>
            <p className="flex items-start gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#1E3A8A] dark:bg-[#16203A] px-3 py-2 text-xs text-muted-foreground">
              <IconInfoCircle size={14} className="mt-0.5 shrink-0 text-[#1D4ED8]" />
              La capture est déléguée à un service externe léger, sécurisé (anti-SSRF). Sans service configuré,
              utilisez l&apos;onglet « Code HTML » : Ctrl+U sur la page, copiez-collez le code.
            </p>
          </TabsContent>
        </Tabs>

        <div className="flex items-center gap-2">
          <span className="w-16 text-xs font-medium">Largeur</span>
          <Slider value={[width]} min={400} max={1600} step={50} onValueChange={([v]) => setWidth(v)} className="flex-1" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-16 text-xs font-medium">Hauteur</span>
          <Slider value={[height]} min={300} max={1200} step={50} onValueChange={([v]) => setHeight(v)} className="flex-1" />
        </div>

        <div className="flex gap-2">
          {(["jpg", "png", "svg"] as const).map((f) => (
            <Button
              key={f}
              size="sm"
              variant="outline"
              onClick={() => setFormat(f)}
              className={format === f ? "flex-1 border-[#1D4ED8] text-[#1D4ED8]" : "flex-1"}
            >
              {f.toUpperCase()}
            </Button>
          ))}
        </div>

        <Button onClick={capture} disabled={rendering} className="w-full bg-[#1D4ED8] hover:bg-[#1E40AF]">
          {rendering ? <IconLoader2 size={16} className="animate-spin" /> : <IconDownload size={16} />}
          Exporter la capture
        </Button>
      </div>
    </div>
  );
}
