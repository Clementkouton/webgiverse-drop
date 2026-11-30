import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthVisual } from "@/components/auth/auth-visual";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  description: "Choisissez un nouveau mot de passe pour votre compte Webgiverse Drop.",
};

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Colonne gauche : formulaire */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <Suspense fallback={<Skeleton className="h-[460px] w-full max-w-md rounded-2xl" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>

      {/* Colonne droite : preuve sociale & aperçu (même design que /login) */}
      <AuthVisual />
    </div>
  );
}
