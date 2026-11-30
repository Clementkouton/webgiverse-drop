"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { IconLoader2, IconKey, IconCircleCheck, IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/auth/password-input";

function passwordScore(pwd: string): number {
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  return score;
}

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const score = passwordScore(password);
  const scoreLabels = ["Très faible", "Faible", "Correct", "Bon", "Fort", "Excellent"];
  const scoreColors = ["bg-[#DC2626]", "bg-[#DC2626]", "bg-[#F59E0B]", "bg-[#F59E0B]", "bg-[#059669]", "bg-[#059669]"];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Jeton manquant : ouvrez le lien complet reçu par email.");
      return;
    }
    if (password !== confirm) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Réinitialisation impossible");
        return;
      }
      setDone(true);
      toast.success("Mot de passe mis à jour — connectez-vous !");
      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 2500);
    } catch {
      setError("Erreur réseau — vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] dark:border-[#065F46] dark:bg-[#0D1E17] p-8 text-center">
          <IconCircleCheck size={40} className="mx-auto text-[#059669]" />
          <h1 className="mt-3 text-2xl font-bold text-[#059669]">Mot de passe mis à jour</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Votre nouveau mot de passe est actif. Vous allez être redirigé vers la page de connexion…
          </p>
          <Button asChild className="mt-5 bg-[#1D4ED8] hover:bg-[#1E40AF]">
            <Link href="/login">Se connecter maintenant</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-3xl font-bold tracking-tight">Nouveau mot de passe</h1>
      <p className="mt-2 text-muted-foreground">
        Choisissez un mot de passe robuste d&apos;au moins 8 caractères. Il remplacera immédiatement
        l&apos;ancien mot de passe de votre compte.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-password">Nouveau mot de passe</Label>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Au moins 8 caractères"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11"
          />
          {password.length > 0 && (
            <div className="flex items-center gap-2 pt-1">
              <div className="flex h-1.5 flex-1 gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-full flex-1 rounded-full ${i < score ? scoreColors[score] : "bg-border"}`}
                  />
                ))}
              </div>
              <span className="w-20 text-right text-[11px] font-semibold text-muted-foreground">
                {scoreLabels[score]}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Confirmer le mot de passe</Label>
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Répétez votre mot de passe"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="h-11"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#1F1213] px-4 py-3 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        <Button
          type="submit"
          disabled={loading || !token}
          className="w-full h-11 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
        >
          {loading ? <IconLoader2 size={18} className="animate-spin" /> : <IconKey size={18} />}
          {token ? "Mettre à jour le mot de passe" : "Jeton manquant dans le lien"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline">
          <IconArrowLeft size={14} /> Retour à la connexion
        </Link>
      </p>
    </div>
  );
}
