REVOKE ALL ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) FROM anon;
REVOKE ALL ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) TO service_role;