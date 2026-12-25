import { Suspense } from "react";
import { Categories } from "@/components/home/Categories";
import { Hero, HeroFallback } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PlatformImpact } from "@/components/home/PlatformImpact";
import { Reveal } from "@/components/home/Reveal";
import { sampleCampaigns, sampleStats } from "@/components/home/sample/data";
import { Testimonials } from "@/components/home/Testimonials";
import { TopFunded } from "@/components/home/TopFunded";

export default function HomePage() {
  // Swiper reads the clock while rendering, so Next.js needs a Suspense
  // boundary around each slider.
  return (
    <>
      <Suspense fallback={<HeroFallback />}>
        <Hero />
      </Suspense>
      <Reveal>
        <TopFunded campaigns={sampleCampaigns} />
      </Reveal>
      <Reveal>
        <HowItWorks />
      </Reveal>
      <Reveal>
        <Categories />
      </Reveal>
      <Reveal>
        <PlatformImpact stats={sampleStats} />
      </Reveal>
      <Reveal>
        <Suspense fallback={<div className="h-120" />}>
          <Testimonials />
        </Suspense>
      </Reveal>
    </>
  );
}
