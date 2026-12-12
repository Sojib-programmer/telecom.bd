import { useState } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  src?: string | null;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

/** Product photo with a graceful fallback when the image is missing or fails to load. */
export function ProductImage({ src, alt, className, loading = "lazy" }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className={cn("flex flex-col items-center justify-center gap-1 bg-muted p-2 text-center", className)} role="img" aria-label={alt}>
        <Package className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        <span className="text-[10px] leading-tight text-muted-foreground">Photo coming from seller</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
