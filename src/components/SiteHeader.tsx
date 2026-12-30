import Link from "next/link";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#sample-report", label: "Sample report" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
  { href: "/app", label: "Live tool" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(15,23,42,0.08)] bg-[#f6f5f1]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-3 px-6 py-4 md:h-[72px] md:flex-row md:items-center md:justify-between md:py-0">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/app"
            className="btn obsidian inline-flex h-10 items-center rounded-[10px] px-4 text-[14px] font-medium md:hidden"
          >
            Try the Live Tool
          </Link>
        </div>
        <nav className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-slate md:gap-6 md:text-[14px]">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors duration-200 hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/app"
          className="btn obsidian hidden h-10 items-center rounded-[10px] px-4 text-[14px] font-medium md:inline-flex"
        >
          Try the Live Tool
        </Link>
      </div>
    </header>
  );
}
