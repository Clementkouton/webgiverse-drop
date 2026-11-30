"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  IconUsers,
  IconShieldCheck,
  IconVideo,
  IconPhoto,
  IconMusic,
  IconRefresh,
  IconLoader2,
  IconCrown,
  IconUserPlus,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  provider: string;
  plan: PlanId;
  role: "USER" | "ADMIN";
  createdAt: string;
  treatments: number;
}

interface AdminStats {
  totalUsers: number;
  plansCount: Record<"FREE" | "PRO" | "AGENCY", number>;
  mediaCount: Record<"VIDEO" | "AUDIO" | "IMAGE", number>;
  providersCount: Record<string, number>;
  users: AdminUser[];
}

/** Panneau d'administration : statistiques live, gestion des plans, mise à jour yt-dlp */
export function AdminPanel({ initial }: { initial: AdminStats }) {
  const [stats, setStats] = useState<AdminStats>(initial);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [updatingYtdlp, setUpdatingYtdlp] = useState(false);

  async function changePlan(userId: string, plan: PlanId) {
    setUpdatingUser(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, plan }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStats((s) => ({
        ...s,
        users: s.users.map((u) => (u.id === userId ? { ...u, plan } : u)),
        plansCount: recount(s.plansCount, s.users, userId, plan),
      }));
      toast.success(`Plan modifié : ${plan}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Modification impossible");
    } finally {
      setUpdatingUser(null);
    }
  }

  async function refreshUsers() {
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStats((s) => ({
        ...s,
        users: data.users.map((u: Record<string, unknown>) => ({
          id: String(u.id),
          name: String(u.name),
          email: String(u.email),
          provider: String(u.provider),
          plan: String(u.plan) as PlanId,
          role: String(u.role) as "USER" | "ADMIN",
          createdAt: String(u.createdAt),
          treatments: Number((u as { _count?: { mediaHistory?: number } })._count?.mediaHistory ?? 0),
        })),
      }));
      toast.success("Liste actualisée");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Actualisation impossible");
    }
  }

  async function updateYtDlp() {
    setUpdatingYtdlp(true);
    try {
      const res = await fetch("/api/admin/update-ytdlp", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(data.message, { duration: 8000 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mise à jour impossible");
    } finally {
      setUpdatingYtdlp(false);
    }
  }

  const paidUsers = stats.plansCount.PRO + stats.plansCount.AGENCY;
  const conversion = stats.totalUsers > 0 ? ((paidUsers / stats.totalUsers) * 100).toFixed(1) : "0";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <IconShieldCheck size={24} className="text-[#6D28D9]" />
            Administration
          </h1>
          <p className="mt-1 text-muted-foreground">Statistiques en direct depuis Neon, gestion des plans et maintenance yt-dlp.</p>
        </div>
        <Button
          onClick={updateYtDlp}
          disabled={updatingYtdlp}
          variant="outline"
          className="border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
        >
          {updatingYtdlp ? <IconLoader2 size={16} className="animate-spin" /> : <IconRefresh size={16} />}
          {updatingYtdlp ? "Mise à jour en cours…" : "Mettre à jour yt-dlp"}
        </Button>
      </div>

      {/* Cartes de statistiques */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={<IconUsers size={20} />} label="Utilisateurs" value={stats.totalUsers} sub={`${stats.providersCount.credentials ?? 0} email · ${stats.providersCount.google ?? 0} Google · ${stats.providersCount.github ?? 0} GitHub`} />
        <StatCard icon={<IconCrown size={20} />} label="Plans payants" value={paidUsers} sub={`${stats.plansCount.PRO} Pro · ${stats.plansCount.AGENCY} Agence · conversion ${conversion} %`} accent="#6D28D9" />
        <StatCard icon={<IconVideo size={20} />} label="Vidéos traitées" value={stats.mediaCount.VIDEO} sub={`${stats.mediaCount.AUDIO} audio(s)`} accent="#1D4ED8" />
        <StatCard icon={<IconPhoto size={20} />} label="Images traitées" value={stats.mediaCount.IMAGE} sub="tous outils confondus" accent="#059669" />
      </div>

      {/* Répartition des plans */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h2 className="text-base font-semibold">Répartition des plans</h2>
        <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full border border-border">
          {(["FREE", "PRO", "AGENCY"] as const).map((p) => {
            const count = stats.plansCount[p];
            const pct = stats.totalUsers > 0 ? (count / stats.totalUsers) * 100 : 0;
            if (pct === 0) return null;
            return (
              <div
                key={p}
                className={p === "FREE" ? "bg-[#94A3B8]" : p === "PRO" ? "bg-[#1D4ED8]" : "bg-[#6D28D9]"}
                style={{ width: `${pct}%` }}
                title={`${p} : ${count}`}
              />
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#94A3B8]" /> Gratuit — {stats.plansCount.FREE}</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#1D4ED8]" /> Pro Créateur — {stats.plansCount.PRO}</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#6D28D9]" /> Agence — {stats.plansCount.AGENCY}</span>
        </div>
      </div>

      {/* Derniers inscrits */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <IconUserPlus size={18} className="text-[#1D4ED8]" /> Derniers inscrits
          </h2>
          <Button variant="outline" size="sm" onClick={refreshUsers}>
            <IconRefresh size={14} /> Actualiser
          </Button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-2 pr-4 font-semibold">Utilisateur</th>
                <th className="pb-2 pr-4 font-semibold">Connexion</th>
                <th className="pb-2 pr-4 font-semibold">Inscrit le</th>
                <th className="pb-2 pr-4 font-semibold">Traitements</th>
                <th className="pb-2 pr-4 font-semibold">Plan actuel</th>
                <th className="pb-2 font-semibold">Changer le plan</th>
              </tr>
            </thead>
            <tbody>
              {stats.users.map((u) => (
                <tr key={u.id} className="border-b border-border/60 last:border-0">
                  <td className="py-3 pr-4">
                    <p className="font-semibold">{u.name}{u.role === "ADMIN" && <span className="ml-2 rounded-full bg-[#6D28D9] px-2 py-0.5 text-[10px] font-bold text-white">ADMIN</span>}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="py-3 pr-4 capitalize text-muted-foreground">{u.provider}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{new Date(u.createdAt).toLocaleDateString("fr-FR")}</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <IconMusic size={13} /> {u.treatments}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-bold",
                        u.plan === "FREE" && "bg-secondary text-foreground",
                        u.plan === "PRO" && "bg-[#1D4ED8] text-white",
                        u.plan === "AGENCY" && "bg-[#6D28D9] text-white"
                      )}
                    >
                      {u.plan}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {PLANS.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => changePlan(u.id, p.id)}
                          disabled={updatingUser === u.id || u.plan === p.id}
                          className={cn(
                            "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors",
                            u.plan === p.id
                              ? "border-border bg-secondary text-muted-foreground"
                              : "border-border bg-background hover:bg-secondary hover:text-foreground"
                          )}
                        >
                          {updatingUser === u.id && u.plan !== p.id ? (
                            <IconLoader2 size={11} className="animate-spin" />
                          ) : (
                            p.id
                          )}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {stats.users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Aucun utilisateur inscrit pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function recount(
  plans: Record<"FREE" | "PRO" | "AGENCY", number>,
  users: AdminUser[],
  userId: string,
  newPlan: PlanId
): Record<"FREE" | "PRO" | "AGENCY", number> {
  const target = users.find((u) => u.id === userId);
  if (!target || target.plan === newPlan) return plans;
  const next = { ...plans };
  next[target.plan] = Math.max(0, next[target.plan] - 1);
  next[newPlan] += 1;
  return next;
}

function StatCard({ icon, label, value, sub, accent = "#1D4ED8" }: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-net">
      <div className="flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-lg text-white" style={{ backgroundColor: accent }}>
          {icon}
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight">{typeof value === "number" ? value.toLocaleString("fr-FR") : value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
