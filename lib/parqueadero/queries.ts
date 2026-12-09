import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ParkingRate, OpenMovement, ParkingMovement } from "@/lib/parqueadero/types";

// Devuelve TODAS las tarifas (activas e inactivas), igual que
// getCatalogItems() — quien necesite solo las activas (ej. el formulario de
// entrada de parqueadero) filtra is_active en el propio caller.
export const getParkingRates = cache(async (): Promise<ParkingRate[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("parking_rates")
    .select("id, name, rate_type, amount, is_active")
    .order("name");

  return data ?? [];
});

export const getOpenMovements = cache(async (): Promise<OpenMovement[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("parking_movements")
    .select("id, plate, client_id, entry_at, parking_rate:parking_rates(id, name, rate_type, amount)")
    .eq("status", "abierto")
    .order("entry_at")
    .returns<OpenMovement[]>();

  return data ?? [];
});

function utcBoundary(date:string,timeZone:string,end=false){const clock=end?"23:59:59.999":"00:00:00.000";const target=Date.parse(`${date}T${clock}Z`);let guess=target;for(let i=0;i<2;i++){const parts=new Intl.DateTimeFormat("en-US",{timeZone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(new Date(guess));const get=(type:string)=>Number(parts.find(p=>p.type===type)?.value);const represented=Date.UTC(get("year"),get("month")-1,get("day"),get("hour"),get("minute"),get("second"),end?999:0);guess+=target-represented}return new Date(guess).toISOString()}
export const getParkingMovements=cache(async(from:string,to:string,timeZone:string):Promise<ParkingMovement[]>=>{const supabase=await createClient();const{data}=await supabase.from("parking_movements").select("id,plate,entry_at,exit_at,charged_amount,grace_minutes_applied,status,parking_rate:parking_rates(name,rate_type,amount),order:orders(order_number,payment_method)").gte("entry_at",utcBoundary(from,timeZone)).lte("entry_at",utcBoundary(to,timeZone,true)).order("entry_at",{ascending:false}).limit(1000).returns<ParkingMovement[]>();return data??[]});

