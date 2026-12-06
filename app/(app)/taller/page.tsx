import { getCurrentUser, can } from "@/lib/permissions";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { WorkshopPreview } from "@/components/taller/workshop-preview";

export default async function TallerPage() {
  const user = await getCurrentUser();
  const permissions = user?.permissions ?? [];

  if (!can(permissions, "pedidos.view")) {
    return <ModulePlaceholder title="Taller" description="No tienes permiso para ver este módulo." denied />;
  }

  return <WorkshopPreview userName={user!.fullName} />;
}
