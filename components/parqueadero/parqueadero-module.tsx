"use client";

import { useMemo, useState } from "react";
import { CarFront, Clock3, Tags } from "lucide-react";
import { ParqueaderoClient } from "@/components/parqueadero/parqueadero-client";
import { ParkingRateFormDialog } from "@/components/servicios/parking-rate-form-dialog";
import { EmphasisTabTrigger } from "@/components/shared/emphasis-tab-trigger";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import type { ClientRow } from "@/lib/clientes/types";
import { COUNTRIES, type CountryCode } from "@/lib/locale/countries";
import { useLocale } from "@/lib/locale/locale-context";
import { calculateParkingCharge } from "@/lib/parqueadero/tariff";
import type { OpenMovement, ParkingMovement, ParkingRate } from "@/lib/parqueadero/types";

function localDate(value: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function MovementMoment({ value, countryCode }: { value: string | null; countryCode: CountryCode }) {
  if (!value) return <>—</>;
  const date = new Date(value);
  return (
    <span>
      <span className="block">{date.toLocaleDateString(COUNTRIES[countryCode].locale)}</span>
      <small className="text-muted-foreground">
        {date.toLocaleTimeString(COUNTRIES[countryCode].locale, { hour: "numeric", minute: "2-digit" })}
      </small>
    </span>
  );
}

export function ParqueaderoModule({
  rates,
  openMovements,
  movements,
  clients,
  graceMinutes,
  printerIp,
  businessName,
  allowEntries,
  canViewRates,
  canEditRates,
}: {
  rates: ParkingRate[];
  openMovements: OpenMovement[];
  movements: ParkingMovement[];
  clients: ClientRow[];
  graceMinutes: number;
  printerIp: string | null;
  businessName: string;
  allowEntries: boolean;
  canViewRates: boolean;
  canEditRates: boolean;
}) {
  const { formatCurrency, countryCode } = useLocale();
  const timeZone = COUNTRIES[countryCode].timeZone;
  const today = localDate(new Date(), timeZone);
  const initialFrom = useMemo(() => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 1);
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
  }, [today]);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(today);
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      movements.filter((movement) => {
        const day = localDate(new Date(movement.entry_at), timeZone);
        return day >= from && day <= to && movement.plate.toLowerCase().includes(query.toLowerCase());
      }),
    [movements, from, to, query, timeZone],
  );
  const closed = filtered.filter((movement) => movement.status === "cerrado");
  const pending = filtered.filter((movement) => movement.status !== "cerrado");
  const collected = closed.reduce((sum, movement) => sum + Number(movement.charged_amount ?? 0), 0);
  const pendingAmount = pending.reduce(
    (sum, movement) =>
      sum +
      calculateParkingCharge({
        entryAt: new Date(movement.entry_at),
        exitAt: new Date(),
        graceMinutes,
        rateType: movement.parking_rate.rate_type,
        rateAmount: Number(movement.parking_rate.amount),
      }).amount,
    0,
  );
  const paymentTotal = (method: string) =>
    closed
      .filter((movement) => (movement.order?.payment_method ?? "").toLowerCase().includes(method))
      .reduce((sum, movement) => sum + Number(movement.charged_amount ?? 0), 0);

  return (
    <Tabs defaultValue="operacion">
      <div className="w-full overflow-x-auto pb-1">
        <TabsList className="h-auto min-w-max flex-nowrap justify-start gap-2 bg-transparent p-1">
          <EmphasisTabTrigger value="operacion" label="Operación" icon={CarFront} />
          <EmphasisTabTrigger value="movimientos" label="Movimientos" icon={Clock3} />
          {canViewRates && <EmphasisTabTrigger value="tarifas" label="Tarifas" icon={Tags} />}
        </TabsList>
      </div>

      <TabsContent value="operacion" className="pt-3">
        <ParqueaderoClient
          rates={rates.filter((rate) => rate.is_active)}
          openMovements={openMovements}
          clients={clients}
          graceMinutes={graceMinutes}
          printerIp={printerIp}
          businessName={businessName}
          allowEntries={allowEntries}
        />
      </TabsContent>

      <TabsContent value="movimientos" className="space-y-4 pt-3">
        <div className="flex flex-wrap items-end gap-3">
          <div><Label>Buscar placa</Label><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Placa" /></div>
          <div><Label>Desde</Label><Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></div>
          <div><Label>Hasta</Label><Input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Con salida</h3><span className="text-xs text-muted-foreground">Cant. {closed.length}</span></div>
            <p className="mt-3 text-3xl font-bold text-primary">{formatCurrency(collected)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Dinero cobrado</p>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Pendientes</h3><span className="text-xs text-muted-foreground">Cant. {pending.length}</span></div>
            <p className="mt-3 text-3xl font-bold text-amber-600">{formatCurrency(pendingAmount)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Valor estimado por cobrar al momento</p>
          </Card>
          <Card className="border-primary/30 bg-primary/[0.03] p-5">
            <h3 className="font-semibold">Total ingresos</h3>
            <p className="mt-3 text-3xl font-bold text-primary">{formatCurrency(collected)}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t pt-3 text-sm">
              <div><span className="block text-xs text-muted-foreground">Efectivo</span><strong>{formatCurrency(paymentTotal("efectivo"))}</strong></div>
              <div><span className="block text-xs text-muted-foreground">Transferencia</span><strong>{formatCurrency(paymentTotal("transferencia"))}</strong></div>
            </div>
          </Card>
        </div>
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-sm">
            <thead className="bg-muted/60 text-left"><tr>{["Placa", "Entrada", "Salida", "Tarifa", "Valor", "Pago", "Estado"].map((title) => <th key={title} className="p-3">{title}</th>)}</tr></thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No hay movimientos para los filtros seleccionados.</td></tr>
              ) : filtered.map((movement) => (
                <tr key={movement.id} className="border-t">
                  <td className="p-3 font-semibold">{movement.plate}</td>
                  <td className="p-3"><MovementMoment value={movement.entry_at} countryCode={countryCode} /></td>
                  <td className="p-3"><MovementMoment value={movement.exit_at} countryCode={countryCode} /></td>
                  <td className="p-3">{movement.parking_rate.name}</td>
                  <td className="p-3">{movement.status === "cerrado" ? formatCurrency(Number(movement.charged_amount ?? 0)) : "Pendiente"}</td>
                  <td className="p-3">{movement.order?.payment_method ?? "—"}</td>
                  <td className="p-3"><Badge variant={movement.status === "cerrado" ? "success" : "outline"}>{movement.status === "cerrado" ? "Con salida" : "Pendiente"}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </TabsContent>

      {canViewRates && (
        <TabsContent value="tarifas" className="space-y-3 pt-3">
          <div className="flex justify-end">{canEditRates && <ParkingRateFormDialog />}</div>
          <div className="grid gap-3 md:hidden">
            {rates.map((rate) => (
              <Card key={rate.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{rate.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{rate.rate_type}</p>
                    <p className="mt-2 text-xl font-bold text-primary">{formatCurrency(rate.amount)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <Badge variant={rate.is_active ? "success" : "outline"}>{rate.is_active ? "Activa" : "Inactiva"}</Badge>
                    {canEditRates && <ParkingRateFormDialog rate={rate} />}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Card className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left"><tr><th className="p-3">Tarifa</th><th className="p-3">Tipo</th><th className="p-3">Valor</th><th className="p-3">Estado</th><th className="p-3" /></tr></thead>
              <tbody>{rates.map((rate) => <tr key={rate.id} className="border-t"><td className="p-3 font-semibold">{rate.name}</td><td className="p-3">{rate.rate_type}</td><td className="p-3">{formatCurrency(rate.amount)}</td><td className="p-3"><Badge variant={rate.is_active ? "success" : "outline"}>{rate.is_active ? "Activa" : "Inactiva"}</Badge></td><td className="p-3 text-right">{canEditRates && <ParkingRateFormDialog rate={rate} />}</td></tr>)}</tbody>
            </table>
          </Card>
        </TabsContent>
      )}
    </Tabs>
  );
}

