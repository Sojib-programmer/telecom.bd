import { useId } from "react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/company";

/** Telecom.bd squircle mark: cobalt gradient tile, orange arc, white T glyph. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = "tbd" + useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} role="img" aria-label={BRAND.wordmark}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={BRAND.colors.cobaltLight} />
          <stop offset="100%" stopColor={BRAND.colors.cobalt} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M10.5 12.5a5.5 5.5 0 0 1 11 0" stroke={BRAND.colors.orange} strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M11 14.6h10v2.4h-3.8v7h-2.4v-7H11z" fill="#fff" />
    </svg>
  );
}

export function BrandLogo({ size = 32, className, sub = true }: { size?: number; className?: string; sub?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2 sm:gap-2.5", className)}>
      <BrandMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[1.05rem] font-extrabold tracking-tight text-foreground sm:text-[1.2rem]">
          telecom<span className="text-highlight">.</span>bd
        </span>
        {sub && <span className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Bangladesh</span>}
      </span>
    </span>
  );
}
