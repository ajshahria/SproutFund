import { Suspense } from "react";
import { Hero } from "@/components/home/Hero";
import { Testimonials } from "@/components/home/Testimonials";

export default function HomePage() {
  // Swiper reads the clock while rendering, so Next.js needs a Suspense
  // boundary around each slider.
  return (
    <>
      <Suspense fallback={<div className="h-160 bg-primary-dark" />}>
        <Hero />
      </Suspense>
      <Suspense fallback={<div className="h-120" />}>
        <Testimonials />
      </Suspense>
    </>
  );
}
