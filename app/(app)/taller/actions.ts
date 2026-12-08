"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { quoteSchema, receptionSchema } from "@/lib/validations/workshop";
import type { QuoteStatus, WorkshopStatus } from "@/lib/taller/types";
import { sendEmail } from "@/lib/email/resend";
import { getModuleAccess } from "@/lib/modules/access";

export type WorkshopActionResult = { success: true } | { success: false; message: string };
const fail = (message: string): WorkshopActionResult => ({ success: false, message });
const code = (prefix: string) => `${prefix}-${new Date().toISOString().slice(2,10).replaceAll("-","")}-${crypto.randomUUID().slice(0,4).toUpperCase()}`;

export async function receiveVehicleAction(input: unknown): Promise<WorkshopActionResult> {
  const user = await getCurrentUser(); if (!user || !can(user.permissions, "pedidos.create")) return fail("No tienes permiso para recibir vehículos.");
  const access=await getModuleAccess(user.empresaId,"taller");if(!access.enabled)return fail("El módulo Taller está desactivado.");if(access.blocked)return fail("No se pueden recibir vehículos mientras exista una factura vencida.");
  const parsed = receptionSchema.safeParse(input); if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  const data = parsed.data; const supabase = await createClient(); const plate = data.plate.replace(/\s+/g, "").toUpperCase();
  let clientId: string;
  const existingClient = await supabase.from("clients").select("id").eq("name", data.clientName).maybeSingle();
  if (existingClient.data) { clientId = existingClient.data.id; await supabase.from("clients").update({phone:data.phone||null,email:data.email||null,plate}).eq("id",clientId); }
  else { const created = await supabase.from("clients").insert({ empresa_id:user.empresaId, name:data.clientName, phone:data.phone || null, email:data.email || null, plate }).select("id").single(); if (created.error) return fail(created.error.message); clientId=created.data.id; }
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
  const supabase=await createClient(); const current=await supabase.from("workshop_orders").select("status,sale_order_id").eq("id",id).single(); if(current.error)return fail(current.error.message);if(current.data.status==="delivered")return fail("Este vehículo ya fue entregado.");if(status==="delivered"&&!current.data.sale_order_id)return fail("Primero debes generar la factura interna.");
  const updated=await supabase.from("workshop_orders").update({status,updated_by:user.userId,updated_at:new Date().toISOString(),delivered_at:status==="delivered"?new Date().toISOString():null}).eq("id",id); if(updated.error)return fail(updated.error.message);
  const history=await supabase.from("workshop_status_history").insert({empresa_id:user.empresaId,workshop_order_id:id,from_status:current.data.status,to_status:status,note:note||null,created_by:user.userId}); if(history.error)return fail(history.error.message);
  revalidatePath("/taller");return{success:true};
}

export async function createQuoteAction(input:unknown):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.create"))return fail("No tienes permiso para crear cotizaciones.");
  const access=await getModuleAccess(user.empresaId,"taller");if(!access.enabled)return fail("El módulo Taller está desactivado.");if(access.blocked)return fail("No se pueden crear cotizaciones mientras exista una factura vencida.");
  const parsed=quoteSchema.safeParse(input);if(!parsed.success)return fail(parsed.error.issues[0]?.message??"Datos inválidos."); const supabase=await createClient();
  const quote=await supabase.from("workshop_quotes").insert({empresa_id:user.empresaId,workshop_order_id:parsed.data.workshopOrderId,code:code("COT"),valid_until:parsed.data.validUntil||null,notes:parsed.data.notes||null,created_by:user.userId,updated_by:user.userId}).select("id").single();if(quote.error)return fail(quote.error.message);
  const items=await supabase.from("workshop_quote_items").insert(parsed.data.items.map(i=>({empresa_id:user.empresaId,quote_id:quote.data.id,item_type:i.itemType,description:i.description,quantity:i.quantity,unit_price:i.unitPrice,created_by:user.userId})));if(items.error)return fail(items.error.message);
  revalidatePath("/taller");return{success:true};
}

export async function updateQuoteAction(id:string,input:unknown):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para editar cotizaciones.");
  const parsed=quoteSchema.safeParse(input);if(!parsed.success)return fail(parsed.error.issues[0]?.message??"Datos inválidos.");const supabase=await createClient();
  const current=await supabase.from("workshop_quotes").select("status").eq("id",id).single();if(current.error)return fail(current.error.message);if(current.data.status!=="draft")return fail("Solo se pueden editar cotizaciones en borrador.");
  const quote=await supabase.from("workshop_quotes").update({workshop_order_id:parsed.data.workshopOrderId,valid_until:parsed.data.validUntil||null,notes:parsed.data.notes||null,updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",id);if(quote.error)return fail(quote.error.message);
  const removed=await supabase.from("workshop_quote_items").delete().eq("quote_id",id);if(removed.error)return fail(removed.error.message);
  const items=await supabase.from("workshop_quote_items").insert(parsed.data.items.map(i=>({empresa_id:user.empresaId,quote_id:id,item_type:i.itemType,description:i.description,quantity:i.quantity,unit_price:i.unitPrice,created_by:user.userId})));if(items.error)return fail(items.error.message);
  revalidatePath("/taller");return{success:true};
}

export type SendQuoteResult={success:true;whatsappUrl?:string}|{success:false;message:string};
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]!));
export async function sendQuoteAction(id:string,channel:"email"|"whatsapp",recipient:string):Promise<SendQuoteResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return{success:false,message:"No tienes permiso para enviar cotizaciones."};
  const target=recipient.trim();if(!target)return{success:false,message:"Indica el correo o número de WhatsApp del cliente."};if(channel==="email"&&!/^\S+@\S+\.\S+$/.test(target))return{success:false,message:"El correo no es válido."};
  const supabase=await createClient();const result=await supabase.from("workshop_quotes").select("id,code,status,valid_until,notes,workshop_order_id,order:workshop_orders!workshop_quotes_empresa_id_workshop_order_id_fkey(code,vehicle:vehicles!workshop_orders_empresa_id_vehicle_id_fkey(plate,make,model),client:clients!workshop_orders_empresa_client_fkey(name)),items:workshop_quote_items(description,quantity,unit_price)").eq("id",id).single();if(result.error)return{success:false,message:result.error.message};if(result.data.status!=="draft")return{success:false,message:"Esta cotización ya fue enviada o cerrada."};
  const quote=result.data as unknown as {code:string;valid_until:string|null;notes:string|null;workshop_order_id:string;order:{code:string;vehicle:{plate:string;make:string;model:string};client:{name:string}|null};items:{description:string;quantity:number;unit_price:number}[]};const total=quote.items.reduce((sum,item)=>sum+Number(item.quantity)*Number(item.unit_price),0);const money=new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0});
  const lines=quote.items.map(i=>`<tr><td style="padding:8px;border-bottom:1px solid #ddd">${escapeHtml(i.description)}</td><td style="padding:8px;border-bottom:1px solid #ddd">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #ddd;text-align:right">${money.format(Number(i.quantity)*Number(i.unit_price))}</td></tr>`).join("");
  if(channel==="email"){const sent=await sendEmail({to:target,subject:`Cotización ${quote.code} - ${quote.order.vehicle.plate}`,html:`<div style="font-family:Arial,sans-serif;max-width:680px;margin:auto"><h1 style="color:#06295f">Cotización ${escapeHtml(quote.code)}</h1><p>Hola ${escapeHtml(quote.order.client?.name??"cliente")},</p><p>Adjuntamos la cotización para el vehículo <strong>${escapeHtml(`${quote.order.vehicle.make} ${quote.order.vehicle.model} · ${quote.order.vehicle.plate}`)}</strong>.</p><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:8px">Concepto</th><th style="text-align:left;padding:8px">Cantidad</th><th style="text-align:right;padding:8px">Valor</th></tr></thead><tbody>${lines}</tbody></table><h2 style="text-align:right">Total: ${money.format(total)}</h2>${quote.valid_until?`<p>Válida hasta: ${escapeHtml(quote.valid_until)}</p>`:""}<p>${escapeHtml(quote.notes??"")}</p><p>H07 App</p></div>`});if(!sent.success)return{success:false,message:sent.message??"No fue posible enviar el correo."};}
  const saved=await supabase.from("workshop_quotes").update({status:"sent",sent_at:new Date().toISOString(),sent_via:channel,sent_to:target,updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",id);if(saved.error)return{success:false,message:saved.error.message};
  await supabase.from("workshop_orders").update({status:"awaiting_approval",updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",quote.workshop_order_id);
  revalidatePath("/taller");if(channel==="whatsapp"){const phone=target.replace(/\D/g,"");const message=`Hola ${quote.order.client?.name??""}, te compartimos la cotización ${quote.code} para ${quote.order.vehicle.plate}. Total: ${money.format(total)}${quote.valid_until?`. Válida hasta ${quote.valid_until}`:""}.`;return{success:true,whatsappUrl:`https://wa.me/${phone}?text=${encodeURIComponent(message)}`};}return{success:true};
}

export async function updateQuoteStatusAction(id:string,status:QuoteStatus):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para actualizar cotizaciones."); const allowed:QuoteStatus[]=["draft","sent","partially_approved","approved","rejected","expired","superseded"];if(!allowed.includes(status))return fail("Estado inválido.");
  const supabase=await createClient();const result=await supabase.from("workshop_quotes").update({status,sent_at:status==="sent"?new Date().toISOString():undefined,decided_at:["approved","rejected","partially_approved"].includes(status)?new Date().toISOString():undefined,updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",id);if(result.error)return fail(result.error.message);
  revalidatePath("/taller");return{success:true};
}

export async function registerQuoteResponseAction(id:string,decisions:{id:string;decision:"approved"|"rejected"|"pending"}[]):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para registrar respuestas.");if(!decisions.length)return fail("La cotización no tiene ítems.");const supabase=await createClient();
  for(const item of decisions){const result=await supabase.from("workshop_quote_items").update({decision:item.decision}).eq("id",item.id).eq("quote_id",id);if(result.error)return fail(result.error.message)}
  const values=decisions.map(i=>i.decision);let status:QuoteStatus="sent";if(values.every(v=>v==="approved"))status="approved";else if(values.every(v=>v==="rejected"))status="rejected";else if(values.some(v=>v==="approved"||v==="rejected"))status="partially_approved";
  const quote=await supabase.from("workshop_quotes").update({status,decided_at:status!=="sent"?new Date().toISOString():null,updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",id).select("workshop_order_id").single();if(quote.error)return fail(quote.error.message);
  if(status==="approved"||status==="partially_approved")await supabase.from("workshop_orders").update({status:"approved",updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",quote.data.workshop_order_id);
  revalidatePath("/taller");return{success:true};
}

export async function addWorkLogAction(orderId:string,input:{entryType:string;description:string;quantity:number;unitPrice:number;billable:boolean;technicianId?:string}):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para registrar trabajos.");if(!input.description?.trim())return fail("Describe el trabajo, repuesto o actividad.");const allowed=["diagnosis","labor","part","supply","test","note"];if(!allowed.includes(input.entryType))return fail("Tipo de registro inválido.");const supabase=await createClient();const current=await supabase.from("workshop_orders").select("sale_order_id,status").eq("id",orderId).single();if(current.error)return fail(current.error.message);if(current.data.sale_order_id||current.data.status==="delivered")return fail("La orden ya fue facturada y no admite nuevas actividades.");const result=await supabase.from("workshop_work_logs").insert({empresa_id:user.empresaId,workshop_order_id:orderId,entry_type:input.entryType,description:input.description.trim(),quantity:Number(input.quantity)||1,unit_price:Number(input.unitPrice)||0,billable:input.billable,technician_id:input.technicianId||null,created_by:user.userId});if(result.error)return fail(result.error.message);await supabase.from("workshop_orders").update({status:"in_progress",updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",orderId);revalidatePath("/taller");return{success:true};
}

export async function saveWorkshopCloseoutAction(orderId:string,input:{diagnosis?:string;workNotes?:string;recommendations?:string;nextServiceDate?:string;qualityNotes?:string;exitMileage?:number}):Promise<WorkshopActionResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.edit"))return fail("No tienes permiso para cerrar trabajos.");if(!input.diagnosis?.trim())return fail("El diagnóstico definitivo es obligatorio.");if(!input.workNotes?.trim())return fail("El resumen de trabajos es obligatorio.");if(!input.qualityNotes?.trim())return fail("El control de calidad es obligatorio.");if(!input.exitMileage||input.exitMileage<0)return fail("El kilometraje de salida es obligatorio.");const supabase=await createClient();const current=await supabase.from("workshop_orders").select("sale_order_id,status").eq("id",orderId).single();if(current.error)return fail(current.error.message);if(current.data.sale_order_id||current.data.status==="delivered")return fail("El cierre no puede modificarse después de facturar.");const result=await supabase.from("workshop_orders").update({diagnosis:input.diagnosis.trim(),work_notes:input.workNotes.trim(),recommendations:input.recommendations||null,next_service_date:input.nextServiceDate||null,quality_notes:input.qualityNotes.trim(),exit_mileage:input.exitMileage,quality_approved_at:new Date().toISOString(),status:"quality_check",updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",orderId);if(result.error)return fail(result.error.message);revalidatePath("/taller");return{success:true};
}

export type InvoiceResult={success:true;orderId:string;orderNumber:string;total:number;paymentMethod:string}|{success:false;message:string};
export async function createWorkshopInvoiceAction(orderId:string,paymentMethod:string):Promise<InvoiceResult>{
  const user=await getCurrentUser();if(!user||!can(user.permissions,"pedidos.create"))return{success:false,message:"No tienes permiso para facturar."};if(!paymentMethod)return{success:false,message:"Selecciona el medio de pago."};const supabase=await createClient();
  const orderResult=await supabase.from("workshop_orders").select("id,sale_order_id,quality_approved_at,client_id,technician_id,diagnosis,work_notes,recommendations,next_service_date,received_at,vehicle:vehicles!workshop_orders_empresa_id_vehicle_id_fkey(plate,make,model),client:clients!workshop_orders_empresa_client_fkey(name,phone),logs:workshop_work_logs(description,quantity,unit_price,billable)").eq("id",orderId).single();if(orderResult.error)return{success:false,message:orderResult.error.message};if(orderResult.data.sale_order_id)return{success:false,message:"Esta orden ya fue facturada."};if(!orderResult.data.quality_approved_at)return{success:false,message:"Primero debes finalizar el trabajo y guardar la ficha técnica."};
  const work=orderResult.data as unknown as {client_id:string|null;technician_id:string|null;diagnosis:string|null;work_notes:string|null;recommendations:string|null;next_service_date:string|null;received_at:string;vehicle:{plate:string;make:string;model:string};client:{name:string;phone:string|null}|null;logs:{description:string;quantity:number;unit_price:number;billable:boolean}[]};const lines=work.logs.filter(l=>l.billable&&Number(l.unit_price)>0);if(!lines.length)return{success:false,message:"Registra al menos un trabajo o repuesto cobrable antes de facturar."};
  const numberResult=await supabase.rpc("generate_order_number",{p_channel:"taller"});if(numberResult.error||!numberResult.data)return{success:false,message:numberResult.error?.message??"No se pudo generar el número."};const total=lines.reduce((sum,l)=>sum+Number(l.quantity)*Number(l.unit_price),0);
  const sale=await supabase.from("orders").insert({empresa_id:user.empresaId,channel:"taller",order_number:numberResult.data,client_id:work.client_id,client_name:work.client?.name??null,client_phone:work.client?.phone??null,plate:work.vehicle.plate,technician_id:work.technician_id,payment_method:paymentMethod,total_amount:total,created_by:user.userId,updated_by:user.userId}).select("id").single();if(sale.error)return{success:false,message:sale.error.message};
  const items=await supabase.from("order_items").insert(lines.map(l=>({empresa_id:user.empresaId,order_id:sale.data.id,catalog_item_id:null,description:l.description,quantity:l.quantity,unit_price:l.unit_price,price_type:"fijo",subtotal:Number(l.quantity)*Number(l.unit_price),channel:"taller"})));if(items.error)return{success:false,message:items.error.message};
  await supabase.from("order_workshop_details").insert({order_id:sale.data.id,empresa_id:user.empresaId,brand:work.vehicle.make,model:work.vehicle.model,diagnosis:work.diagnosis,work_performed:work.work_notes,recommendation:work.recommendations,next_visit_date:work.next_service_date,entry_at:work.received_at,exit_at:new Date().toISOString(),work_order_status:"finalizada"});
  const linked=await supabase.from("workshop_orders").update({sale_order_id:sale.data.id,invoiced_at:new Date().toISOString(),status:"ready",updated_by:user.userId,updated_at:new Date().toISOString()}).eq("id",orderId);if(linked.error)return{success:false,message:linked.error.message};revalidatePath("/taller");revalidatePath("/pedidos-historicos");return{success:true,orderId:sale.data.id,orderNumber:numberResult.data,total,paymentMethod};
}

