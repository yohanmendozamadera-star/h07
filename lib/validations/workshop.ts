import { z } from "zod";

export const receptionSchema = z.object({
  clientName: z.string().trim().min(2, "Ingresa el nombre del cliente."), phone: z.string().trim().max(30).optional(), email: z.union([z.string().trim().email("Correo inválido."), z.literal("")]).optional(),
  plate: z.string().trim().min(3, "Ingresa la placa.").max(15), make: z.string().trim().min(2, "Ingresa la marca."), model: z.string().trim().min(1, "Ingresa la línea o modelo."),
  modelYear: z.coerce.number().int().min(1900).max(2200).optional(), mileage: z.coerce.number().int().min(0).default(0),
  fuelLevel: z.enum(["reserve","quarter","half","three_quarters","full"]).optional(), customerConcern: z.string().trim().min(5, "Describe el motivo de ingreso."),
  visualCondition: z.string().trim().max(2000).optional(), promisedAt: z.string().optional(), technicianId: z.string().uuid().optional(),
});

export const quoteSchema = z.object({
  workshopOrderId: z.string().uuid(), validUntil: z.string().optional(), notes: z.string().trim().max(2000).optional(),
  items: z.array(z.object({ itemType: z.enum(["labor","part","supply","external","optional"]), description: z.string().trim().min(2), quantity: z.coerce.number().positive(), unitPrice: z.coerce.number().min(0) })).min(1, "Agrega al menos un ítem."),
});
