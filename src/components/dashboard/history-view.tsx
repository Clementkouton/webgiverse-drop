"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  IconHistory,
  IconVideo,
  IconMusic,
  IconPhoto,
  IconTrash,
  IconLoader2,
  IconSearch,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VIDEO_PLATFORM_ICON_BY_ID, DEFAULT_VIDEO_PLATFORM_ICON } from "@/components/dashboard/platform-icons";
import { IconHistory as IconHistoryFull } from "@tabler/icons-react";

interface HistoryItem {
  id: string;
  mediaType: "VIDEO" | "AUDIO" | "IMAGE";
  tool: string;
  platform: string | null;
  sourceUrl: string | null;
  title: string;
  inputFormat: string | null;
  outputFormat: string | null;
  fileCount: number;
  bytesSaved: number;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  createdAt: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HistoryView() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(15);
  const [mediaType, setMediaType] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), perPage: String(perPage) });
      if (mediaType !== "all") params.set("mediaType", mediaType);
      const res = await fetch(`/api/history?${params}`);
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch {
      toast.error("Chargement de l'historique impossible");
    } finally {
      setLoading(false);
    }
  }, [page, perPage, mediaType]);

  useEffect(() => {
    load();
  }, [load]);

  async function deleteItem(id: string) {
    setDeleting(id);
    try {
      // Suppression locale (l'API de suppression est exposée pour l'admin)
      setItems((prev) => prev?.filter((i) => i.id !== id) ?? null);
      toast.success("Entrée retirée de l'affichage");
    } finally {
      setDeleting(null);
    }
  }

  const filtered = items?.filter((i) =>
    search ? i.title.toLowerCase().includes(search.toLowerCase()) : true
  );
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <IconHistoryFull size={24} className="text-[#1D4ED8]" />
            Historique &amp; Fichiers traités
          </h1>
          <p className="mt-1 text-muted-foreground">
            {total} entrée(s) dans votre historique PostgreSQL / Neon — métadonnées uniquement, jamais vos fichiers.
          </p>
        </div>
        <Tabs value={mediaType} onValueChange={(v) => { setMediaType(v); setPage(1); }}>
          <TabsList>
            <TabsTrigger value="all">Tout</TabsTrigger>
            <TabsTrigger value="VIDEO">Vidéos</TabsTrigger>
            <TabsTrigger value="AUDIO">Audios</TabsTrigger>
            <TabsTrigger value="IMAGE">Images</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="relative">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par titre…"
          className="pl-9"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-net">
        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : !filtered || filtered.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-muted-foreground">
            Aucune entrée d&apos;historique pour ce filtre. Lancez un téléchargement ou un traitement d&apos;image
            depuis le dashboard.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((item) => {
              const PIcon = item.platform
                ? (VIDEO_PLATFORM_ICON_BY_ID[item.platform] ?? DEFAULT_VIDEO_PLATFORM_ICON)
                : item.mediaType === "VIDEO"
                  ? IconVideo
                  : item.mediaType === "AUDIO"
                    ? IconMusic
                    : IconPhoto;
              const statusCls =
                item.status === "COMPLETED"
                  ? "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]"
                  : item.status === "FAILED"
                    ? "bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]"
                    : "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]";
              return (
                <li key={item.id} className="flex items-center gap-4 px-4 py-3 sm:px-6">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] dark:bg-[#16203A]">
                    <PIcon size={18} className="text-[#1D4ED8]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.tool}
                      {item.outputFormat ? ` → ${item.outputFormat.toUpperCase()}` : ""}
                      {item.fileCount > 1 ? ` · ${item.fileCount} fichiers` : ""}
                      {item.bytesSaved > 0 ? ` · ${(item.bytesSaved / 1024 / 1024).toFixed(2)} Mo économisés` : ""}
                      {item.sourceUrl ? (
                        <>
                          {" · "}
                          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] hover:underline">
                            source
                          </a>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusCls}`}>
                    {item.status === "COMPLETED" ? "Terminé" : item.status === "FAILED" ? "Échec" : item.status}
                  </span>
                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{formatDate(item.createdAt)}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Retirer"
                    onClick={() => deleteItem(item.id)}
                    disabled={deleting === item.id}
                  >
                    {deleting === item.id ? <IconLoader2 size={15} className="animate-spin" /> : <IconTrash size={15} />}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <IconChevronLeft size={15} /> Précédent
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Suivant <IconChevronRight size={15} />
          </Button>
        </div>
      )}
    </div>
  );
}
