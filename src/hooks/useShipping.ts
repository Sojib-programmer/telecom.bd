import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SHIPPING } from "@/config/site";

export type ShippingRule = { flatFeeBdt: number; freeAboveBdt: number };

/**
 * Shipping rule comes from the platform_settings table so the fee and the
 * free-shipping threshold are changed in one place (and match what the
 * checkout function charges server-side). Falls back to the config defaults.
 */
export function useShipping() {
  const [rule, setRule] = useState<ShippingRule>({
    flatFeeBdt: SHIPPING.flatFeeBdt,
    freeAboveBdt: SHIPPING.freeAboveBdt,
  });

  useEffect(() => {
    let active = true;
    supabase
      .from("platform_settings")
      .select("value")
      .eq("key", "shipping")
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data?.value) return;
        const v = data.value as { flat_fee_bdt?: number; free_above_bdt?: number };
        setRule({
          flatFeeBdt: Number(v.flat_fee_bdt ?? SHIPPING.flatFeeBdt),
          freeAboveBdt: Number(v.free_above_bdt ?? SHIPPING.freeAboveBdt),
        });
      });
    return () => {
      active = false;
    };
  }, []);

  const feeFor = (subtotal: number) => (subtotal >= rule.freeAboveBdt ? 0 : rule.flatFeeBdt);
  return { ...rule, feeFor };
}
