"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  IconDownload,
  IconPhoto,
  IconStar,
  IconCheck,
  IconMusic,
  IconHistory,
  IconSettings,
  IconLayoutDashboard,
} from "@tabler/icons-react";

const TESTIMONIALS = [
  {
    name: "Awa Diallo",
    role: "Créatrice TikTok · 480k abonnés",
    text: "Je récupère mes clips TikTok sans filigrane en 1080p et je les recadre en 4:5 pour Instagram en deux minutes. Webgiverse Drop a remplacé trois applications.",
    initials: "AD",
    color: "#1D4ED8",
  },
  {
    name: "Marc Lefèvre",
    role: "Community Manager, agence Pulse",
    text: "Le traitement par lot est redoutable : 40 visuels compressés et filigranés en un clic, avec le suivi Kanban. Mes clients voient la différence de qualité.",
    initials: "ML",
    color: "#6D28D9",
  },
  {
    name: "Sophie Nguyen",
    role: "YouTubeuse · 120k abonnés",
    text: "Miniatures en JPG HD, extraits MP3 320 kbps pour mes podcasts, historique propre… L'espace SaaS que j'attendais depuis des années.",
    initials: "SN",
    color: "#059669",
  },
];

/** Colonne droite des pages auth : motif architecturale + témoignage animé + aperçu dashboard */
export function AuthVisual() {
  const testimonial = TESTIMONIALS[0];

  return (
    <div className="relative hidden lg:flex flex-col justify-center bg-grid-architectural px-12 py-16 overflow-hidden">
      {/* Bandeau supérieur */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-12 py-6">
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
          Propulsé par l&apos;agence Webgiverse
        </span>
        <span className="rounded-full border border-slate-700 bg-[#111827] px-3 py-1 text-xs font-medium text-slate-300">
          7 plateformes · 13 outils · 1 compte
        </span>
      </div>

      {/* Carte de témoignage animée */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="relative z-10 max-w-md rounded-2xl border border-slate-700 bg-[#111827] p-6 shadow-net"
      >
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <IconStar key={i} size={16} className="text-[#FBBF24]" fill="currentColor" />
          ))}
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-200">« {testimonial.text} »</p>
        <div className="mt-5 flex items-center gap-3">
          <span
            className="flex size-10 items-center justify-center rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: testimonial.color }}
          >
            {testimonial.initials}
          </span>
          <div>
            <div className="text-sm font-semibold text-white">{testimonial.name}</div>
            <div className="text-xs text-slate-400">{testimonial.role}</div>
          </div>
        </div>
      </motion.div>

      {/* Aperçu miniature du Dashboard */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.35 }}
        className="relative z-10 mt-6 max-w-md rounded-2xl border border-slate-700 bg-[#0B1220] overflow-hidden shadow-net"
      >
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-slate-600" />
          <span className="size-2.5 rounded-full bg-slate-600" />
          <span className="size-2.5 rounded-full bg-slate-600" />
          <span className="ml-3 text-[10px] text-slate-500">Webgiverse Drop — Workspace</span>
        </div>
        <div className="grid grid-cols-[160px_1fr]">
          <div className="border-r border-slate-800 p-3 space-y-1">
            {[
              { icon: IconLayoutDashboard, label: "Vue d'ensemble", active: true },
              { icon: IconDownload, label: "Vidéo & Audio" },
              { icon: IconPhoto, label: "Suite Images" },
              { icon: IconHistory, label: "Historique" },
              { icon: IconSettings, label: "Paramètres" },
            ].map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[10px] font-medium ${
                  item.active ? "bg-[#16203A] text-[#93B4FF]" : "text-slate-400"
                }`}
              >
                <item.icon size={13} />
                {item.label}
              </div>
            ))}
          </div>
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {[
                { v: "128", c: "#60A5FA" },
                { v: "1 042", c: "#C4B5FD" },
                { v: "3,7 Go", c: "#34D399" },
              ].map((kpi) => (
                <div key={kpi.v} className="rounded-lg border border-slate-800 bg-[#111827] p-2">
                  <div className="text-xs font-bold" style={{ color: kpi.c }}>
                    {kpi.v}
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-lg border-2 border-dashed border-slate-700 bg-[#111827] p-4 text-center">
              <div className="mx-auto flex size-8 items-center justify-center rounded-md bg-[#1D4ED8]">
                <IconDownload size={15} className="text-white" />
              </div>
              <div className="mt-2 text-[10px] font-semibold text-slate-200">Dropzone universelle</div>
              <div className="text-[9px] text-slate-500">URL sociale ou images</div>
            </div>
            <div className="space-y-1.5">
              {[
                "clip-tiktok-4k.mp4",
                "banniere-instagram.png",
                "podcast-ep12.mp3",
              ].map((f, i) => (
                <div key={f} className="flex items-center justify-between rounded-md border border-slate-800 px-2 py-1">
                  <span className="flex items-center gap-1.5 text-[9px] text-slate-300 truncate">
                    {i === 2 ? <IconMusic size={11} /> : <IconCheck size={11} className="text-[#34D399]" />}
                    {f}
                  </span>
                  <span className="text-[8px] font-semibold text-[#34D399]">
                    {i === 2 ? "128 kbps" : "Terminé"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Points statistiques */}
      <div className="relative z-10 mt-8 grid grid-cols-3 gap-3 max-w-md">
        {[
          { value: "+25 000", label: "médias extraits" },
          { value: "99,9 %", label: "disponibilité" },
          { value: "13 outils", label: "suite image" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-slate-700 bg-[#111827] p-3 text-center">
            <div className="text-sm font-bold text-white">{stat.value}</div>
            <div className="text-[10px] text-slate-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Logo filigrane discret */}
      <Image
        src="/logo-dark.png"
        alt=""
        width={144}
        height={40}
        className="absolute bottom-6 right-10 opacity-40"
        style={{ width: 144, height: 40 }}
        aria-hidden
      />
    </div>
  );
}
