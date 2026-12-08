import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getOrderLockStatus } from "@/lib/pedidos/order-lock";
import { getPlatformAdmin } from "@/lib/permissions/platform";

export type BusinessModule="taller"|"parqueadero";
export async function getModuleAccess(empresaId:string,module:BusinessModule){
 const admin=await getPlatformAdmin();if(admin)return{enabled:true,blocked:false,lock:{blocked:false}as const};
 const supabase=await createClient();const column=module==="taller"?"taller_enabled":"parqueadero_enabled";
 const{data}=await supabase.from("company_settings").select("taller_enabled,parqueadero_enabled").eq("empresa_id",empresaId).single();
 const enabled=Boolean(data?.[column]);const lock=await getOrderLockStatus(empresaId);
 return{enabled,blocked:lock.blocked,lock};
}
