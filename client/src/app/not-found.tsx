import Link from "next/link";
import { buttonStyles } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-600">
        This page may have been moved, or the campaign was removed.
      </p>
      <Link href="/" className={`mt-6 ${buttonStyles()}`}>
        Back to home
      </Link>
    </main>
  );
}
