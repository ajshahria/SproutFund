"use client";

import { useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import type { Swiper as SwiperInstance } from "swiper";
import { A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { SliderButton } from "./SliderButton";

// Fictional people with drawn portraits.
const testimonials = [
  {
    name: "Maya Fernleaf",
    role: "Supporter",
    quote:
      "I put 30 credits into a seed library and got a packet of marigolds in the post. They are flowering on my balcony now.",
    skin: "#c68642",
    hair: "#1f2937",
    shirt: "#f59e0b",
    longHair: true,
  },
  {
    name: "Oskar Pebblebrook",
    role: "Creator",
    quote:
      "I approve contributions with my morning tea. Seeing each name come in made the repair café feel real before we had a room.",
    skin: "#f1c9a5",
    hair: "#b45309",
    shirt: "#0f766e",
    longHair: false,
  },
  {
    name: "Tariq Moonwell",
    role: "Supporter",
    quote:
      "One creator turned my contribution down because they had enough. The credits were back in my balance, so I backed a mural instead.",
    skin: "#8d5524",
    hair: "#111827",
    shirt: "#14b8a6",
    longHair: false,
  },
  {
    name: "Lina Harborlight",
    role: "Creator",
    quote:
      "Writing the story was the hard part. After that, a clear goal and a deadline did most of the persuading for me.",
    skin: "#e0ac69",
    hair: "#7c2d12",
    shirt: "#115e59",
    longHair: true,
  },
];

function Portrait({
  skin,
  hair,
  shirt,
  longHair,
}: Pick<
  (typeof testimonials)[number],
  "skin" | "hair" | "shirt" | "longHair"
>) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className="size-14 shrink-0 rounded-full bg-primary-light"
    >
      {longHair && (
        <path d="M16 28a16 16 0 0 1 32 0v22H16Z" fill={hair} />
      )}
      <path d="M10 64c0-13 9-18 22-18s22 5 22 18Z" fill={shirt} />
      <path d="M27 38h10v9a5 5 0 0 1-10 0Z" fill={skin} />
      <circle cx="32" cy="29" r="12" fill={skin} />
      <path d="M19 28c0-20 26-20 26 0-5-1-9-4-11-8-3 5-8 8-15 8Z" fill={hair} />
      <circle cx="27.5" cy="30" r="1.4" fill="#111827" />
      <circle cx="36.5" cy="30" r="1.4" fill="#111827" />
      <path
        d="M28 35c2 2 6 2 8 0"
        fill="none"
        stroke="#111827"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Testimonials() {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);

  function start(instance: SwiperInstance) {
    setSwiper(instance);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      instance.params.speed = 0;
    }
  }

  return (
    <section
      aria-labelledby="testimonials-title"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h2
            id="testimonials-title"
            className="text-3xl font-bold tracking-tight"
          >
            Stories from the garden
          </h2>
          <p className="mt-2 text-slate-600">
            Sample stories from fictional members.
          </p>
        </div>
        <div className="flex gap-2">
          <SliderButton
            label="Previous story"
            onClick={() => swiper?.slidePrev()}
          >
            <FiChevronLeft aria-hidden className="size-5" />
          </SliderButton>
          <SliderButton label="Next story" onClick={() => swiper?.slideNext()}>
            <FiChevronRight aria-hidden className="size-5" />
          </SliderButton>
        </div>
      </div>
      <Swiper
        modules={[A11y]}
        rewind
        spaceBetween={20}
        breakpoints={{ 768: { slidesPerView: 2 } }}
        onSwiper={start}
      >
        {testimonials.map(({ name, role, quote, ...look }) => (
          <SwiperSlide key={name} className="h-auto!">
            <figure className="flex h-full flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6">
              <blockquote className="text-lg leading-relaxed">
                “{quote}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <Portrait {...look} />
                <span>
                  <span className="block font-semibold">{name}</span>
                  <span className="text-sm text-slate-600">{role}</span>
                </span>
              </figcaption>
            </figure>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
