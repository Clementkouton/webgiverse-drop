"use client";

import Link from "next/link";
import {
  IconDownload,
  IconPhoto,
  IconBrandTiktok,
  IconMusic,
  IconFileText,
  IconPhotoEdit,
  IconShieldLock,
  IconCrop,
  IconHistory,
  IconServer,
  IconBolt,
  IconArrowRight,
  IconApi,
} from "@tabler/icons-react";
import { VIDEO_PLATFORMS, IMAGE_TOOLS } from "@/lib/tools";
import { TablerIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";

export function LandingBento() {
  return (
    <section id="fonctionnalites" className="py-24 border-t border-border bg-white dark:bg-[#0C1220]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">Fonctionnalités</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Deux moteurs puissants, un seul abonnement
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Un extracteur multi-réseaux sociaux professionnel et une suite complète d&apos;édition d&apos;images —
            traités par lots, sauvegardés dans votre historique Neon.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Carte principale : Extracteur vidéo */}
          <div className="rounded-2xl border border-border bg-card p-8 shadow-net lg:col-span-2 flex flex-col">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#1D4ED8]">
                <IconDownload size={22} className="text-white" />
              </span>
              <div>
                <h3 className="text-xl font-semibold">Extraction Multi-Réseaux Sociaux</h3>
                <p className="text-sm text-muted-foreground">Détection automatique de la plateforme</p>
              </div>
            </div>
            <p className="mt-4 text-muted-foreground leading-relaxed">
              Collez un lien : Webgiverse Drop identifie instantanément la plateforme, affiche la miniature HD, le
              titre, la durée et l&apos;auteur, puis télécharge la vidéo MP4 en 4K, 1080p, 720p ou 480p — fusion des
              flux vidéo et audio via ffmpeg — ou convertit la piste audio en MP3 128/320 kbps et M4A.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {VIDEO_PLATFORMS.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium"
                  style={{ color: p.color }}
                >
                  <span className="inline-block size-2 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.name}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#6D28D9] bg-[#F5F3FF] dark:bg-[#2A1B4D] px-3 py-1.5 text-sm font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                <IconBrandTiktok size={15} /> Sans filigrane
              </span>
            </div>
            <div className="mt-auto pt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { icon: IconMusic, label: "MP3 / M4A", desc: "128 & 320 kbps" },
                { icon: IconFileText, label: "Miniature HD", desc: "JPG haute résolution" },
                { icon: IconServer, label: "Sans Docker", desc: "yt-dlp + ffmpeg natifs" },
              ].map((f) => (
                <div key={f.label} className="flex items-start gap-3 rounded-xl border border-border bg-background p-3">
                  <f.icon size={18} className="mt-0.5 text-[#1D4ED8] shrink-0" />
                  <div>
                    <div className="text-sm font-semibold">{f.label}</div>
                    <div className="text-xs text-muted-foreground">{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colonne droite : stats + suite image */}
          <div className="grid gap-4">
            <div className="rounded-2xl border border-border bg-[#0F172A] text-white p-8 shadow-net">
              <IconBolt size={28} className="text-[#60A5FA]" />
              <div className="mt-4 text-4xl font-bold">13 outils</div>
              <p className="mt-2 text-sm text-slate-300">
                100 % de la suite iLoveIMG intégrée : compression, redimensionnement, recadrage, conversions, filigrane,
                mèmes, détourage, floutage…
              </p>
              <Button asChild variant="outline" className="mt-6 border-slate-600 text-white hover:bg-slate-800 hover:text-white">
                <Link href="#outils-image">
                  Voir les 13 outils <IconArrowRight size={16} />
                </Link>
              </Button>
            </div>

            <div className="rounded-2xl border border-border bg-card p-8 shadow-net">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-[#6D28D9]">
                  <IconHistory size={22} className="text-white" />
                </span>
                <h3 className="text-lg font-semibold">Historique PostgreSQL / Neon</h3>
              </div>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Chaque vidéo, audio et image traité est enregistré dans votre historique avec statut, formats et espace
                économisé. Kanban de suivi des lots inclus.
              </p>
            </div>
          </div>
        </div>

        {/* Section outils image : grille des 13 outils */}
        <div id="outils-image" className="mt-24 scroll-mt-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-[#6D28D9]">Suite Édition d&apos;Images</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Les 13 outils, 100 % des besoins</h2>
            <p className="mt-4 text-muted-foreground">
              Traitement par lot (Batch) et prévisualisation avant / après sur chaque outil.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {IMAGE_TOOLS.map((tool) => (
              <Link
                key={tool.slug}
                href={`/dashboard/images/${tool.slug}`}
                className="group rounded-xl border border-border bg-card p-4 shadow-none hover:shadow-net hover:border-[#1D4ED8] transition-all"
              >
                <div className="flex items-start justify-between">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#16203A]">
                    <TablerIcon name={tool.icon} size={18} className="text-[#1D4ED8]" />
                  </span>
                  {tool.batch && (
                    <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2A1B4D] px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                      BATCH
                    </span>
                  )}
                </div>
                <div className="mt-3 text-sm font-semibold">{tool.name}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{tool.shortDesc}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* Outils vidéo ancre */}
        <div id="outils-video" className="mt-24 scroll-mt-24 rounded-2xl border border-border bg-card p-8 lg:p-12 shadow-net">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">Outils Vidéo</span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight">
                Téléchargeur Vidéo &amp; Audio complet
              </h2>
              <ul className="mt-6 space-y-3">
                {[
                  "Détection automatique : YouTube, TikTok, Instagram, Facebook, X/Twitter, Pinterest, Reddit",
                  "Métadonnées : miniature HD, titre, durée, auteur, statistiques",
                  "MP4 multi-qualités : 4K, 1080p Full HD, 720p HD, 480p (fusion vidéo + audio)",
                  "Suppression du filigrane sur TikTok et Instagram Reels",
                  "Audio seul : MP3 128/320 kbps et M4A qualité native",
                  "Miniature de couverture téléchargeable en JPG haute résolution",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <IconShieldLock size={16} className="mt-0.5 shrink-0 text-[#1D4ED8]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-[#0B1220] p-6 font-mono text-xs leading-6 text-slate-300">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">POST /api/video/info</div>
              <div className="text-[#60A5FA]">{`{ "url": "https://tiktok.com/@creator/video/..." }`}</div>
              <div className="mt-4 text-[10px] uppercase tracking-widest text-slate-500 mb-2">réponse</div>
              <div>{`{`}</div>
              <div className="pl-4">
                <span className="text-[#C4B5FD]">&quot;title&quot;</span>: &quot;Mon clip viral&quot;,
              </div>
              <div className="pl-4">
                <span className="text-[#C4B5FD]">&quot;duration&quot;</span>: &quot;0:47&quot;,
              </div>
              <div className="pl-4">
                <span className="text-[#C4B5FD]">&quot;formats&quot;</span>: [4K, 1080p, 720p, 480p, MP3…],
              </div>
              <div className="pl-4">
                <span className="text-[#C4B5FD]">&quot;noWatermark&quot;</span>: <span className="text-[#34D399]">true</span>,
              </div>
              <div>{`}`}</div>
              <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500">
                <IconApi size={14} /> Streaming direct sans conteneur Docker
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
