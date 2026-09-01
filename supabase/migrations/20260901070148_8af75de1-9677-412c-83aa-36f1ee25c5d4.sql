drop policy "Compatibility readable for visible products" on public.product_compatibility;

create policy "Compatibility readable for active products"
on public.product_compatibility
for select
to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_compatibility.product_id
      and p.status = 'active'
  )
);