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
      <div className={cn("grid place-items-center bg-muted", className)} role="img" aria-label={alt}>
        <Package className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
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
