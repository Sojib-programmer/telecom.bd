import { useId } from "react";
import { cn } from "@/lib/utils";

/** Marketsync-family squircle mark (same spec as 1shop.bd / 1pay.bd). Brand colours are intentional fixed values. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} role="img" aria-label="Telecom.bd">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0A0A0C" stroke="#3A3A3E" strokeWidth="1.5" />
      {/* signal arc */}
      <path d="M12 11.5a4 4 0 0 1 8 0" stroke="#C2410C" strokeWidth="2.2" strokeLinecap="round" fill="none" data-id={id} />
      {/* T glyph */}
      <path d="M11 15.5h10M16 15.5v8" stroke="#fff" strokeWidth="3" strokeLinecap="butt" fill="none" />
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
