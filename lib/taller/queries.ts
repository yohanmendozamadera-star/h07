import { createClient } from "@/lib/supabase/server";
import type { WorkshopData, WorkshopOrder, WorkshopQuote, WorkshopVehicle } from "./types";

export async function getWorkshopData(): Promise<WorkshopData> {
  const supabase = await createClient();
  const [orders, quotes, vehicles, technicians] = await Promise.all([
    supabase.from("workshop_orders").select("id, code, status, delivered_at, customer_concern, diagnosis, work_notes, recommendations, next_service_date, quality_notes, quality_approved_at, exit_mileage, sale_order_id, invoiced_at, mileage, fuel_level, visual_condition, promised_at, received_at, vehicle:vehicles!workshop_orders_empresa_id_vehicle_id_fkey(id, plate, make, model, model_year), client:clients!workshop_orders_empresa_client_fkey(id, name, phone, email), technician:profiles!workshop_orders_empresa_technician_fkey(id, full_name), logs:workshop_work_logs(id,entry_type,description,quantity,unit_price,billable,performed_at,technician:profiles!workshop_work_logs_empresa_id_technician_id_fkey(full_name)), sale:orders!workshop_orders_empresa_sale_order_fkey(id,order_number,total_amount,payment_method)").order("created_at", { ascending: false }).limit(500),
    supabase.from("workshop_quotes").select("id, code, status, valid_until, notes, workshop_order_id, created_at, sent_at, sent_via, sent_to, order:workshop_orders!workshop_quotes_empresa_id_workshop_order_id_fkey(code, vehicle:vehicles!workshop_orders_empresa_id_vehicle_id_fkey(plate, make, model), client:clients!workshop_orders_empresa_client_fkey(name, phone, email)), items:workshop_quote_items(id, item_type, description, quantity, unit_price, decision)").order("created_at", { ascending: false }).limit(500),
    supabase.from("vehicles").select("id, plate, make, model, model_year, current_mileage, created_at, client:clients!vehicles_empresa_client_fkey(name)").order("updated_at", { ascending: false }).limit(500),
    supabase.from("profiles").select("id, full_name").eq("is_active", true).order("full_name"),
  ]);
  const error = orders.error ?? quotes.error ?? vehicles.error ?? technicians.error;
  if (error) throw new Error(error.message);
  return { orders: (orders.data ?? []) as unknown as WorkshopOrder[], quotes: (quotes.data ?? []) as unknown as WorkshopQuote[], vehicles: (vehicles.data ?? []) as unknown as WorkshopVehicle[], technicians: technicians.data ?? [] };
}

