alter table public.company_subscriptions add column if not exists custom_price_cop numeric(14,2) check(custom_price_cop is null or custom_price_cop>=0);

drop function if exists public.platform_set_plan(uuid,text,boolean);

create or replace function public.platform_set_plan(p_empresa_id uuid,p_plan_code text,p_addon_enabled boolean default false,p_custom_price_cop numeric default null)
returns void language plpgsql security definer set search_path=public as $$
declare v_plan_id uuid;
begin
 if not public.is_platform_admin() then raise exception 'No autorizado';end if;
 if p_custom_price_cop is not null and p_custom_price_cop<0 then raise exception 'Tarifa inválida';end if;
 select id into v_plan_id from public.plans where code=p_plan_code and is_active;
 if v_plan_id is null then raise exception 'Plan no encontrado: %',p_plan_code;end if;
 update public.company_subscriptions set status='cancelled',effective_to=now() where empresa_id=p_empresa_id and status='active';
 insert into public.company_subscriptions(empresa_id,plan_id,addon_enabled,status,effective_from,custom_price_cop) values(p_empresa_id,v_plan_id,p_addon_enabled,'active',now(),case when p_plan_code='free' then null else p_custom_price_cop end);
end;$$;

create or replace function public.fn_generate_monthly_invoices() returns void language plpgsql security definer set search_path=public as $$
declare v_sub record;v_next_year int;v_next_month int;v_due_date date;v_addon_amount numeric(14,2);
begin
 v_next_year:=extract(year from(date_trunc('month',current_date)+interval '1 month'))::int;v_next_month:=extract(month from(date_trunc('month',current_date)+interval '1 month'))::int;v_due_date:=make_date(v_next_year,v_next_month,25);
 for v_sub in select cs.empresa_id,cs.addon_enabled,coalesce(cs.custom_price_cop,pl.price_cop) plan_price from public.company_subscriptions cs join public.plans pl on pl.id=cs.plan_id where cs.status='active' and pl.code<>'free' loop
  v_addon_amount:=0;if v_sub.addon_enabled then select price_cop into v_addon_amount from public.plan_addons where code='automatizaciones';end if;
  insert into public.invoices(empresa_id,period_year,period_month,plan_amount,addon_amount,total_amount,due_date,status) values(v_sub.empresa_id,v_next_year,v_next_month,v_sub.plan_price,coalesce(v_addon_amount,0),v_sub.plan_price+coalesce(v_addon_amount,0),v_due_date,'pending') on conflict(empresa_id,period_year,period_month)do nothing;
 end loop;
end;$$;

