import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function Logo({
  href = "/",
  tone = "pine",
}: {
  href?: string;
  tone?: "pine" | "light";
}) {
  const light = tone === "light";
  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 no-underline transition-opacity duration-200 hover:opacity-80 ${
        light ? "text-white" : "text-ink"
      }`}
    >
      <BrandMark tone={tone} className="h-8 w-8 shadow-[0_1px_2px_rgba(15,23,42,0.08)]" />
      <span className="text-[17px] font-semibold tracking-[-0.03em]">DrawCatch</span>
    </Link>
  );
}
