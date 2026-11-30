"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { IconInfoCircle, IconTrash, IconUpload } from "@tabler/icons-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ImageTool } from "@/lib/tools";

interface PanelProps {
  tool: ImageTool;
  options: Record<string, unknown>;
  setOptions: (patch: Record<string, unknown>) => void;
  files: Array<{ id: string; file: File; previewUrl: string; status: string }>;
  processing: boolean;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-semibold">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Panneau d'options par outil — contrôlé par ClientImageTool via (options, setOptions) */
export function ToolOptionsPanel({ tool, options, setOptions, files, processing }: PanelProps) {
  switch (tool.slug) {
    case "compress-image":
      return <CompressPanel options={options} setOptions={setOptions} />;
    case "resize-image":
      return <ResizePanel options={options} setOptions={setOptions} />;
    case "crop-image":
      return <CropPanel options={options} setOptions={setOptions} files={files} processing={processing} />;
    case "convert-to-jpg":
      return <ConvertToJpgPanel />;
    case "convert-from-jpg":
      return <ConvertFromJpgPanel options={options} setOptions={setOptions} />;
    case "rotate-image":
      return <RotatePanel options={options} setOptions={setOptions} />;
    case "upscale-image":
      return <UpscalePanel options={options} setOptions={setOptions} />;
    case "watermark-image":
      return <WatermarkPanel options={options} setOptions={setOptions} files={files} />;
    case "remove-background":
      return <RemoveBgPanel options={options} setOptions={setOptions} files={files} />;
    case "blur-face":
      return <BlurPanel options={options} setOptions={setOptions} files={files} />;
    default:
      return null;
  }
}

/* ============ COMPRESS ============ */
function CompressPanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions">) {
  const quality = Number(options.quality ?? 75);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Field label="Niveau de qualité" hint={`${quality}% — plus bas = fichier plus léger (recommandé : 70–85 %)`}>
        <div className="flex items-center gap-3">
          <Slider
            value={[quality]}
            min={10}
            max={100}
            step={5}
            onValueChange={([v]) => setOptions({ quality: v })}
            className="flex-1"
          />
          <span className="w-12 text-right text-sm font-bold text-[#1D4ED8]">{quality}%</span>
        </div>
      </Field>
      <Field label="Préréglages" hint="Lossless : compression maximale sans perte visuelle perceptible">
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Lossless", q: 92 },
            { label: "Équilibré", q: 75 },
            { label: "Aggressif", q: 45 },
          ].map((p) => (
            <Button
              key={p.label}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOptions({ quality: p.q })}
              className={quality === p.q ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </Field>
    </div>
  );
}

/* ============ RESIZE ============ */
function ResizePanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions">) {
  const mode = Number(options.percent ?? 0) > 0 ? "percent" : "pixels";
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Tabs
        value={mode}
        onValueChange={(v) => setOptions({ percent: v === "percent" ? 50 : 0, width: v === "pixels" ? 1200 : undefined, height: undefined })}
      >
        <TabsList>
          <TabsTrigger value="pixels">Pixels</TabsTrigger>
          <TabsTrigger value="percent">Pourcentage</TabsTrigger>
        </TabsList>
        <TabsContent value="pixels" className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Largeur (px)">
              <Input
                type="number"
                min={1}
                placeholder="1200"
                value={options.width ? String(options.width) : ""}
                onChange={(e) => setOptions({ width: e.target.value ? Number(e.target.value) : undefined })}
              />
            </Field>
            <Field label="Hauteur (px)">
              <Input
                type="number"
                min={1}
                placeholder="auto si verrouillée"
                value={options.height ? String(options.height) : ""}
                onChange={(e) => setOptions({ height: e.target.value ? Number(e.target.value) : undefined })}
              />
            </Field>
          </div>
          <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5">
            <span className="text-sm font-medium">Verrouiller les proportions</span>
            <Switch
              checked={options.lockRatio !== false}
              onCheckedChange={(v) => setOptions({ lockRatio: v })}
            />
          </label>
        </TabsContent>
        <TabsContent value="percent" className="mt-4">
          <Field label="Échelle (%)" hint="50 % = moitié des dimensions · 200 % = double">
            <div className="flex items-center gap-3">
              <Slider
                value={[Number(options.percent ?? 50)]}
                min={5}
                max={300}
                step={5}
                onValueChange={([v]) => setOptions({ percent: v })}
                className="flex-1"
              />
              <span className="w-14 text-right text-sm font-bold text-[#1D4ED8]">{Number(options.percent ?? 50)}%</span>
            </div>
          </Field>
        </TabsContent>
      </Tabs>

      <Field label="Mode d'ajustement" hint="Utilisé quand les deux dimensions sont fixées">
        <select
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={String(options.fit ?? "cover")}
          onChange={(e) => setOptions({ fit: e.target.value })}
        >
          <option value="cover">Cover — remplir en recadrant</option>
          <option value="contain">Contain — tout afficher (bandes)</option>
          <option value="fill">Fill — étirer</option>
          <option value="inside">Inside — ne pas dépasser</option>
        </select>
      </Field>
    </div>
  );
}

/* ============ CROP ============ */
const CROP_RATIOS = [
  { label: "Libre", value: undefined },
  { label: "1:1 Carré", value: 1 },
  { label: "16:9 Wide", value: 16 / 9 },
  { label: "4:5 Instagram", value: 4 / 5 },
  { label: "9:16 Story", value: 9 / 16 },
];

function CropPanel({ options, setOptions, files, processing }: Pick<PanelProps, "options" | "setOptions" | "files" | "processing">) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const ratio = options.ratio as number | undefined;
  const previewFile = files[0];

  if (!previewFile) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <IconInfoCircle size={15} />
        Ajoutez une image pour définir la zone de recadrage interactive.
      </p>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <div className="relative h-80 overflow-hidden rounded-xl border border-border bg-[#0B1220]">
        {processing ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <IconUpload size={22} className="animate-pulse" />
          </div>
        ) : (
          <Cropper
            image={previewFile.previewUrl}
            crop={crop}
            zoom={zoom}
            aspect={ratio}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => {
              // Zone normalisée 0..1 relative à l'image affichée
              if (pixels && pixels.width > 0) {
                setOptions({
                  rect: {
                    x: pixels.x,
                    y: pixels.y,
                    width: pixels.width,
                    height: pixels.height,
                  },
                });
              }
            }}
            showGrid
            objectFit="contain"
            style={{ mediaStyle: { maxHeight: "20rem" } }}
          />
        )}
      </div>

      <div className="space-y-4">
        <Field label="Ratio prédéfini">
          <div className="flex flex-wrap gap-2">
            {CROP_RATIOS.map((r) => (
              <Button
                key={r.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOptions({ ratio: r.value })}
                className={(r.value === ratio) ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
              >
                {r.label}
              </Button>
            ))}
          </div>
        </Field>
        <Field label={`Zoom — ${Math.round(zoom * 100)}%`}>
          <Slider value={[zoom]} min={1} max={3} step={0.05} onValueChange={([v]) => setZoom(v)} />
        </Field>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Déplacez le cadre à la souris. La zone (en coordonnées relatives) est appliquée à toutes les images du lot,
          en proportion de leurs dimensions.
        </p>
      </div>
    </div>
  );
}

/* ============ CONVERT ============ */
function ConvertToJpgPanel() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#1E3A8A] dark:bg-[#16203A] px-4 py-3">
      <IconInfoCircle size={18} className="mt-0.5 shrink-0 text-[#1D4ED8]" />
      <div className="text-sm text-muted-foreground">
        Formats sources acceptés : <strong className="text-foreground">PNG, GIF, TIFF, SVG, WEBP, AVIF, HEIC/HEIF</strong>.
        La transparence est aplatie sur fond blanc. Les formats RAW/PSD propriétaires ne sont pas supportés par le
        moteur de votre navigateur — un message d&apos;erreur clair s&apos;affiche.
      </div>
    </div>
  );
}

function ConvertFromJpgPanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions">) {
  return (
    <Field label="Format de sortie" hint="Choisissez PNG (sans perte) ou GIF">
      <div className="flex gap-2">
        {[
          { id: "png", label: "PNG" },
          { id: "gif", label: "GIF" },
        ].map((f) => (
          <Button
            key={f.id}
            type="button"
            variant="outline"
            onClick={() => setOptions({ to: f.id })}
            className={String(options.to ?? "png") === f.id ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
          >
            {f.label}
          </Button>
        ))}
      </div>
    </Field>
  );
}

/* ============ ROTATE ============ */
function RotatePanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions">) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      <Field label="Rotation">
        <div className="flex flex-wrap gap-2">
          {[
            { a: 0, label: "0°" },
            { a: 90, label: "90° ↻" },
            { a: 180, label: "180°" },
            { a: 270, label: "270° ↺" },
          ].map((r) => (
            <Button
              key={r.a}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOptions({ angle: r.a })}
              className={Number(options.angle ?? 0) === r.a ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
            >
              {r.label}
            </Button>
          ))}
        </div>
      </Field>
      <Field label="Miroir">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "h", label: "Horizontal ⇄" },
            { id: "v", label: "Vertical ⇅" },
          ].map((f) => (
            <Button
              key={f.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOptions({ flip: options.flip === f.id ? null : f.id })}
              className={options.flip === f.id ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
            >
              {f.label}
            </Button>
          ))}
        </div>
      </Field>
      <Field label="Filtre intelligent" hint="Ne traiter que certaines orientations (les autres sont ignorées)">
        <select
          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
          value={String(options.smart ?? "all")}
          onChange={(e) => setOptions({ smart: e.target.value === "all" ? null : e.target.value })}
        >
          <option value="all">Toutes les images</option>
          <option value="landscape">Uniquement paysage</option>
          <option value="portrait">Uniquement portrait</option>
        </select>
      </Field>
    </div>
  );
}

/* ============ UPSCALE ============ */
function UpscalePanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions">) {
  const scale = Number(options.scale ?? 2);
  return (
    <Field label="Facteur d'agrandissement" hint="Lanczos3 + renforcement de netteté pour préserver les contours">
      <div className="flex gap-2">
        {[2, 4].map((s) => (
          <Button
            key={s}
            type="button"
            variant="outline"
            onClick={() => setOptions({ scale: s })}
            className={scale === s ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
          >
            ×{s} — {s === 2 ? "x2 résolution" : "x4 résolution"}
          </Button>
        ))}
      </div>
    </Field>
  );
}

/* ============ WATERMARK ============ */
function WatermarkPanel({ options, setOptions }: Pick<PanelProps, "options" | "setOptions" | "files">) {
  const type = String(options.type ?? "text");
  const [logoName, setLogoName] = useState<string | null>(null);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Tabs value={type} onValueChange={(v) => setOptions({ type: v })}>
        <TabsList>
          <TabsTrigger value="text">Texte</TabsTrigger>
          <TabsTrigger value="logo">Logo</TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="mt-4 space-y-4">
          <Field label="Texte du filigrane">
            <Input
              placeholder="© Webgiverse Drop"
              value={String(options.text ?? "")}
              onChange={(e) => setOptions({ text: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Couleur">
              <input
                type="color"
                className="h-10 w-full cursor-pointer rounded-lg border border-input bg-background p-1"
                value={String(options.color ?? "#FFFFFF")}
                onChange={(e) => setOptions({ color: e.target.value })}
              />
            </Field>
            <Field label="Taille du texte">
              <div className="flex items-center gap-2 pt-1">
                <Slider
                  value={[Number(options.fontSize ?? 5)]}
                  min={2}
                  max={16}
                  onValueChange={([v]) => setOptions({ fontSize: v })}
                  className="flex-1"
                />
                <span className="w-10 text-right text-xs font-bold text-[#1D4ED8]">
                  {Number(options.fontSize ?? 5)}%
                </span>
              </div>
            </Field>
          </div>
        </TabsContent>

        <TabsContent value="logo" className="mt-4 space-y-4">
          <Field label="Image du logo (PNG transparent recommandé)">
            <label className="flex h-20 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background text-sm text-muted-foreground hover:border-[#1D4ED8]">
              <IconUpload size={16} />
              {logoName ?? "Choisir un logo…"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    setOptions({ logoDataUrl: String(reader.result) });
                    setLogoName(file.name);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </Field>
          <Field label={`Taille du logo — ${Number(options.logoScale ?? 25)}% de la largeur`}>
            <Slider
              value={[Number(options.logoScale ?? 25)]}
              min={5}
              max={60}
              onValueChange={([v]) => setOptions({ logoScale: v })}
            />
          </Field>
        </TabsContent>
      </Tabs>

      <div className="space-y-4">
        <Field label={`Opacité — ${Number(options.opacity ?? 50)}%`}>
          <Slider
            value={[Number(options.opacity ?? 50)]}
            min={5}
            max={100}
            onValueChange={([v]) => setOptions({ opacity: v })}
          />
        </Field>
        <Field label={`Rotation — ${Number(options.rotation ?? 0)}°`}>
          <Slider
            value={[Number(options.rotation ?? 0)]}
            min={-90}
            max={90}
            onValueChange={([v]) => setOptions({ rotation: v })}
          />
        </Field>
        <Field label="Position (grille 3x3)">
          <div className="grid w-32 grid-cols-3 gap-1">
            {Array.from({ length: 9 }).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Position ${i + 1}`}
                onClick={() => setOptions({ position: i + 1 })}
                className={`h-9 rounded-md border transition-colors ${
                  Number(options.position ?? 9) === i + 1
                    ? "border-[#1D4ED8] bg-[#1D4ED8]"
                    : "border-border bg-background hover:border-[#1D4ED8]"
                }`}
              />
            ))}
          </div>
        </Field>
        <Field label={`Marge — ${Number(options.margin ?? 20)} px`}>
          <Slider
            value={[Number(options.margin ?? 20)]}
            min={0}
            max={120}
            onValueChange={([v]) => setOptions({ margin: v })}
          />
        </Field>
      </div>
    </div>
  );
}

/* ============ REMOVE BACKGROUND ============ */
function RemoveBgPanel({ options, setOptions, files }: Pick<PanelProps, "options" | "setOptions" | "files">) {
  const tolerance = Number(options.tolerance ?? 30);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Field label="Tolérance de détection du fond" hint="Élevez la valeur si des zones du fond subsistent ; réduisez si le sujet est rogné">
        <div className="flex items-center gap-3">
          <Slider value={[tolerance]} min={5} max={80} onValueChange={([v]) => setOptions({ tolerance: v })} className="flex-1" />
          <span className="w-12 text-right text-sm font-bold text-[#1D4ED8]">{tolerance}</span>
        </div>
      </Field>
      <Field label="Adoucissement des contours (feather)">
        <div className="flex items-center gap-3">
          <Slider
            value={[Number(options.feather ?? 1)]}
            min={0}
            max={3}
            step={1}
            onValueChange={([v]) => setOptions({ feather: v })}
            className="flex-1"
          />
          <span className="w-12 text-right text-sm font-bold text-[#1D4ED8]">{Number(options.feather ?? 1)} px</span>
        </div>
      </Field>
      {files.length === 0 && (
        <p className="md:col-span-2 text-xs text-muted-foreground">
          Astuce : l&apos;algorithme analyse les couleurs du pourtour (fond uni ou dégradé doux) et propage la
          transparence vers l&apos;intérieur. Les fonds très complexes (multicolores) donnent de meilleurs résultats
          avec une tolérance plus faible.
        </p>
      )}
    </div>
  );
}

/* ============ BLUR ============ */
interface BlurRegion {
  id: string;
  x: number; // 0..1
  y: number;
  w: number;
  h: number;
}

function BlurPanel({ options, setOptions, files }: Pick<PanelProps, "options" | "setOptions" | "files">) {
  const previewFile = files[0];
  const [regions, setRegions] = useState<BlurRegion[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [current, setCurrent] = useState<BlurRegion | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const syncOptions = (list: BlurRegion[]) => {
    setOptions({
      regions: list.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h })),
    });
  };

  function relativePos(e: React.MouseEvent | MouseEvent, rect: DOMRect) {
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }

  function onMouseDown(e: React.MouseEvent) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const p = relativePos(e, rect);
    setDragStart(p);
    setCurrent({ id: "temp", x: p.x, y: p.y, w: 0, h: 0 });
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragStart || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const p = relativePos(e, rect);
    setCurrent({
      id: "temp",
      x: Math.min(dragStart.x, p.x),
      y: Math.min(dragStart.y, p.y),
      w: Math.abs(p.x - dragStart.x),
      h: Math.abs(p.y - dragStart.y),
    });
  }

  function onMouseUp() {
    if (current && current.w > 0.02 && current.h > 0.02) {
      const id = `r_${Date.now()}`;
      const next = [...regions, { ...current, id }];
      setRegions(next);
      syncOptions(next);
    }
    setDragStart(null);
    setCurrent(null);
  }

  const mode = String(options.mode ?? "blur");

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <div>
        {previewFile ? (
          <div
            ref={containerRef}
            className="relative inline-block max-h-96 cursor-crosshair select-none overflow-hidden rounded-xl border border-border"
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
          >
            { }
            <img src={previewFile.previewUrl} alt="Zone à flouter" className="max-h-96 w-auto" draggable={false} />
            {[...regions, ...(current ? [current] : [])].map((r) => (
              <div
                key={r.id}
                className="absolute border-2 border-dashed border-[#1D4ED8] bg-[#1D4ED8]/15"
                style={{
                  left: `${r.x * 100}%`,
                  top: `${r.y * 100}%`,
                  width: `${r.w * 100}%`,
                  height: `${r.h * 100}%`,
                }}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Ajoutez une image pour sélectionner les zones à flouter.</p>
        )}
      </div>

      <div className="space-y-4">
        <Field label="Type d'effet">
          <div className="flex gap-2">
            {[
              { id: "blur", label: "Flou gaussien" },
              { id: "pixelate", label: "Pixellisation" },
            ].map((m) => (
              <Button
                key={m.id}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOptions({ mode: m.id })}
                className={mode === m.id ? "border-[#1D4ED8] text-[#1D4ED8]" : ""}
              >
                {m.label}
              </Button>
            ))}
          </div>
        </Field>
        <Field label={`Intensité — ${Number(options.intensity ?? 8)}`}>
          <Slider
            value={[Number(options.intensity ?? 8)]}
            min={2}
            max={30}
            onValueChange={([v]) => setOptions({ intensity: v })}
          />
        </Field>
        <div>
          <Label className="text-sm font-semibold">Zones sélectionnées : {regions.length}</Label>
          <div className="mt-2 space-y-1.5">
            {regions.map((r, i) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-1.5 text-xs">
                <span>
                  Zone {i + 1} — {Math.round(r.w * 100)}% × {Math.round(r.h * 100)}%
                </span>
                <button
                  onClick={() => {
                    const next = regions.filter((x) => x.id !== r.id);
                    setRegions(next);
                    syncOptions(next);
                  }}
                  aria-label="Supprimer la zone"
                  className="text-muted-foreground hover:text-destructive"
                >
                  <IconTrash size={13} />
                </button>
              </div>
            ))}
            {regions.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Tracez des rectangles directement sur l&apos;aperçu (visages, plaques, données privées).
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
