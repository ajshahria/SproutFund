"use client";

import Link from "next/link";
import { useState } from "react";
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from "react-icons/fi";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y, Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { buttonStyles } from "@/components/ui/Button";
import { JarArt, StreetArt, WateringArt } from "./HeroArt";
import { SliderButton } from "./SliderButton";

const slides = [
  {
    heading: "For supporters",
    title: "Back the projects your neighbourhood needs",
    text: "Start with 50 free credits and put them behind a campaign you want to see happen.",
    cta: { label: "Explore Campaigns", href: "/campaigns" },
    art: StreetArt,
    background: "bg-primary-dark text-white",
    headingColour: "text-amber-300",
    button: "secondary",
  },
  {
    heading: "For creators",
    title: "Plant an idea and let people help it grow",
    text: "Tell your story, set a goal and a deadline, and offer a reward to everyone who chips in.",
    cta: { label: "Start a campaign", href: "/register" },
    art: WateringArt,
    background: "bg-accent-light text-slate-900",
    headingColour: "text-amber-900",
    button: "primary",
  },
  {
    heading: "For everyone",
    title: "If a creator says no, your credits come back",
    text: "Each contribution is held until the creator reviews it. A rejected one is refunded in full.",
    cta: { label: "See how it works", href: "#how-it-works" },
    art: JarArt,
    background: "bg-primary-light text-slate-900",
    headingColour: "text-primary-dark",
    button: "primary",
  },
] as const;

function Banner({ index }: { index: number }) {
  const slide = slides[index];
  const Title = index === 0 ? "h1" : "h2";
  return (
    <div className={`h-full ${slide.background}`}>
      <div className="mx-auto grid h-full max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:py-20">
        <div>
          <p className={`font-semibold ${slide.headingColour}`}>
            {slide.heading}
          </p>
          <Title className="mt-3 text-4xl leading-tight font-bold tracking-tight text-balance lg:text-5xl">
            {slide.title}
          </Title>
          <p className="mt-4 max-w-md text-lg">{slide.text}</p>
          <Link
            href={slide.cta.href}
            className={`mt-7 ${buttonStyles({ variant: slide.button })}`}
          >
            {slide.cta.label}
          </Link>
        </div>
        <slide.art />
      </div>
    </div>
  );
}

/** The first banner, shown until the slider is ready. */
export function HeroFallback() {
  return (
    <div className="pb-15">
      <Banner index={0} />
    </div>
  );
}

export function Hero() {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);

  function start(instance: SwiperInstance) {
    setSwiper(instance);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      instance.params.speed = 0;
    } else {
      instance.autoplay.start();
    }
  }

  return (
    <section aria-label="Introduction">
      <Swiper
        modules={[A11y, Autoplay]}
        autoplay={{ enabled: false, delay: 6000, pauseOnMouseEnter: true }}
        rewind
        speed={500}
        onSwiper={start}
        onSlideChange={({ activeIndex }) => setActive(activeIndex)}
        onAutoplayStart={() => setPlaying(true)}
        onAutoplayStop={() => setPlaying(false)}
      >
        {slides.map((slide, i) => (
          <SwiperSlide key={slide.heading} className="h-auto!">
            <Banner index={i} />
          </SwiperSlide>
        ))}
      </Swiper>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pt-4 sm:px-6">
        <SliderButton
          label="Previous banner"
          onClick={() => swiper?.slidePrev()}
        >
          <FiChevronLeft aria-hidden className="size-5" />
        </SliderButton>
        <SliderButton label="Next banner" onClick={() => swiper?.slideNext()}>
          <FiChevronRight aria-hidden className="size-5" />
        </SliderButton>
        <SliderButton
          label={playing ? "Pause banners" : "Play banners"}
          onClick={() =>
            playing ? swiper?.autoplay.stop() : swiper?.autoplay.start()
          }
        >
          {playing ? (
            <FiPause aria-hidden className="size-5" />
          ) : (
            <FiPlay aria-hidden className="size-5" />
          )}
        </SliderButton>
        <p className="ml-2 text-sm text-slate-600">
          {active + 1} of {slides.length}
        </p>
      </div>
    </section>
  );
}
