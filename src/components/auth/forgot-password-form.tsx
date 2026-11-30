"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { IconLoader2, IconMail, IconCircleCheck, IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Envoi impossible");
        return;
      }
      setSent(true);
      if (data.devLink) {
        // Mode développement sans Resend : le lien est journalisé côté serveur
        toast.info("Mode développement : le lien de réinitialisation est affiché dans la console du serveur.", {
          duration: 10000,
        });
      }
    } catch {
      toast.error("Erreur réseau — vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-3xl font-bold tracking-tight">Mot de passe oublié ?</h1>
      <p className="mt-2 text-muted-foreground">
        Saisissez l&apos;adresse email associée à votre compte : vous recevrez un lien sécurisé pour choisir un
        nouveau mot de passe. Le lien expire au bout d&apos;une heure.
      </p>

      {sent ? (
        <div className="mt-8 rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] dark:border-[#065F46] dark:bg-[#0D1E17] p-6 text-center">
          <IconCircleCheck size={36} className="mx-auto text-[#059669]" />
          <h2 className="mt-3 text-lg font-bold text-[#059669]">Email envoyé</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Si un compte existe avec l&apos;adresse <span className="font-semibold">{email}</span>, vous recevrez
            dans quelques instants un email contenant le lien de réinitialisation. Pensez à vérifier vos spams.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link href="/login">
              <IconArrowLeft size={15} /> Retour à la connexion
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="forgot-email">Adresse email</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                placeholder="vous@exemple.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold"
            >
              {loading ? <IconLoader2 size={18} className="animate-spin" /> : <IconMail size={18} />}
              Envoyer le lien de réinitialisation
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            <Link href="/login" className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline">
              <IconArrowLeft size={14} /> Retour à la connexion
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
