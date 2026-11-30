"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  IconUser,
  IconKey,
  IconLoader2,
  IconCheck,
  IconBrandStripe,
  IconShieldCheck,
  IconInfoCircle,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PLANS, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  plan: PlanId;
  licenseKey: string | null;
  createdAt: string;
  _count: { mediaHistory: number };
}

export function SettingsView() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingLicense, setSavingLicense] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setProfile(data.user);
          setName(data.user.name);
          setLicenseKey(data.user.licenseKey ?? "");
        }
        setLoading(false);
      })
      .catch(() => {
        toast.error("Chargement des paramètres impossible");
        setLoading(false);
      });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProfile((p) => (p ? { ...p, ...data.user } : p));
      toast.success("Profil mis à jour");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSavingProfile(false);
    }
  }

  async function saveLicense(action: "activate" | "remove") {
    setSavingLicense(true);
    try {
      if (action === "activate") {
        // Activation dédiée : validation + enregistrement + email de confirmation
        const res = await fetch("/api/license/activate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ licenseKey }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setProfile((p) => (p ? { ...p, ...data.user } : p));
        toast.success(`Licence activée — bienvenue au plan ${data.plan} !`);
      } else {
        // Retrait : repasse le compte au plan Gratuit
        const res = await fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ licenseKey: null }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setProfile((p) => (p ? { ...p, ...data.user } : p));
        toast.success("Licence retirée — compte repassé au plan Gratuit");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur de validation de la clé");
    } finally {
      setSavingLicense(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  const currentPlan = PLANS.find((p) => p.id === profile?.plan);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Paramètres &amp; Clé de licence</h1>
        <p className="mt-1 text-muted-foreground">Profil, plan d&apos;abonnement et activation Chariow.</p>
      </div>

      {/* Profil */}
      <form onSubmit={saveProfile} className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <IconUser size={18} className="text-[#1D4ED8]" /> Profil
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="settings-name">Nom complet</Label>
            <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-email">Adresse email</Label>
            <Input id="settings-email" value={profile?.email ?? ""} disabled className="opacity-60" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Membre depuis {profile ? new Date(profile.createdAt).toLocaleDateString("fr-FR") : "…"} ·{" "}
            {profile?._count.mediaHistory ?? 0} traitement(s) enregistré(s)
          </p>
          <Button
            type="submit"
            disabled={savingProfile || name === profile?.name}
            className="bg-[#1D4ED8] hover:bg-[#1E40AF]"
          >
            {savingProfile && <IconLoader2 size={15} className="animate-spin" />}
            Enregistrer
          </Button>
        </div>
      </form>

      {/* Plan actuel */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <IconShieldCheck size={18} className="text-[#6D28D9]" /> Plan actuel
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="rounded-xl bg-[#1D4ED8] px-5 py-3 text-lg font-bold text-white">
            {currentPlan?.name ?? profile?.plan}
          </span>
          <div className="text-sm text-muted-foreground">
            <p>{currentPlan?.tagline}</p>
            <p className="mt-1">
              {profile?.plan === "FREE"
                ? "5 vidéos/jour · lots de 3 images · upscale x2"
                : profile?.plan === "PRO"
                  ? "100 vidéos/jour · 4K · lots de 30 images · upscale x4"
                  : "500 vidéos/jour · 8K · lots de 200 images · API incluse"}
            </p>
          </div>
        </div>
      </div>

      {/* Clé de licence Chariow */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-net">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <IconKey size={18} className="text-[#1D4ED8]" /> Clé de licence Chariow
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Collez la clé reçue après votre achat sur la boutique{" "}
          <a href="https://chariow.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1D4ED8] underline underline-offset-4">
            Chariow
          </a>{" "}
          pour débloquer les plans Pro ou Agence instantanément.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Input
            value={licenseKey}
            onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
            placeholder="WD-PRO-XXXX-XXXX ou WD-AGENCY-XXXX-XXXX"
            className="flex-1 font-mono"
          />
          <Button
            onClick={() => saveLicense("activate")}
            disabled={savingLicense || !licenseKey.trim()}
            className="bg-[#1D4ED8] hover:bg-[#1E40AF]"
          >
            {savingLicense ? <IconLoader2 size={15} className="animate-spin" /> : <IconCheck size={15} />}
            Activer
          </Button>
          {profile?.licenseKey && (
            <Button
              variant="outline"
              onClick={() => saveLicense("remove")}
              disabled={savingLicense}
              className="text-destructive border-destructive/40 hover:bg-destructive/10"
            >
              Retirer la licence
            </Button>
          )}
        </div>

        {profile?.licenseKey && (
          <p className="mt-3 flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] dark:border-[#065F46] dark:bg-[#0D1E17] px-3 py-2 text-sm text-[#059669]">
            <IconCheck size={15} />
            Licence active : <span className="font-mono font-bold">{profile.licenseKey}</span> (plan {profile.plan})
          </p>
        )}

        <p className="mt-4 flex items-start gap-2 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] dark:border-[#1E3A8A] dark:bg-[#16203A] px-3 py-2 text-xs text-muted-foreground">
          <IconInfoCircle size={14} className="mt-0.5 shrink-0 text-[#1D4ED8]" />
          {process.env.CHARIOW_API_KEY
            ? "Les clés sont vérifiées en temps réel auprès de l'API Chariow avant activation."
            : "Mode environnement sans clé API Chariow : la clé est validée par son format. Configurez CHARIOW_API_KEY pour activer la vérification temps réel."}
        </p>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <IconBrandStripe size={14} />
          Les webhooks de paiement (achat, renouvellement) mettent aussi à jour votre plan automatiquement via
          /api/webhooks/chariow.
        </p>
      </div>
    </div>
  );
}
