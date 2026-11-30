import { LandingNavbar } from "@/components/landing/navbar";
import { LandingHero } from "@/components/landing/hero";
import { LandingBento } from "@/components/landing/bento";
import { LandingPricing } from "@/components/landing/pricing";
import { LandingFaq } from "@/components/landing/faq";
import { LandingFooter } from "@/components/landing/footer";
import { LandingCta } from "@/components/landing/cta";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <LandingNavbar />
      <main className="flex-1">
        <LandingHero />
        <LandingBento />
        <LandingPricing />
        <LandingCta />
        <LandingFaq />
      </main>
      <LandingFooter />
    </div>
  );
}
