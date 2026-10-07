import { useId } from "react";
import { cn } from "@/lib/utils";

/** Marketsync-family squircle mark (same spec as 1shop.bd / 1pay.bd). Brand colours are intentional fixed values. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} role="img" aria-label="Telecom.bd">
      <defs>
        <linearGradient id={`t${id}`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1A4EB0" />
          <stop offset="100%" stopColor="#123C8C" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="9" fill={`url(#t${id})`} stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
      {/* T glyph */}
      <path d="M9.5 10.5h13M16 10.5v12" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* signal accent */}
      <path d="M21.6 18.4a4 4 0 0 1 0 5.2" stroke="#5EE6C8" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <circle cx="24.6" cy="8" r="1.6" fill="#5EE6C8" />
    </svg>
  );
}

export function BrandLogo({ size = 32, className, sub = true }: { size?: number; className?: string; sub?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <BrandMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-tight">
          telecom<span className="text-primary">.bd</span>
        </span>
        {sub && <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Bangladesh</span>}
      </span>
    </span>
  );
}
