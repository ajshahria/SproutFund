import Link from "next/link";
import { FaFacebookF, FaGithub, FaLinkedinIn } from "react-icons/fa6";

export const REPO_URL = "https://github.com/ajshahria/SproutFund";

const socialLinks = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/abdul-julil-shahria/", icon: FaLinkedinIn },
  { label: "Facebook", href: "https://www.facebook.com/mdshahria70", icon: FaFacebookF },
  { label: "GitHub", href: REPO_URL, icon: FaGithub },
];

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 rounded-lg text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <svg viewBox="0 0 32 32" aria-hidden className="size-8">
        <rect width="32" height="32" rx="9" fill="#0f766e" />
        <path
          d="M16 25V14"
          stroke="#fff"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path d="M16 17c0-5-3-8-9-8 0 5 3 8 9 8Z" fill="#fff" />
        <path d="M16 14c0-4 3-7 9-7 0 5-3 7-9 7Z" fill="#f59e0b" />
      </svg>
      SproutFund
    </Link>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-slate-600">
            Fund campaigns you believe in with credits, or raise support for
            your own.
          </p>
        </div>
        <ul className="flex gap-3">
          {socialLinks.map(({ label, href, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex size-11 items-center justify-center rounded-lg border border-slate-300 text-slate-700 transition-colors hover:border-primary hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icon aria-hidden className="size-5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
