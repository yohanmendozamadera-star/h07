alter table public.workshop_orders
  add column if not exists exit_mileage integer check (exit_mileage is null or exit_mileage >= 0),
  add column if not exists recommendations text,
  add column if not exists next_service_date date,
  add column if not exists quality_notes text,
  add column if not exists quality_approved_at timestamptz,
  add column if not exists invoiced_at timestamptz;

create table public.workshop_work_logs (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.companies(id),
  workshop_order_id uuid not null,
  entry_type text not null check (entry_type in ('diagnosis','labor','part','supply','test','note')),
  description text not null,
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(14,2) not null default 0 check (unit_price >= 0),
  billable boolean not null default true,
  technician_id uuid,
  performed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id),
  unique (empresa_id,id),
  foreign key (empresa_id,workshop_order_id) references public.workshop_orders(empresa_id,id),
  foreign key (empresa_id,technician_id) references public.profiles(empresa_id,id)
);
create index workshop_work_logs_order_idx on public.workshop_work_logs(empresa_id,workshop_order_id,performed_at desc);
alter table public.workshop_work_logs enable row level security;
grant select,insert,update on public.workshop_work_logs to authenticated;
revoke all on public.workshop_work_logs from anon;
create policy workshop_work_logs_select on public.workshop_work_logs for select to authenticated using (empresa_id=(select public.current_empresa_id()) and public.has_permission('pedidos.view'));
create policy workshop_work_logs_insert on public.workshop_work_logs for insert to authenticated with check (empresa_id=(select public.current_empresa_id()) and public.has_permission('pedidos.edit'));
create policy workshop_work_logs_update on public.workshop_work_logs for update to authenticated using (empresa_id=(select public.current_empresa_id()) and public.has_permission('pedidos.edit')) with check (empresa_id=(select public.current_empresa_id()) and public.has_permission('pedidos.edit'));
