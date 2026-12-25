import Link from "next/link";
import type { IconType } from "react-icons";
import {
  FiBookOpen,
  FiCpu,
  FiFeather,
  FiHeart,
  FiSun,
  FiUsers,
} from "react-icons/fi";
import { CATEGORIES, type Category } from "@/constants/categories";

const details: Record<Category, { icon: IconType; text: string }> = {
  Technology: { icon: FiCpu, text: "Tools, apps and clever repairs" },
  Art: { icon: FiFeather, text: "Murals, music, film and craft" },
  Community: { icon: FiUsers, text: "Shared spaces and local events" },
  Health: { icon: FiHeart, text: "Clinics, care and wellbeing" },
  Education: { icon: FiBookOpen, text: "Classes, books and scholarships" },
  Environment: { icon: FiSun, text: "Trees, clean water and energy" },
};

export function Categories() {
  return (
    <section
      aria-labelledby="categories-title"
      className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
    >
      <h2 id="categories-title" className="text-3xl font-bold tracking-tight">
        Explore by category
      </h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((category) => {
          const { icon: Icon, text } = details[category];
          return (
            <li key={category}>
              <Link
                href={`/campaigns?category=${category}`}
                className="flex h-full items-center gap-4 rounded-xl bg-primary-light p-5 transition-colors hover:bg-teal-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon aria-hidden className="size-7 shrink-0 text-primary" />
                <span>
                  <span className="block font-semibold text-slate-900">
                    {category}
                  </span>
                  <span className="text-sm text-slate-700">{text}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
