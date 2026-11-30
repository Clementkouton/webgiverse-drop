"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ_ITEMS = [
  {
    question: "Quelles plateformes vidéo sont supportées ?",
    answer:
      "Webgiverse Drop détecte automatiquement YouTube, TikTok, Instagram, Facebook, X/Twitter, Pinterest et Reddit. Il suffit de coller le lien dans la barre de recherche : la plateforme est identifiée instantanément et les formats disponibles s'affichent avec leurs tailles estimées.",
  },
  {
    question: "Le téléchargement TikTok et Instagram est-il vraiment sans filigrane ?",
    answer:
      "Oui. Pour TikTok et les Reels Instagram, Webgiverse Drop sélectionne en priorité les flux sources sans logo (l'extracteur yt-dlp expose un flux « play_addr » propre distinct du flux filigrané). Si un flux sans filigrane n'existe pas pour un contenu, la qualité maximale disponible est utilisée et cela est indiqué sur la carte du format.",
  },
  {
    question: "Quels formats et résolutions sont disponibles ?",
    answer:
      "Vidéo : MP4 en 4K Ultra HD (2160p), 1080p Full HD, 720p HD et 480p, avec fusion automatique des flux vidéo et audio via ffmpeg. Audio : MP3 en 128 ou 320 kbps et M4A qualité native. Image : miniature de couverture téléchargeable en JPG haute résolution. Les 13 outils image acceptent JPG, PNG, SVG, GIF, WEBP, AVIF et TIFF.",
  },
  {
    question: "Comment fonctionne la licence Chariow ?",
    answer:
      "Après votre achat sur la boutique Chariow de Webgiverse, vous recevez une clé au format WD-PRO-XXXX-XXXX ou WD-AGENCY-XXXX-XXXX. Collez-la dans Paramètres > Clé de licence : votre compte bascule instantanément sur le plan correspondant. Les webhooks de paiement peuvent aussi activer votre plan automatiquement via /api/webhooks/chariow.",
  },
  {
    question: "Mes fichiers sont-ils stockés sur vos serveurs ?",
    answer:
      "Les traitements d'images s'exécutent entièrement dans votre navigateur : vos fichiers ne quittent jamais votre appareil, sans limite de poids ni erreur 413. Seules les métadonnées (titre, format, taille, espace économisé) sont enregistrées dans votre historique PostgreSQL hébergé sur Neon — jamais vos fichiers.",
  },
  {
    question: "L'outil « HTML en IMAGE » capture-t-il les pages publiques ?",
    answer:
      "Le mode « Code HTML » fonctionne toujours : collez votre HTML et exportez le rendu en JPG, PNG ou SVG directement depuis votre navigateur. Le mode URL nécessite un moteur de rendu headless (puppeteer) sur le serveur de production : consultez le README pour l'activer sur Render, Railway ou un VPS.",
  },
  {
    question: "Puis-je traiter plusieurs images à la fois ?",
    answer:
      "Oui — c'est le cœur de la plateforme. Tous les outils marqués « BATCH » acceptent plusieurs fichiers (jusqu'à 200 selon le plan) : compression, redimensionnement, recadrage, rotations, conversions, filigrane, détourage et floutage. Les résultats de lot sont regroupés dans un ZIP et suivis dans le tableau Kanban du dashboard.",
  },
];

export function LandingFaq() {
  return (
    <section id="faq" className="py-24 border-t border-border bg-white dark:bg-[#0C1220] scroll-mt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
          <div>
            <span className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">FAQ</span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Questions fréquentes
            </h2>
            <p className="mt-4 text-muted-foreground">
              Tout ce qu&apos;il faut savoir sur Webgiverse Drop avant de commencer. Une autre question ?{" "}
              <a href="mailto:contact@webgiverse.com" className="font-semibold text-[#1D4ED8] underline underline-offset-4">
                contact@webgiverse.com
              </a>
            </p>
          </div>

          <div className="lg:col-span-2">
            <Accordion type="single" collapsible className="w-full">
              {FAQ_ITEMS.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}
