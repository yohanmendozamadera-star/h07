"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { quoteSchema, receptionSchema } from "@/lib/validations/workshop";
import type { QuoteStatus, WorkshopStatus } from "@/lib/taller/types";

export type WorkshopActionResult = { success: true } | { success: false; message: string };
const fail = (message: string): WorkshopActionResult => ({ success: false, message });
const code = (prefix: string) => `${prefix}-${new Date().toISOString().slice(2,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,4).toUpperCase()}`;

export async function receiveVehicleAction(input: unknown): Promise<WorkshopActionResult> {
  const user = await getCurrentUser(); if (!user || !can(user.permissions, "pedidos.create")) return fail("No tienes permiso para recibir vehículos.");
  const parsed = receptionSchema.safeParse(input); if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  const data = parsed.data; const supabase = await createClient(); const plate = data.plate.replace(/\s+/g, "").toUpperCase();
  let clientId: string;
  const existingClient = await supabase.from("clients").select("id").eq("name", data.clientName).maybeSingle();
  if (existingClient.data) clientId = existingClient.data.id;
  else { const created = await supabase.from("clients").insert({ empresa_id:user.empresaId, name:data.clientName, phone:data.phone || null, plate }).select("id").single(); if (created.error) return fail(created.error.message); clientId=created.data.id; }
  const existingVehicle = await supabase.from("vehicles").select("id").ilike("plate", plate).maybeSingle();
  let vehicleId: string;
  if (existingVehicle.data) { vehicleId=existingVehicle.data.id; const updated=await supabase.from("vehicles").update({ client_id:clientId, make:data.make, model:data.model, model_year:data.modelYear ?? null, current_mileage:data.mileage, updated_by:user.userId, updated_at:new Date().toISOString() }).eq("id",vehicleId); if(updated.error)return fail(updated.error.message); }
  else { const created=await supabase.from("vehicles").insert({ empresa_id:user.empresaId, client_id:clientId, plate, make:data.make, model:data.model, model_year:data.modelYear ?? null, current_mileage:data.mileage, created_by:user.userId, updated_by:user.userId }).select("id").single(); if(created.error)return fail(created.error.message); vehicleId=created.data.id; }
  const order=await supabase.from("workshop_orders").insert({ empresa_id:user.empresaId, code:code("OT"), vehicle_id:vehicleId, client_id:clientId, technician_id:data.technicianId || null, customer_concern:data.customerConcern, mileage:data.mileage, fuel_level:data.fuelLevel || null, visual_condition:data.visualCondition || null, promised_at:data.promisedAt || null, created_by:user.userId, updated_by:user.userId }).select("id,status").single();
  if(order.error)return fail(order.error.message);
  const history=await supabase.from("workshop_status_history").insert({ empresa_id:user.empresaId, workshop_order_id:order.data.id, to_status:order.data.status, note:"Recepción del vehículo", created_by:user.userId }); if(history.error)return fail(history.error.message);
  revalidatePath("/taller"); return {success:true};
}

export async function updateWorkshopStatusAction(id:string,status:WorkshopStatus,note?:string):Promise<WorkshopActionResult>{
  const user=await getCurrentUser(); if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para actualizar órdenes.");
  const allowed:WorkshopStatus[]=["received","diagnosing","awaiting_approval","approved","in_progress","waiting_parts","quality_check","ready","delivered","cancelled"]; if(!allowed.includes(status))return fail("Estado inválido.");
  const supabase=await createClient(); const current=await supabase.from("workshop_orders").select("status").eq("id",id).single(); if(current.error)return fail(current.error.message);
  const updated=await supabase.from("workshop_orders").update({status,updated_by:user.userId,updated_at:new Date().toISOString(),delivered_at:status==="delivered"?new Date().toISOString():null}).eq("id",id); if(updated.error)return fail(updated.error.message);
  const history=await supabase.from("workshop_status_history").insert({empresa_id:user.empresaId,workshop_order_id:id,from_status:current.data.status,to_status:status,note:note||null,created_by:user.userId}); if(history.error)return fail(history.error.message);
  revalidatePath("/taller");return{success:true};
}

export async function createQuoteAction(input:unknown):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.create"))return fail("No tienes permiso para crear cotizaciones.");
  const parsed=quoteSchema.safeParse(input);if(!parsed.success)return fail(parsed.error.issues[0]?.message??"Datos inválidos."); const supabase=await createClient();
  const quote=await supabase.from("workshop_quotes").insert({empresa_id:user.empresaId,workshop_order_id:parsed.data.workshopOrderId,code:code("COT"),valid_until:parsed.data.validUntil||null,notes:parsed.data.notes||null,created_by:user.userId,updated_by:user.userId}).select("id").single();if(quote.error)return fail(quote.error.message);
  const items=await supabase.from("workshop_quote_items").insert(parsed.data.items.map(i=>({empresa_id:user.empresaId,quote_id:quote.data.id,item_type:i.itemType,description:i.description,quantity:i.quantity,unit_price:i.unitPrice,created_by:user.userId})));if(items.error)return fail(items.error.message);
  revalidatePath("/taller");return{success:true};
}

export async function updateQuoteStatusAction(id:string,status:QuoteStatus):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para actualizar cotizaciones."); const allowed:QuoteStatus[]=["draft","sent","partially_approved","approved","rejected","expired","superseded"];if(!allowed.includes(status))return fail("Estado inválido.");
  const supabase=await createClient();const result=await supabase.from("workshop_quotes").update({status,sent_at:status==="sent"?new Date().toISOString():undefined,decided_at:["approved","rejected","partially_approved"].includes(status)?new Date().toISOString():undefined,updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",id);if(result.error)return fail(result.error.message);
  revalidatePath("/taller");return{success:true};
}
