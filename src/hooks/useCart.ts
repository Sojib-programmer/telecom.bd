import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError } from "@/lib/i18n";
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

const GUEST_KEY = "tb_guest_cart";
const PRODUCT_COLS = "id,title,slug,images,stock_qty,seller_id,price_bdt,min_order_qty,status";

type GuestEntry = { product_id: string; qty: number };

function readGuestCart(): GuestEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((e) => e && typeof e.product_id === "string" && Number(e.qty) > 0)
      : [];
  } catch {
    return [];
  }
}

function writeGuestCart(entries: GuestEntry[]) {
  localStorage.setItem(GUEST_KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event("tb-cart-changed"));
}

/** Merge the local guest cart into the server cart. Runs at most once per session. */
let mergePromise: Promise<void> | null = null;
async function mergeGuestCart(lang: import("@/lib/i18n").Lang) {
  const entries = readGuestCart();
  if (entries.length === 0) return;
  for (const e of entries) {
    await supabase.rpc("add_to_cart", { _product_id: e.product_id, _qty: e.qty });
  }
  localStorage.removeItem(GUEST_KEY);
  toast.success(buyerLabel("Your cart was saved to your account", lang));
}

/** Clear the local guest cart (used after a guest order is placed). */
export function clearGuestCart() {
  try {
    localStorage.removeItem(GUEST_KEY);
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event("tb-cart-changed"));
}

export function useCart() {
  const { t, num, lang } = useTranslation();
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadGuest = useCallback(async () => {
    const entries = readGuestCart();
    if (entries.length === 0) {
      setLines([]);
      return;
    }
    const { data, error: err } = await supabase
      .from("products")
      .select(PRODUCT_COLS)
      .in("id", entries.map((e) => e.product_id))
      .eq("status", "active");
    if (err) {
      setError(err.message);
      return;
    }
    const byId = new Map((data ?? []).map((p: any) => [p.id, p]));
    const next = entries
      .filter((e) => byId.has(e.product_id))
      .map((e) => {
        const p: any = byId.get(e.product_id);
        return {
          id: e.product_id,
          product_id: e.product_id,
          qty: e.qty,
          unit_price_snapshot: Number(p.price_bdt),
          product: p,
        } as CartLine;
      });
    // drop entries whose product vanished
    if (next.length !== entries.length) {
      writeGuestCart(next.map((l) => ({ product_id: l.product_id, qty: l.qty })));
    }
    setLines(next);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    if (!user) {
      await loadGuest();
      setLoading(false);
      return;
    }
    if (!mergePromise) mergePromise = mergeGuestCart(lang).catch(() => undefined);
    await mergePromise;

    const { data: cart, error: cartErr } = await supabase
      .from("carts")
      .select("id")
      .eq("buyer_id", user.id)
      .maybeSingle();
    if (cartErr) {
      setError(cartErr.message);
      setLoading(false);
      return;
    }
    if (!cart) {
      setLines([]);
      setLoading(false);
      return;
    }
    const { data, error: itemErr } = await supabase
      .from("cart_items")
      .select(`id,product_id,qty,unit_price_snapshot,product:products(${PRODUCT_COLS})`)
      .eq("cart_id", cart.id);
    if (itemErr) setError(itemErr.message);
    setLines((data as any) ?? []);
    setLoading(false);
  }, [user, loadGuest, lang]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handler = () => refresh();
    window.addEventListener("tb-cart-changed", handler);
    return () => window.removeEventListener("tb-cart-changed", handler);
  }, [refresh]);

  const addToCart = useCallback(
    async (productId: string, qty = 1) => {
      if (!user) {
        const { data: p, error: err } = await supabase
          .from("products")
          .select(PRODUCT_COLS)
          .eq("id", productId)
          .eq("status", "active")
          .maybeSingle();
        if (err || !p) {
          toast.error(err ? buyerError(err.message, lang) : t("buyer.Product unavailable"));
          return false;
        }
        const entries = readGuestCart();
        const existing = entries.find((e) => e.product_id === productId);
        const nextQty = (existing?.qty ?? 0) + qty;
        if (nextQty < (p.min_order_qty ?? 1)) {
          toast.error(t("buyer.Minimum order quantity is {count}", {count: num(p.min_order_qty ?? 1)}));
          return false;
        }
        if (nextQty > p.stock_qty) {
          toast.error(t("buyer.Not enough stock (available: {count})", {count: num(p.stock_qty)}));
          return false;
        }
        if (existing) existing.qty = nextQty;
        else entries.push({ product_id: productId, qty });
        writeGuestCart(entries);
        await loadGuest();
        toast.success(t("buyer.Added to cart"));
        return true;
      }
      const { error: rpcErr } = await supabase.rpc("add_to_cart", {
        _product_id: productId,
        _qty: qty,
      });
      if (rpcErr) {
        toast.error(buyerError(rpcErr.message, lang));
        return false;
      }
      await refresh();
      toast.success(t("buyer.Added to cart"));
      return true;
    },
    [user, refresh, loadGuest, t, num, lang]
  );

  const removeLine = useCallback(
    async (lineId: string) => {
      if (!user) {
        writeGuestCart(readGuestCart().filter((e) => e.product_id !== lineId));
        await loadGuest();
        return;
      }
      await supabase.from("cart_items").delete().eq("id", lineId);
      await refresh();
    },
    [user, refresh, loadGuest, t, num, lang]
  );

  const updateQty = useCallback(
    async (lineId: string, qty: number) => {
      if (qty < 1) return removeLine(lineId);
      if (!user) {
        const entries = readGuestCart().map((e) =>
          e.product_id === lineId ? { ...e, qty } : e
        );
        writeGuestCart(entries);
        await loadGuest();
        return;
      }
      const { error: err } = await supabase.from("cart_items").update({ qty }).eq("id", lineId);
      if (err) toast.error(buyerError(err.message, lang));
      await refresh();
    },
    [user, refresh, removeLine, loadGuest, lang]
  );

  const subtotal = lines.reduce((s, l) => s + Number(l.unit_price_snapshot) * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);

  return { lines, loading, error, refresh, addToCart, updateQty, removeLine, subtotal, count };
}
