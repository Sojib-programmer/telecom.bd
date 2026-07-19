import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface CartLine {
  id: string;
  product_id: string;
  qty: number;
  unit_price_snapshot: number;
  product: {
    id: string;
    title: string;
    slug: string | null;
    images: string[];
    stock_qty: number;
    seller_id: string;
    price_bdt: number;
  } | null;
}

export function useCart() {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setLines([]);
      return;
    }
    setLoading(true);
    const { data: cart } = await supabase
      .from("carts")
      .select("id")
      .eq("buyer_id", user.id)
      .maybeSingle();
    if (!cart) {
      setLines([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("cart_items")
      .select("id,product_id,qty,unit_price_snapshot,product:products(id,title,slug,images,stock_qty,seller_id,price_bdt)")
      .eq("cart_id", cart.id);
    setLines((data as any) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addToCart = useCallback(
    async (productId: string, qty = 1) => {
      if (!user) {
        toast.error("Sign in to add to cart");
        return false;
      }
      const { error } = await supabase.rpc("add_to_cart", {
        _product_id: productId,
        _qty: qty,
      });
      if (error) {
        toast.error(error.message);
        return false;
      }
      await refresh();
      toast.success("Added to cart");
      return true;
    },
    [user, refresh]
  );

  const updateQty = useCallback(
    async (lineId: string, qty: number) => {
      if (qty < 1) return removeLine(lineId);
      const { error } = await supabase.from("cart_items").update({ qty }).eq("id", lineId);
      if (error) toast.error(error.message);
      await refresh();
    },
    [refresh]
  );

  const removeLine = useCallback(
    async (lineId: string) => {
      await supabase.from("cart_items").delete().eq("id", lineId);
      await refresh();
    },
    [refresh]
  );

  const subtotal = lines.reduce((s, l) => s + Number(l.unit_price_snapshot) * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);

  return { lines, loading, refresh, addToCart, updateQty, removeLine, subtotal, count };
}
