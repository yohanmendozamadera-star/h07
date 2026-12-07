-- Taller real multiempresa: vehículos, órdenes, trazabilidad y cotizaciones.

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  client_id uuid references public.clients(id),
  plate text not null,
  make text not null,
  model text not null,
  model_year integer check (model_year is null or model_year between 1900 and 2200),
  vin text,
  current_mileage integer not null default 0 check (current_mileage >= 0),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  unique (empresa_id, id)
);

create unique index vehicles_empresa_plate_uidx on public.vehicles (empresa_id, upper(plate));
create index vehicles_empresa_client_idx on public.vehicles (empresa_id, client_id);

create table public.workshop_orders (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  code text not null,
  vehicle_id uuid not null,
  client_id uuid references public.clients(id),
  technician_id uuid references public.profiles(id),
  sale_order_id uuid references public.orders(id),
  status text not null default 'received' check (status in ('received','diagnosing','awaiting_approval','approved','in_progress','waiting_parts','quality_check','ready','delivered','cancelled')),
  customer_concern text not null,
  diagnosis text,
  work_notes text,
  mileage integer not null default 0 check (mileage >= 0),
  fuel_level text check (fuel_level is null or fuel_level in ('reserve','quarter','half','three_quarters','full')),
  visual_condition text,
  promised_at timestamptz,
  received_at timestamptz not null default now(),
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  unique (empresa_id, id),
  unique (empresa_id, code),
  foreign key (empresa_id, vehicle_id) references public.vehicles(empresa_id, id)
);

create index workshop_orders_empresa_status_idx on public.workshop_orders (empresa_id, status, updated_at desc);
create index workshop_orders_empresa_vehicle_idx on public.workshop_orders (empresa_id, vehicle_id, created_at desc);
create index workshop_orders_empresa_client_idx on public.workshop_orders (empresa_id, client_id);

create table public.workshop_status_history (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  workshop_order_id uuid not null,
  from_status text,
  to_status text not null,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  foreign key (empresa_id, workshop_order_id) references public.workshop_orders(empresa_id, id)
);

create index workshop_status_history_order_idx on public.workshop_status_history (empresa_id, workshop_order_id, created_at desc);

create table public.workshop_quotes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  workshop_order_id uuid not null,
  code text not null,
  status text not null default 'draft' check (status in ('draft','sent','partially_approved','approved','rejected','expired','superseded')),
  notes text,
  valid_until date,
  sent_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  unique (empresa_id, id),
  unique (empresa_id, code),
  foreign key (empresa_id, workshop_order_id) references public.workshop_orders(empresa_id, id)
);

create index workshop_quotes_empresa_status_idx on public.workshop_quotes (empresa_id, status, updated_at desc);
create index workshop_quotes_order_idx on public.workshop_quotes (empresa_id, workshop_order_id, created_at desc);

create table public.workshop_quote_items (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  quote_id uuid not null,
  item_type text not null check (item_type in ('labor','part','supply','external','optional')),
  description text not null,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  decision text not null default 'pending' check (decision in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  unique (empresa_id, id),
  foreign key (empresa_id, quote_id) references public.workshop_quotes(empresa_id, id)
);

create index workshop_quote_items_quote_idx on public.workshop_quote_items (empresa_id, quote_id);

alter table public.vehicles enable row level security;
alter table public.workshop_orders enable row level security;
alter table public.workshop_status_history enable row level security;
alter table public.workshop_quotes enable row level security;
alter table public.workshop_quote_items enable row level security;

grant select, insert, update on public.vehicles, public.workshop_orders, public.workshop_quotes, public.workshop_quote_items to authenticated;
grant select, insert on public.workshop_status_history to authenticated;
revoke all on public.vehicles, public.workshop_orders, public.workshop_status_history, public.workshop_quotes, public.workshop_quote_items from anon;

create policy vehicles_select on public.vehicles for select to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy vehicles_insert on public.vehicles for insert to authenticated with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.create'));
create policy vehicles_update on public.vehicles for update to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit')) with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit'));

create policy workshop_orders_select on public.workshop_orders for select to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy workshop_orders_insert on public.workshop_orders for insert to authenticated with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.create'));
create policy workshop_orders_update on public.workshop_orders for update to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit')) with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit'));

create policy workshop_history_select on public.workshop_status_history for select to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy workshop_history_insert on public.workshop_status_history for insert to authenticated with check (empresa_id = (select public.current_empresa_id()) and (public.has_permission('pedidos.create') or public.has_permission('pedidos.edit')));

create policy workshop_quotes_select on public.workshop_quotes for select to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy workshop_quotes_insert on public.workshop_quotes for insert to authenticated with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.create'));
create policy workshop_quotes_update on public.workshop_quotes for update to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit')) with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit'));

create policy workshop_quote_items_select on public.workshop_quote_items for select to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy workshop_quote_items_insert on public.workshop_quote_items for insert to authenticated with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.create'));
create policy workshop_quote_items_update on public.workshop_quote_items for update to authenticated using (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit')) with check (empresa_id = (select public.current_empresa_id()) and public.has_permission('pedidos.edit'));
