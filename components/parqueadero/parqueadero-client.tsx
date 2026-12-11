"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Download, Eye, Loader2, MessageCircle, Printer, Search, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ClientRow } from "@/lib/clientes/types";
import type { ParkingRate, OpenMovement } from "@/lib/parqueadero/types";
import { calculateParkingCharge } from "@/lib/parqueadero/tariff";
import { PAYMENT_METHODS } from "@/lib/pedidos/types";
import { useLocale } from "@/lib/locale/locale-context";
import { COUNTRIES, type CountryCode } from "@/lib/locale/countries";
import { printEntryTicket } from "@/lib/parqueadero/print-ticket";
import { registrarEntradaParqueadero, registrarSalidaParqueadero } from "@/app/(app)/parqueadero/actions";

function formatElapsed(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hours > 0 ? `${hours} h ${mins} min` : `${mins} min`;
}

function rateVehicleIcon(rateName: string) {
  return /moto|motocicleta/i.test(rateName) ? "🏍️" : "🚗";
}

function TicketDialog({movementId,open,onOpenChange,whatsappMessage,defaultPhone="",countryCode}:{movementId:string|null;open:boolean;onOpenChange:(value:boolean)=>void;whatsappMessage?:string;defaultPhone?:string;countryCode?:CountryCode}) {
  const url=movementId?`/parqueadero/${movementId}/volante`:"";
  const[phone,setPhone]=useState(defaultPhone);
  const sendWhatsApp=()=>{if(!whatsappMessage||!countryCode)return;let digits=phone.replace(/\D/g,"").replace(/^0+/,"");const callingCode=COUNTRIES[countryCode].callingCode;if(!digits){toast.error("Escribe el número de WhatsApp");return}if(!digits.startsWith(callingCode))digits=`${callingCode}${digits}`;window.open(`https://wa.me/${digits}?text=${encodeURIComponent(whatsappMessage)}`,"_blank","noopener,noreferrer")};
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="grid h-[90vh] max-w-4xl grid-rows-[auto_1fr_auto]"><DialogHeader><DialogTitle>Comprobante de ingreso</DialogTitle><DialogDescription>Elige si deseas imprimir el volante o enviar los datos por WhatsApp.</DialogDescription></DialogHeader>{url&&<iframe id={`ticket-${movementId}`} title="Volante de ingreso" src={url} className="min-h-0 size-full rounded-md border"/>}<div className="space-y-3">{whatsappMessage&&countryCode&&<div className="rounded-lg border bg-emerald-50/50 p-3"><Label htmlFor={`whatsapp-${movementId}`}>Número de WhatsApp *</Label><div className="mt-1.5 flex gap-2"><div className="flex h-10 items-center rounded-md border bg-background px-3 text-sm text-muted-foreground">+{COUNTRIES[countryCode].callingCode}</div><Input id={`whatsapp-${movementId}`} type="tel" inputMode="tel" value={phone} onChange={event=>setPhone(event.target.value)} placeholder={COUNTRIES[countryCode].phoneExample}/><Button type="button" className="shrink-0 bg-emerald-600 hover:bg-emerald-700" onClick={sendWhatsApp}><MessageCircle/><span className="hidden sm:inline">Enviar por WhatsApp</span><span className="sm:hidden">Enviar</span></Button></div><p className="mt-1 text-xs text-muted-foreground">No es necesario guardar al cliente como contacto.</p></div>}<DialogFooter className="flex-col gap-2 sm:flex-row"><Button type="button" variant="outline" onClick={()=>{const frame=document.getElementById(`ticket-${movementId}`) as HTMLIFrameElement|null;frame?.contentWindow?.print()}}><Printer/>Imprimir</Button><Button asChild type="button" variant="outline"><a href={`${url}?download=1`}><Download/>Descargar PDF</a></Button><Button type="button" onClick={()=>onOpenChange(false)}>Cerrar</Button></DialogFooter></div></DialogContent></Dialog>
}

function MovementRow({ movement, graceMinutes }: { movement: OpenMovement; graceMinutes: number }) {
  const router = useRouter();
  const { formatCurrency } = useLocale();
  const [now, setNow] = useState(() => new Date());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketOpen,setTicketOpen]=useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(interval);
  }, []);

  const entryAt = new Date(movement.entry_at);
  const { billableMinutes, amount } = calculateParkingCharge({
    entryAt,
    exitAt: now,
    graceMinutes,
    rateType: movement.parking_rate.rate_type,
    rateAmount: movement.parking_rate.amount,
  });
  const elapsedMinutes = Math.max(0, Math.floor((now.getTime() - entryAt.getTime()) / 60000));

  const handleSalida = async () => {
    if (!paymentMethod) {
      toast.error("Selecciona un método de pago");
      return;
    }
    setSubmitting(true);
    let result;
    try {
      result = await registrarSalidaParqueadero({ movementId: movement.id, paymentMethod });
    } catch {
      setSubmitting(false);
      toast.error("No se pudo registrar la salida", { description: "Intenta de nuevo." });
      return;
    }
    setSubmitting(false);

    if (!result.success) {
      toast.error("No se pudo registrar la salida", { description: result.message });
      return;
    }

    toast.success(`Salida registrada — pedido ${result.orderNumber} por ${formatCurrency(result.amount)}`);
    setDialogOpen(false);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3">
      <div>
        <p className="text-sm font-medium">{movement.plate}</p>
        <p className="text-xs text-muted-foreground">
          {movement.parking_rate.name} · {formatElapsed(elapsedMinutes)}
          {billableMinutes === 0 ? " (dentro de la tolerancia)" : ""}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold">{formatCurrency(amount)}</span>
        <Button type="button" size="sm" variant="outline" onClick={()=>setTicketOpen(true)}><Eye /> Volante</Button>
        <TicketDialog movementId={movement.id} open={ticketOpen} onOpenChange={setTicketOpen}/>

        <Dialog open={dialogOpen} onOpenChange={(v) => { setDialogOpen(v); if (v) setPaymentMethod(""); }}>
          <DialogTrigger render={<Button type="button" size="sm" />}>Registrar salida</DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Registrar salida — {movement.plate}</DialogTitle>
              <DialogDescription>
                Total a cobrar: <strong>{formatCurrency(amount)}</strong>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1.5">
              <Label htmlFor="salidaPaymentMethod">Método de pago *</Label>
              <select
                id="salidaPaymentMethod"
                className="h-9 w-full rounded-md border bg-transparent px-2 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="">Selecciona…</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <DialogFooter>
              <Button type="button" disabled={submitting} onClick={handleSalida}>
                {submitting && <Loader2 className="size-4 animate-spin" />}
                Confirmar salida
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

export function ParqueaderoClient({
  rates,
  openMovements,
  clients,
  graceMinutes,
  printerIp,
  businessName,
  allowEntries=true,
}: {
  rates: ParkingRate[];
  openMovements: OpenMovement[];
  clients: ClientRow[];
  graceMinutes: number;
  printerIp: string | null;
  businessName: string;
  allowEntries?: boolean;
}) {
  const router = useRouter();
  const { formatCurrency, countryCode } = useLocale();
  const [plate, setPlate] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [clientDialogOpen,setClientDialogOpen]=useState(false);
  const [ticketId,setTicketId]=useState<string|null>(null);
  const [ticketMessage,setTicketMessage]=useState("");
  const [ticketPhone,setTicketPhone]=useState("");
  const [parkedSearch,setParkedSearch]=useState("");
  const filteredOpenMovements=useMemo(()=>{const query=parkedSearch.replace(/[^a-zA-Z0-9]/g,"").toUpperCase();return query?openMovements.filter(m=>m.plate.replace(/[^a-zA-Z0-9]/g,"").toUpperCase().includes(query)):openMovements},[openMovements,parkedSearch]);
  const [parkingRateId, setParkingRateId] = useState("");
  const [rateDialogOpen, setRateDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const selectedRate = rates.find((rate) => rate.id === parkingRateId);

  const handleEntrada = async () => {
    if (!plate.trim()) {
      toast.error("Ingresa la placa");
      return;
    }
    if (!parkingRateId) {
      toast.error("Selecciona una tarifa");
      return;
    }

    setSubmitting(true);
    let result;
    try {
      result = await registrarEntradaParqueadero({
        plate,
        clientId: clientId || undefined,
        parkingRateId,
      });
    } catch {
      setSubmitting(false);
      toast.error("No se pudo registrar la entrada", { description: "Intenta de nuevo." });
      return;
    }
    setSubmitting(false);

    if (!result.success) {
      toast.error("No se pudo registrar la entrada", { description: result.message });
      return;
    }

    const rate = rates.find((item) => item.id === parkingRateId);
    const entryAt = new Date(result.entryAt);
    const normalizedPlate = plate.trim().toUpperCase();
    const message = [
      `🚘 *${businessName}*`,
      "",
      "✅ *Ingreso registrado*",
      `🔖 *Placa:* ${normalizedPlate}`,
      `📅 *Fecha:* ${entryAt.toLocaleDateString("es-CO")}`,
      `🕐 *Hora de entrada:* ${entryAt.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}`,
      `🏷️ *Tarifa:* ${rate?.name ?? "Tarifa de parqueadero"}`,
      `💰 *Valor:* ${rate ? formatCurrency(rate.amount) : "Por calcular"}`,
      "",
      "Conserva este mensaje para presentarlo al retirar el vehículo.",
    ].join("\n");
    toast.success("Entrada registrada");
    setTicketId(result.movementId);
    setTicketMessage(message);
    const savedPhone=(clients.find(client=>client.id===clientId)?.phone??"").replace(/\D/g,"");
    setTicketPhone(savedPhone.replace(new RegExp(`^${COUNTRIES[countryCode].callingCode}`),""));

    if (printerIp) {
      const rateName = rate?.name ?? "";
      printEntryTicket({ printerIp, businessName, plate, rateName, entryAt: new Date(), countryCode }).catch(() => {
        toast.error("No se pudo conectar con la impresora", {
          description: "Revisa que QZ Tray esté abierto y la impresora encendida.",
        });
      });
    }

    setPlate("");
    setClientId("");
    setClientSearch("");
    setParkingRateId("");
    router.refresh();
  };

  if (rates.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todavía no hay tarifas de parqueadero activas. Ve a Servicios para agregar al menos una.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {allowEntries&&<Card>
        <CardHeader>
          <CardTitle className="text-lg">Registrar entrada</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="plate">Placa *</Label>
            <Input id="plate" className="uppercase" value={plate} onChange={(e) => setPlate(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label>Cliente <span className="text-muted-foreground">(opcional)</span></Label>
            <Button type="button" variant="outline" className="w-full justify-start font-normal" onClick={()=>setClientDialogOpen(true)}><UserRound/>{clients.find(c=>c.id===clientId)?.name??"Cliente ocasional"}</Button>
            <p className="text-xs text-muted-foreground">Solo selecciónalo si deseas guardar el ingreso en su historial.</p>
            <Dialog open={clientDialogOpen} onOpenChange={setClientDialogOpen}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Seleccionar cliente</DialogTitle><DialogDescription>Busca por nombre, celular o placa. También puedes registrar el vehículo como ocasional.</DialogDescription></DialogHeader><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input autoFocus className="pl-9" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} placeholder="Buscar cliente"/></div><div className="max-h-72 space-y-1 overflow-y-auto"><Button type="button" variant={!clientId?"secondary":"ghost"} className="w-full justify-start" onClick={()=>{setClientId("");setClientDialogOpen(false)}}>Cliente ocasional</Button>{clients.filter(c=>!clientSearch.trim()||`${c.name} ${c.phone??""} ${c.plate??""}`.toLowerCase().includes(clientSearch.toLowerCase())).map(c=><Button key={c.id} type="button" variant={clientId===c.id?"secondary":"ghost"} className="h-auto w-full justify-start py-2 text-left" onClick={()=>{setClientId(c.id);setClientDialogOpen(false)}}><span><strong className="block">{c.name}</strong><small className="text-muted-foreground">{[c.phone,c.plate].filter(Boolean).join(" · ")||"Sin celular ni placa"}</small></span></Button>)}</div></DialogContent></Dialog>
          </div>

          <div className="space-y-1.5">
            <Label>Tarifa *</Label>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full justify-start gap-3 px-3 font-normal"
              onClick={() => setRateDialogOpen(true)}
            >
              <span className="text-xl" aria-hidden>{selectedRate ? rateVehicleIcon(selectedRate.name) : "🚘"}</span>
              <span className="min-w-0 flex-1 truncate text-left">
                {selectedRate ? `${selectedRate.name} · ${formatCurrency(selectedRate.amount)}` : "Selecciona una tarifa"}
              </span>
            </Button>
            <Dialog open={rateDialogOpen} onOpenChange={setRateDialogOpen}>
              <DialogContent className="max-w-sm">
                <DialogHeader>
                  <DialogTitle>Seleccionar tarifa</DialogTitle>
                  <DialogDescription>Elige el tipo de vehículo que está ingresando.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-2">
                  {rates.map((rate) => (
                    <Button
                      key={rate.id}
                      type="button"
                      variant={parkingRateId === rate.id ? "secondary" : "outline"}
                      className="h-auto justify-start gap-3 px-4 py-3 text-left"
                      onClick={() => {
                        setParkingRateId(rate.id);
                        setRateDialogOpen(false);
                      }}
                    >
                      <span className="text-2xl" aria-hidden>{rateVehicleIcon(rate.name)}</span>
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate">{rate.name}</strong>
                        <small className="text-muted-foreground">{formatCurrency(rate.amount)}</small>
                      </span>
                    </Button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex items-end">
            <Button type="button" className="w-full" disabled={submitting} onClick={handleEntrada}>
              {submitting && <Loader2 className="size-4 animate-spin" />}
              Registrar entrada
            </Button>
          </div>
        </CardContent>
      </Card>}
      <TicketDialog key={ticketId??"empty"} movementId={ticketId} open={Boolean(ticketId)} whatsappMessage={ticketMessage} defaultPhone={ticketPhone} countryCode={countryCode} onOpenChange={open=>{if(!open){setTicketId(null);setTicketMessage("");setTicketPhone("")}}}/>

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><CardTitle className="text-lg">Vehículos estacionados</CardTitle><p className="mt-1 text-sm text-muted-foreground">{openMovements.length} vehículo{openMovements.length===1?"":"s"} dentro</p></div>
          <div className="w-full space-y-1.5 sm:max-w-sm"><Label htmlFor="parkedSearch">Buscar vehículo para registrar salida</Label><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground"/><Input id="parkedSearch" autoComplete="off" className="pl-9 uppercase" value={parkedSearch} onChange={e=>setParkedSearch(e.target.value)} placeholder="Escribe la placa"/></div></div>
        </CardHeader>
        <CardContent className="space-y-2">
          {openMovements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay vehículos estacionados en este momento.</p>
          ) : filteredOpenMovements.length===0 ? (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">No se encontró ningún vehículo estacionado con esa placa.</p>
          ) : (
            filteredOpenMovements.map((movement) => (
              <MovementRow key={movement.id} movement={movement} graceMinutes={graceMinutes} />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

