"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Camera,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Gauge,
  PackageSearch,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { EmphasisTabTrigger } from "@/components/shared/emphasis-tab-trigger";

type WorkshopStatus =
  | "Recibido"
  | "En diagnóstico"
  | "Esperando aprobación"
  | "En reparación"
  | "Esperando repuesto"
  | "Control de calidad"
  | "Listo para entregar";

type WorkshopOrder = {
  id: string;
  plate: string;
  vehicle: string;
  client: string;
  phone: string;
  technician: string;
  status: WorkshopStatus;
  promised: string;
  total: string;
  reason: string;
};

const WORKSHOP_ORDERS: WorkshopOrder[] = [
  {
    id: "OT-000128",
    plate: "KLM 482",
    vehicle: "Renault Duster 2021",
    client: "María Fernanda Ruiz",
    phone: "300 456 7812",
    technician: "Carlos Méndez",
    status: "En diagnóstico",
    promised: "Hoy, 4:30 p. m.",
    total: "Por cotizar",
    reason: "Ruido al frenar y vibración en el pedal.",
  },
  {
    id: "OT-000127",
    plate: "JNP 305",
    vehicle: "Chevrolet Onix 2020",
    client: "Andrés Gómez",
    phone: "315 902 1440",
    technician: "Diana López",
    status: "Esperando aprobación",
    promised: "Mañana, 11:00 a. m.",
    total: "$486.000",
    reason: "Mantenimiento preventivo de 40.000 km.",
  },
  {
    id: "OT-000126",
    plate: "GTR 718",
    vehicle: "Mazda 3 2019",
    client: "Luis Herrera",
    phone: "301 784 2221",
    technician: "Carlos Méndez",
    status: "En reparación",
    promised: "Hoy, 6:00 p. m.",
    total: "$738.500",
    reason: "Cambio de kit de embrague.",
  },
  {
    id: "OT-000125",
    plate: "BXY 904",
    vehicle: "Kia Picanto 2022",
    client: "Paola Castro",
    phone: "320 665 9033",
    technician: "Diana López",
    status: "Listo para entregar",
    promised: "Hoy, 2:00 p. m.",
    total: "$215.000",
    reason: "Cambio de aceite y revisión general.",
  },
];

const QUOTES = [
  { id: "COT-000094", order: "OT-000127", client: "Andrés Gómez", vehicle: "Chevrolet Onix", amount: "$486.000", status: "Enviada", validity: "Vence en 3 días" },
  { id: "COT-000093", order: "OT-000126", client: "Luis Herrera", vehicle: "Mazda 3", amount: "$738.500", status: "Aprobada", validity: "Aprobada hoy" },
  { id: "COT-000092", order: "OT-000124", client: "Sofía Torres", vehicle: "Toyota Corolla", amount: "$1.240.000", status: "Parcial", validity: "2 de 3 ítems aprobados" },
  { id: "COT-000091", order: "OT-000123", client: "Jorge Peña", vehicle: "Ford Ecosport", amount: "$320.000", status: "Borrador", validity: "Sin enviar" },
];

const VEHICLES = [
  { plate: "KLM 482", vehicle: "Renault Duster 2021", owner: "María Fernanda Ruiz", mileage: "58.430 km", visits: 4, lastVisit: "Ingreso actual" },
  { plate: "JNP 305", vehicle: "Chevrolet Onix 2020", owner: "Andrés Gómez", mileage: "40.210 km", visits: 3, lastVisit: "Hace 2 meses" },
  { plate: "GTR 718", vehicle: "Mazda 3 2019", owner: "Luis Herrera", mileage: "76.900 km", visits: 6, lastVisit: "Ingreso actual" },
  { plate: "BXY 904", vehicle: "Kia Picanto 2022", owner: "Paola Castro", mileage: "22.180 km", visits: 2, lastVisit: "Ingreso actual" },
];

const BOARD: { status: WorkshopStatus; accent: string }[] = [
  { status: "En diagnóstico", accent: "border-blue-500" },
  { status: "Esperando aprobación", accent: "border-amber-500" },
  { status: "En reparación", accent: "border-cyan-500" },
  { status: "Listo para entregar", accent: "border-emerald-500" },
];

function statusVariant(status: string): "default" | "secondary" | "success" | "outline" | "destructive" {
  if (status === "Aprobada" || status === "Listo para entregar") return "success";
  if (status === "Enviada" || status === "Esperando aprobación") return "secondary";
  if (status === "Parcial" || status === "Esperando repuesto") return "destructive";
  if (status === "En reparación") return "default";
  return "outline";
}

function PreviewBanner() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-cyan-500/25 bg-cyan-500/8 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
          <ShieldCheck className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-primary dark:text-cyan-100">Vista previa local · sin conexión de escritura</p>
          <p className="text-xs text-muted-foreground">Los datos son demostrativos. Ninguna acción modifica Supabase ni la aplicación publicada.</p>
        </div>
      </div>
      <Badge variant="outline" className="w-fit border-cyan-500/30 text-cyan-700 dark:text-cyan-300">Prototipo funcional</Badge>
    </div>
  );
}

function MetricCard({ label, value, detail, icon: Icon }: { label: string; value: string; detail: string; icon: typeof Wrench }) {
  return (
    <Card className="border-0 shadow-[0_10px_35px_rgba(6,41,95,0.07)] ring-1 ring-blue-950/8 dark:ring-white/10">
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-bold text-primary dark:text-white">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div>
        <span className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"><Icon className="size-5" /></span>
      </CardContent>
    </Card>
  );
}

function OrderDetailDialog({ order, onClose }: { order: WorkshopOrder | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(order)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {order && <>
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2"><DialogTitle className="text-lg">{order.id} · {order.plate}</DialogTitle><Badge variant={statusVariant(order.status)}>{order.status}</Badge></div>
            <DialogDescription>{order.vehicle} · {order.client}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Técnico</p><p className="mt-1 font-medium">{order.technician}</p></div>
            <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Entrega prometida</p><p className="mt-1 font-medium">{order.promised}</p></div>
            <div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Valor actual</p><p className="mt-1 font-medium">{order.total}</p></div>
          </div>
          <div className="space-y-2"><p className="text-sm font-semibold">Motivo de ingreso</p><p className="rounded-xl border bg-card p-3 text-sm text-muted-foreground">{order.reason}</p></div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Ruta de la orden</p>
            <div className="grid gap-2 sm:grid-cols-4">
              {["Recepción", "Diagnóstico", "Cotización", "Reparación"].map((step, index) => <div key={step} className={`rounded-xl border p-3 text-center text-xs font-medium ${index < 2 ? "border-cyan-500/30 bg-cyan-500/8 text-cyan-700 dark:text-cyan-200" : "text-muted-foreground"}`}>{step}</div>)}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => toast.info("Acción disponible en la fase funcional")}>Registrar novedad</Button>
            <Button onClick={() => toast.info("La edición se habilitará al conectar el módulo a Supabase")}>Abrir orden completa</Button>
          </DialogFooter>
        </>}
      </DialogContent>
    </Dialog>
  );
}

function ReceptionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const submitPreview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onOpenChange(false);
    toast.success("Recepción validada en la vista previa", { description: "No se guardó información real." });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle className="text-lg">Recibir vehículo</DialogTitle><DialogDescription>Registro inicial antes del diagnóstico y la cotización.</DialogDescription></DialogHeader>
        <form onSubmit={submitPreview} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="preview-client">Cliente *</Label><Input id="preview-client" placeholder="Buscar o crear cliente" required /></div>
            <div className="space-y-1.5"><Label htmlFor="preview-phone">Celular</Label><Input id="preview-phone" placeholder="300 000 0000" /></div>
            <div className="space-y-1.5"><Label htmlFor="preview-plate">Placa *</Label><Input id="preview-plate" placeholder="ABC 123" required /></div>
            <div className="space-y-1.5"><Label htmlFor="preview-vehicle">Vehículo *</Label><Input id="preview-vehicle" placeholder="Marca, línea y año" required /></div>
            <div className="space-y-1.5"><Label htmlFor="preview-mileage">Kilometraje</Label><Input id="preview-mileage" type="number" min="0" placeholder="45000" /></div>
            <div className="space-y-1.5"><Label htmlFor="preview-fuel">Nivel de combustible</Label><select id="preview-fuel" className="h-9 w-full rounded-md border bg-transparent px-2 text-sm"><option>Reserva</option><option>1/4</option><option>1/2</option><option>3/4</option><option>Lleno</option></select></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="preview-reason">Motivo de ingreso *</Label><Textarea id="preview-reason" placeholder="Describe lo que reporta el cliente..." required /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" className="flex min-h-24 items-center justify-center gap-2 rounded-xl border border-dashed bg-muted/25 text-sm text-muted-foreground hover:border-cyan-500/40 hover:text-foreground"><Camera className="size-5" /> Fotografías de recepción</button>
            <div className="space-y-1.5"><Label htmlFor="preview-condition">Estado visual y accesorios</Label><Textarea id="preview-condition" placeholder="Rayones, golpes, herramientas, documentos..." /></div>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button type="submit">Crear recepción de prueba</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WorkshopPreview({ userName }: { userName: string }) {
  const [receptionOpen, setReceptionOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<WorkshopOrder | null>(null);

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <PreviewBanner />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-sm font-semibold uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-300">Centro operativo</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-primary dark:text-white md:text-3xl">Taller</h1><p className="mt-1 text-sm text-muted-foreground">Hola, {userName}. Controla cada vehículo desde la recepción hasta la entrega.</p></div>
        <Button size="lg" className="gap-2" onClick={() => setReceptionOpen(true)}><Plus className="size-4" /> Recibir vehículo</Button>
      </div>

      <Tabs defaultValue="panel">
        <TabsList className="min-h-16 w-full flex-wrap justify-start gap-2 bg-transparent p-2">
          <EmphasisTabTrigger value="panel" label="Panel" icon={Gauge} />
          <EmphasisTabTrigger value="operacion" label="Operación" icon={Wrench} />
          <EmphasisTabTrigger value="cotizaciones" label="Cotizaciones" icon={FileText} />
          <EmphasisTabTrigger value="vehiculos" label="Vehículos" icon={CarFront} />
        </TabsList>

        <TabsContent value="panel" className="space-y-5 pt-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Vehículos activos" value="7" detail="2 con entrega hoy" icon={CarFront} />
            <MetricCard label="Por aprobar" value="3" detail="$1.486.000 cotizados" icon={Clock3} />
            <MetricCard label="En reparación" value="2" detail="Trabajo en curso" icon={Wrench} />
            <MetricCard label="Listos" value="2" detail="Pendientes de entrega" icon={CheckCircle2} />
          </div>
          <Card className="border-0 shadow-[0_12px_40px_rgba(6,41,95,0.07)] ring-1 ring-blue-950/8 dark:ring-white/10">
            <CardHeader><div className="flex flex-wrap items-center justify-between gap-2"><div><CardTitle className="text-lg text-primary dark:text-white">Flujo de trabajo</CardTitle><CardDescription>Vista rápida de las órdenes activas por etapa</CardDescription></div><Badge variant="outline">4 órdenes de muestra</Badge></div></CardHeader>
            <CardContent className="grid gap-3 lg:grid-cols-4">
              {BOARD.map((column) => {
                const items = WORKSHOP_ORDERS.filter((order) => order.status === column.status);
                return <section key={column.status} className="rounded-2xl bg-muted/35 p-3"><div className={`mb-3 border-l-4 pl-2 ${column.accent}`}><p className="text-sm font-semibold">{column.status}</p><p className="text-xs text-muted-foreground">{items.length} vehículo{items.length === 1 ? "" : "s"}</p></div><div className="space-y-2">{items.map((order) => <button key={order.id} type="button" onClick={() => setSelectedOrder(order)} className="w-full rounded-xl border bg-card p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-500/30"><div className="flex items-center justify-between gap-2"><span className="font-semibold text-primary dark:text-white">{order.plate}</span><span className="text-[11px] text-muted-foreground">{order.id}</span></div><p className="mt-1 text-xs text-muted-foreground">{order.vehicle}</p><div className="mt-3 flex items-center justify-between text-[11px]"><span>{order.technician}</span><ArrowRight className="size-3 text-cyan-600" /></div></button>)}</div></section>;
              })}
            </CardContent>
          </Card>
          <div className="grid gap-3 lg:grid-cols-2">
            <Card><CardHeader><CardTitle className="text-base">Alertas de hoy</CardTitle></CardHeader><CardContent className="space-y-3"><div className="flex gap-3 rounded-xl bg-amber-500/8 p-3"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" /><div><p className="text-sm font-medium">OT-000126 se entrega hoy</p><p className="text-xs text-muted-foreground">Falta registrar el control de calidad.</p></div></div><div className="flex gap-3 rounded-xl bg-cyan-500/8 p-3"><PackageSearch className="mt-0.5 size-4 shrink-0 text-cyan-600" /><div><p className="text-sm font-medium">Un repuesto pendiente</p><p className="text-xs text-muted-foreground">Pastillas delanteras para JNP 305.</p></div></div></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Agenda de entregas</CardTitle></CardHeader><CardContent className="space-y-3">{WORKSHOP_ORDERS.slice(2).map((order) => <div key={order.id} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"><div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-muted"><CalendarClock className="size-4" /></span><div><p className="text-sm font-medium">{order.plate} · {order.client}</p><p className="text-xs text-muted-foreground">{order.vehicle}</p></div></div><span className="text-xs font-medium">{order.promised}</span></div>)}</CardContent></Card>
          </div>
        </TabsContent>

        <TabsContent value="operacion" className="space-y-4 pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Órdenes de trabajo</h2><p className="text-sm text-muted-foreground">Recepción, diagnóstico, autorización, reparación y entrega.</p></div><div className="relative w-full sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar placa, cliente u orden" /></div></div>
          <Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr><th className="p-3 font-medium">Orden</th><th className="p-3 font-medium">Vehículo</th><th className="p-3 font-medium">Cliente</th><th className="p-3 font-medium">Técnico</th><th className="p-3 font-medium">Estado</th><th className="p-3 font-medium">Entrega</th><th className="p-3 font-medium">Valor</th><th className="p-3" /></tr></thead><tbody>{WORKSHOP_ORDERS.map((order) => <tr key={order.id} className="border-t hover:bg-muted/30"><td className="p-3 font-medium">{order.id}</td><td className="p-3"><p className="font-medium">{order.plate}</p><p className="text-xs text-muted-foreground">{order.vehicle}</p></td><td className="p-3"><p>{order.client}</p><p className="text-xs text-muted-foreground">{order.phone}</p></td><td className="p-3">{order.technician}</td><td className="p-3"><Badge variant={statusVariant(order.status)}>{order.status}</Badge></td><td className="p-3">{order.promised}</td><td className="p-3 font-medium">{order.total}</td><td className="p-3 text-right"><Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>Ver orden</Button></td></tr>)}</tbody></table></div></Card>
        </TabsContent>

        <TabsContent value="cotizaciones" className="space-y-4 pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Cotizaciones</h2><p className="text-sm text-muted-foreground">Borradores, envíos y aprobaciones del cliente.</p></div><Button variant="outline" className="gap-2" onClick={() => toast.info("Primero selecciona una orden diagnosticada")}><Plus className="size-4" /> Nueva cotización</Button></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{QUOTES.map((quote) => <Card key={quote.id} className="transition hover:-translate-y-0.5 hover:shadow-md"><CardHeader><div className="flex items-start justify-between gap-2"><div><CardTitle className="text-base text-primary dark:text-white">{quote.id}</CardTitle><CardDescription>{quote.order}</CardDescription></div><Badge variant={statusVariant(quote.status)}>{quote.status}</Badge></div></CardHeader><CardContent className="space-y-3"><div><p className="text-sm font-medium">{quote.client}</p><p className="text-xs text-muted-foreground">{quote.vehicle}</p></div><div className="flex items-end justify-between"><div><p className="text-xs text-muted-foreground">Total cotizado</p><p className="text-lg font-bold">{quote.amount}</p></div><Button size="sm" variant="ghost" onClick={() => toast.info(`${quote.id}: vista detallada en la siguiente fase`)}>Ver</Button></div><p className="border-t pt-3 text-xs text-muted-foreground">{quote.validity}</p></CardContent></Card>)}</div>
          <Card><CardHeader><CardTitle className="text-base">Ejemplo de composición de cotización</CardTitle><CardDescription>La cotización separa mano de obra, repuestos e ítems opcionales.</CardDescription></CardHeader><CardContent><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="pb-2 font-medium">Tipo</th><th className="pb-2 font-medium">Concepto</th><th className="pb-2 font-medium">Cantidad</th><th className="pb-2 text-right font-medium">Valor</th><th className="pb-2 text-center font-medium">Cliente</th></tr></thead><tbody><tr className="border-t"><td className="py-3">Mano de obra</td><td className="py-3">Revisión y cambio de frenos delanteros</td><td className="py-3">1</td><td className="py-3 text-right">$120.000</td><td className="py-3 text-center"><Badge variant="success">Aprobado</Badge></td></tr><tr className="border-t"><td className="py-3">Repuesto</td><td className="py-3">Juego de pastillas delanteras</td><td className="py-3">1</td><td className="py-3 text-right">$286.000</td><td className="py-3 text-center"><Badge variant="secondary">Pendiente</Badge></td></tr><tr className="border-t"><td className="py-3">Opcional</td><td className="py-3">Rectificación de discos</td><td className="py-3">2</td><td className="py-3 text-right">$80.000</td><td className="py-3 text-center"><Badge variant="outline">Opcional</Badge></td></tr></tbody></table></div></CardContent></Card>
        </TabsContent>

        <TabsContent value="vehiculos" className="space-y-4 pt-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-semibold">Vehículos</h2><p className="text-sm text-muted-foreground">Ficha, propietario e historial técnico por placa.</p></div><div className="relative w-full sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar vehículo o placa" /></div></div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{VEHICLES.map((vehicle) => <Card key={vehicle.plate} className="overflow-hidden"><div className="h-1 bg-gradient-to-r from-primary to-cyan-400" /><CardHeader><div className="flex items-start justify-between"><span className="grid size-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-600"><CarFront className="size-5" /></span><Badge variant="outline">{vehicle.visits} visitas</Badge></div><CardTitle className="mt-3 text-lg text-primary dark:text-white">{vehicle.plate}</CardTitle><CardDescription>{vehicle.vehicle}</CardDescription></CardHeader><CardContent className="space-y-3 text-sm"><div className="flex items-center gap-2"><UserRound className="size-4 text-muted-foreground" /> {vehicle.owner}</div><div className="flex items-center gap-2"><Gauge className="size-4 text-muted-foreground" /> {vehicle.mileage}</div><div className="flex items-center gap-2"><Clock3 className="size-4 text-muted-foreground" /> {vehicle.lastVisit}</div><Button variant="outline" size="sm" className="w-full">Ver historial</Button></CardContent></Card>)}</div>
          <Card><CardHeader><CardTitle className="text-base">La ficha del vehículo conservará</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{ icon: ClipboardList, label: "Historial de órdenes" },{ icon: FileText, label: "Cotizaciones anteriores" },{ icon: Camera, label: "Evidencias y fotografías" },{ icon: UsersRound, label: "Propietarios y contactos" }].map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3"><Icon className="size-4 text-cyan-600" /><span className="text-sm font-medium">{label}</span></div>)}</CardContent></Card>
        </TabsContent>
      </Tabs>

      <ReceptionDialog open={receptionOpen} onOpenChange={setReceptionOpen} />
      <OrderDetailDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}
