import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-ink no-underline">
      <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-pine text-[15px] font-semibold tracking-tight text-white">
        D
      </span>
      <span className="text-[17px] font-semibold tracking-[-0.03em]">DrawCatch</span>
    </Link>
  );
}
