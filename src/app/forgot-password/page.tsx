import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthVisual } from "@/components/auth/auth-visual";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description: "Récupérez l'accès à votre compte Webgiverse Drop par email.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Colonne gauche : formulaire */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <Suspense fallback={<Skeleton className="h-[420px] w-full max-w-md rounded-2xl" />}>
          <ForgotPasswordForm />
        </Suspense>
      </div>

      {/* Colonne droite : preuve sociale & aperçu (même design que /login) */}
      <AuthVisual />
    </div>
  );
}
