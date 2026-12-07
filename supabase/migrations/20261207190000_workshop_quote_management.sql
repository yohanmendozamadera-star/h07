alter table public.clients add column if not exists email text;

alter table public.workshop_quotes
  add column if not exists sent_via text check (sent_via is null or sent_via in ('email','whatsapp')),
  add column if not exists sent_to text;

grant delete on public.workshop_quote_items to authenticated;
create policy workshop_quote_items_delete on public.workshop_quote_items
  for delete to authenticated
  using (
    empresa_id = (select public.current_empresa_id())
    and public.has_permission('pedidos.edit')
    and exists (
      select 1 from public.workshop_quotes q
      where q.id = quote_id and q.empresa_id = workshop_quote_items.empresa_id and q.status = 'draft'
    )
  );
