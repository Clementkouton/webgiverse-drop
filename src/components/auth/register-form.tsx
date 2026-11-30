"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IconLoader2, IconCheck } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { PasswordInput } from "@/components/auth/password-input";
import { SocialAuthButtons } from "@/components/auth/social-buttons";

export function RegisterForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptNewsletter, setAcceptNewsletter] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!acceptTerms) {
      setError("Vous devez accepter les conditions d'utilisation pour continuer.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, acceptTerms: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Inscription impossible");
        return;
      }
      toast.success("Compte créé avec succès — bienvenue chez Webgiverse Drop !");
      router.push("/dashboard");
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

      <h1 className="mt-10 text-3xl font-bold tracking-tight">Créez votre espace Webgiverse</h1>
      <p className="mt-2 text-muted-foreground">
        5 vidéos par jour, 13 outils image et votre historique — gratuitement, sans carte bancaire.
      </p>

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
          <Label htmlFor="name">Nom complet</Label>
          <Input
            id="name"
            autoComplete="name"
            required
            minLength={2}
            placeholder="Ex. Clément Kouton"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11"
          />
        </div>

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
          <Label htmlFor="password">Mot de passe</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="8 caractères minimum"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11"
          />
          <p className="text-xs text-muted-foreground">8 caractères minimum. Mélangez lettres, chiffres et symboles.</p>
        </div>

        <div className="space-y-3 pt-1">
          <label className="flex items-start gap-3 text-sm text-muted-foreground cursor-pointer">
            <Checkbox
              checked={acceptTerms}
              onCheckedChange={(v) => setAcceptTerms(v === true)}
              className="mt-0.5"
            />
            <span>
              J&apos;accepte les{" "}
              <span className="font-medium text-foreground underline underline-offset-2">conditions d&apos;utilisation</span>{" "}
              et la{" "}
              <span className="font-medium text-foreground underline underline-offset-2">politique de confidentialité</span>{" "}
              de Webgiverse Drop.
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm text-muted-foreground cursor-pointer">
            <Checkbox
              checked={acceptNewsletter}
              onCheckedChange={(v) => setAcceptNewsletter(v === true)}
              className="mt-0.5"
            />
            <span>Recevoir les nouveautés et astuces de Webgiverse (optionnel, désinscription en un clic).</span>
          </label>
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
          Créer mon compte gratuitement
        </Button>
      </form>

      <ul className="mt-6 space-y-2">
        {["Aucune carte bancaire requise", "Vos fichiers ne sont jamais stockés", "Résiliable à tout moment"].map(
          (item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
              <IconCheck size={15} className="text-[#059669]" /> {item}
            </li>
          )
        )}
      </ul>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Déjà inscrit ?{" "}
        <Link href="/login" className="font-semibold text-[#1D4ED8] hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  );
}
