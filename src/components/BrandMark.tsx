export function BrandMark({
  tone = "pine",
  className = "h-8 w-8",
}: {
  tone?: "pine" | "light";
  className?: string;
}) {
  const tile = tone === "light" ? "#F4F7F4" : "#0F4C3A";
  const ink = tone === "light" ? "#0F4C3A" : "#FFFFFF";
  const accent = "#34D399";

  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="8.5" fill={tile} />
      <path
        fill={ink}
        fillRule="evenodd"
        d="M7.6 7.1h8.05c5.35 0 8.85 3.35 8.85 8.9 0 5.55-3.5 8.9-8.85 8.9H7.6V7.1Zm3.35 3.15v11.5h4.35c3.35 0 5.35-2.05 5.35-5.75s-2-5.75-5.35-5.75h-4.35Z"
      />
      <path
        d="M13.55 16.15 16.05 18.7 21.7 12.55"
        stroke={accent}
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
