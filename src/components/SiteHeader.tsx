import Link from "next/link";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#sample-report", label: "Sample report" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/app", label: "Live tool" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-4 md:h-[72px] md:flex-row md:items-center md:justify-between md:py-0">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/app"
            className="inline-flex h-10 items-center rounded-[10px] bg-pine px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#0c3d2f] md:hidden"
          >
            Try the Live Tool
          </Link>
        </div>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-slate md:gap-8">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/app"
          className="hidden h-10 items-center rounded-[10px] bg-pine px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#0c3d2f] md:inline-flex"
        >
          Try the Live Tool
        </Link>
      </div>
    </header>
  );
}
