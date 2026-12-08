import { getCurrentUser, can } from "@/lib/permissions";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { WorkshopClient } from "@/components/taller/workshop-client";
import { getWorkshopData } from "@/lib/taller/queries";
import { getModuleAccess } from "@/lib/modules/access";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default async function TallerPage() {
  const user = await getCurrentUser();
  const permissions = user?.permissions ?? [];

  if (!can(permissions, "pedidos.view")) {
    return <ModulePlaceholder title="Taller" description="No tienes permiso para ver este módulo." denied />;
  }

  const access=await getModuleAccess(user!.empresaId,"taller");
  if(!access.enabled)return <ModulePlaceholder title="Taller" description="Este módulo está desactivado en Configuraciones."/>;
  const data = await getWorkshopData();
  return <div className="space-y-4">{access.blocked&&<Alert className="border-amber-300 bg-amber-50"><AlertDescription>No se pueden recibir vehículos ni crear cotizaciones nuevas mientras exista una factura vencida. Las órdenes que ya estaban abiertas pueden finalizarse y entregarse.</AlertDescription></Alert>}<WorkshopClient data={data} userName={user!.fullName} canEdit={!access.blocked&&can(permissions, "pedidos.edit")} /></div>;
}

