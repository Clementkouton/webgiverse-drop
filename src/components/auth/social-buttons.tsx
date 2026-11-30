"use client";

import { IconBrandGoogle, IconBrandGithub } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";

/**
 * Boutons de connexion sociale — flux OAuth complets côté serveur.
 * Google : /api/auth/google → consentement Google → callback → session JWT.
 * GitHub : /api/auth/github → consentement GitHub → callback → session JWT.
 * Les clés se configurent dans le .env (GOOGLE_CLIENT_ID / GITHUB_CLIENT_ID…).
 */
export function SocialAuthButtons() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        type="button"
        variant="outline"
        asChild
        className="h-11 border-border bg-card hover:bg-secondary"
      >
        <a href="/api/auth/google">
          <IconBrandGoogle size={18} className="text-[#DC2626]" />
          Google
        </a>
      </Button>
      <Button
        type="button"
        variant="outline"
        asChild
        className="h-11 border-border bg-card hover:bg-secondary"
      >
        <a href="/api/auth/github">
          <IconBrandGithub size={18} />
          GitHub
        </a>
      </Button>
    </div>
  );
}
