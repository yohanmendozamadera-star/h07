import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Download, ExternalLink } from "lucide-react";
import type { OrderListItem } from "@/lib/pedidos/types";
import { paymentMethodLabel } from "@/lib/pedidos/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { CountryCode } from "@/lib/locale/countries";

export function OrdersList({ orders, countryCode }: { orders: OrderListItem[]; countryCode: CountryCode }) {
  if (orders.length === 0) {
    return <p className="text-sm text-muted-foreground">Todavía no hay pedidos en este canal.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="bg-blue-50 text-left text-xs text-blue-900 dark:bg-blue-950/40 dark:text-blue-100">
          <tr>
            <th className="p-2 font-medium">Número</th>
            <th className="p-2 font-medium">Cliente</th>
            <th className="p-2 font-medium">Placa</th>
            <th className="p-2 font-medium">Pago</th>
            <th className="p-2 font-medium">Total</th>
            <th className="p-2 font-medium">Fecha</th>
            <th className="p-2 font-medium">Estado</th>
            <th className="p-2 font-medium">Factura</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-t">
              <td className="p-2">{order.order_number}</td>
              <td className="p-2">{order.client_name ?? "—"}</td>
              <td className="p-2">{order.plate ?? "—"}</td>
              <td className="p-2">{paymentMethodLabel(order.payment_method)}</td>
              <td className="p-2">{formatCurrency(order.total_amount, countryCode)}</td>
              <td className="p-2">{formatDateTime(order.created_at, countryCode)}</td>
              <td className="p-2">
                <Badge variant={order.status === "completado" ? "success" : "outline"}>{order.status}</Badge>
              </td>
              <td className="p-2">{order.channel === "taller" ? <div className="flex gap-1"><a className={buttonVariants({size:"sm",variant:"outline"})} href={`/pedidos-historicos/${order.id}/factura`} target="_blank" rel="noreferrer"><ExternalLink/>Ver</a><a className={cn(buttonVariants({size:"icon-sm",variant:"outline"}))} href={`/pedidos-historicos/${order.id}/factura?download=1`} aria-label="Descargar factura"><Download/></a></div> : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

