import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ReorderLine {
  product_id: string;
  qty: number;
  title?: string | null;
}

/** Puts the lines of a past order back into the cart, skipping anything unavailable. */
export function useReorder() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);

  const reorder = async (lines: ReorderLine[], opts?: { goToCart?: boolean }) => {
    if (lines.length === 0) return;
    setBusy(true);
    let added = 0;
    const skipped: string[] = [];
    for (const line of lines) {
      const { error } = await supabase.rpc("add_to_cart", {
        _product_id: line.product_id,
        _qty: line.qty,
      });
      if (error) skipped.push(line.title ?? "an item");
      else added += 1;
    }
    setBusy(false);
    window.dispatchEvent(new Event("tb-cart-changed"));

    if (added === 0) {
      toast.error("Nothing could be added — those items are no longer available");
      return;
    }
    if (skipped.length > 0) {
      toast.success(`${added} item(s) added. Skipped: ${skipped.join(", ")}`);
    } else {
      toast.success(`${added} item(s) added to your cart`);
    }
    if (opts?.goToCart !== false) nav("/cart");
  };

  return { reorder, busy };
}
