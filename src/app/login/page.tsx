import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthVisual } from "@/components/auth/auth-visual";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace Webgiverse Drop.",
};

export default function LoginPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Colonne gauche : formulaire */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <Suspense fallback={<Skeleton className="h-[520px] w-full max-w-md rounded-2xl" />}>
          <LoginForm />
        </Suspense>
      </div>

      {/* Colonne droite : preuve sociale & aperçu */}
      <AuthVisual />
    </div>
  );
}
