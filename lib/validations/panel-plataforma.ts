import { z } from "zod";

export const bannerFormSchema = z.object({
  message: z.string().trim().min(1, "El mensaje es obligatorio"),
  imageUrl: z.string().trim().optional(),
  isActive: z.boolean(),
});

export type BannerFormValues = z.input<typeof bannerFormSchema>;

export const paymentLinkFormSchema = z.object({
  empresaId: z.string().uuid().optional().or(z.literal("")),
  label: z.string().trim().min(1, "El nombre es obligatorio"),
  url: z.string().trim().min(1, "La URL es obligatoria").url("URL inválida"),
  amount: z.coerce.number().min(0).optional(),
});

export type PaymentLinkFormValues = z.input<typeof paymentLinkFormSchema>;

export const platformConfigSchema = z.object({
  whatsappNotificationsEnabled: z.boolean(),
});

export type PlatformConfigValues = z.input<typeof platformConfigSchema>;

// Solo dígitos: indicativo de país + número, sin "+", espacios ni guiones
// (formato que exige el link wa.me).
export const supportWhatsappSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\d{8,15}$/, "Solo dígitos, con indicativo de país, sin +, espacios ni guiones"),
});

export type SupportWhatsappValues = z.input<typeof supportWhatsappSchema>;

export const platformSetPlanSchema = z.object({
  empresaId: z.string().uuid(),
  planCode: z.enum(["free", "h7"]),
  addonEnabled: z.boolean(),
  customPriceCop:z.coerce.number().min(0).nullable().optional(),
});

export type PlatformSetPlanValues = z.input<typeof platformSetPlanSchema>;
