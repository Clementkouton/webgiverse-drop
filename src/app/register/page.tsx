import type { Metadata } from "next";
import { AuthVisual } from "@/components/auth/auth-visual";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez votre compte Webgiverse Drop gratuit : extracteur vidéo + 13 outils image.",
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-background">
      {/* Colonne gauche : formulaire */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <RegisterForm />
      </div>

      {/* Colonne droite : preuve sociale & aperçu */}
      <AuthVisual />
    </div>
  );
}
