import { getCurrentUser, can } from "@/lib/permissions";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { WorkshopClient } from "@/components/taller/workshop-client";
import { getWorkshopData } from "@/lib/taller/queries";

export default async function TallerPage() {
  const user = await getCurrentUser();
  const permissions = user?.permissions ?? [];

  if (!can(permissions, "pedidos.view")) {
    return <ModulePlaceholder title="Taller" description="No tienes permiso para ver este módulo." denied />;
  }

  const data = await getWorkshopData();
  return <WorkshopClient data={data} userName={user!.fullName} canEdit={can(permissions, "pedidos.edit")} />;
}
