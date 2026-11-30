"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { IconLoader2 } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialAuthButtons } from "@/components/auth/social-buttons";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") ?? "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Erreurs renvoyées par les callbacks OAuth (?oauth_error=…)
  const oauthErrorParam = searchParams.get("oauth_error");
  const oauthError = oauthErrorParam
    ? oauthErrorParam === "google_not_configured" || oauthErrorParam === "github_not_configured"
      ? `Connexion ${oauthErrorParam.includes("google") ? "Google" : "GitHub"} non configurée : ajoutez les clés OAuth du fournisseur dans le .env.`
      : oauthErrorParam === "invalid_state"
        ? "Session de connexion expirée — réessayez."
        : oauthErrorParam === "email_unverified" || oauthErrorParam === "email_unavailable"
          ? "L'email de ce compte réseau social est introuvable ou non vérifié."
          : "Connexion sociale impossible pour le moment — réessayez."
    : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Connexion impossible");
        return;
      }
      toast.success(`Bienvenue ${data.user.name} !`);
      const pendingUrl = sessionStorage.getItem("wd_pending_url");
      if (pendingUrl && nextUrl === "/dashboard/video") {
        router.push("/dashboard/video");
      } else {
        router.push(nextUrl);
      }
      router.refresh();
    } catch {
      setError("Erreur réseau — vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      {/* Logo */}
      <Link href="/" className="inline-block" aria-label="Webgiverse Drop — Accueil">
        <Image src="/logo.png" alt="Webgiverse Drop" width={180} height={50} priority style={{ width: 180, height: 50 }} />
      </Link>

      <h1 className="mt-10 text-3xl font-bold tracking-tight">Content de vous revoir</h1>
      <p className="mt-2 text-muted-foreground">
        Connectez-vous pour retrouver vos vidéos, vos lots d&apos;images et votre historique.
      </p>

      {oauthError && (
        <div className="mt-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] dark:border-[#7F1D1D] dark:bg-[#1F1213] px-4 py-3 text-sm text-[#DC2626]">
          {oauthError}
        </div>
      )}

      <div className="mt-8">
        <SocialAuthButtons />
      </div>

      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs uppercase tracking-wider text-muted-foreground">ou continuer avec votre email</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Adresse email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="vous@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Mot de passe</Label>
            <Link href="/forgot-password" className="text-xs font-medium text-[#1D4ED8] hover:underline">
              Mot de passe oublié ?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            placeholder="Votre mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          disabled={loading}
          className="w-full h-11 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
        >
          {loading && <IconLoader2 size={18} className="animate-spin" />}
          Se connecter
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-semibold text-[#1D4ED8] hover:underline">
          Créer un compte gratuit
        </Link>
      </p>

      {process.env.NEXT_PUBLIC_SHOW_DEMO === "1" && (
        <div className="mt-6 rounded-xl border border-dashed border-border bg-secondary/60 p-4 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Compte de démonstration :</span> demo@webgiverse.com ·
          mot de passe <span className="font-mono font-semibold">demo1234</span>
        </div>
      )}
    </div>
  );
}
