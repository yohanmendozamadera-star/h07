-- Impide también a nivel de llaves foráneas cualquier vínculo entre empresas.
alter table public.clients add constraint clients_empresa_id_id_key unique (empresa_id, id);
alter table public.profiles add constraint profiles_empresa_id_id_key unique (empresa_id, id);
alter table public.orders add constraint orders_empresa_id_id_key unique (empresa_id, id);

alter table public.vehicles drop constraint vehicles_client_id_fkey;
alter table public.vehicles add constraint vehicles_empresa_client_fkey foreign key (empresa_id, client_id) references public.clients(empresa_id, id);

alter table public.workshop_orders drop constraint workshop_orders_client_id_fkey;
alter table public.workshop_orders drop constraint workshop_orders_technician_id_fkey;
alter table public.workshop_orders drop constraint workshop_orders_sale_order_id_fkey;
alter table public.workshop_orders add constraint workshop_orders_empresa_client_fkey foreign key (empresa_id, client_id) references public.clients(empresa_id, id);
alter table public.workshop_orders add constraint workshop_orders_empresa_technician_fkey foreign key (empresa_id, technician_id) references public.profiles(empresa_id, id);
alter table public.workshop_orders add constraint workshop_orders_empresa_sale_order_fkey foreign key (empresa_id, sale_order_id) references public.orders(empresa_id, id);
