import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Ingresá tu teléfono o correo electrónico.').max(160),
  password: z.string().max(256).optional().default(''),
});

export const registerBusinessSchema = z.object({
  businessName: z.string().trim().min(1, 'Ingresá el nombre del comercio.').max(120),
  rubro: z.string().trim().min(1).max(60).default('Servicios'),
  city: z.string().trim().min(1).max(80).default('CABA'),
  neighborhood: z.string().trim().min(1, 'Indicá el barrio o localidad del comercio.').max(80),
  isNewBranch: z.boolean().optional().default(false),
  branchName: z.string().trim().max(80).optional().default(''),
  slug: z.string().trim().min(1).max(80),
});

export const smsPurposeSchema = z.enum(['register', 'login', 'verify-phone']);

export const smsSendSchema = z.object({
  phone: z.string().trim().min(6, 'Ingresá un número de teléfono válido.').max(30),
  purpose: smsPurposeSchema.default('register'),
});

export const smsVerifySchema = z.object({
  phone: z.string().trim().min(6, 'Ingresá un número de teléfono válido.').max(30),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Ingresá el código SMS de 6 dígitos.'),
  purpose: smsPurposeSchema.default('register'),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Ingresá tu nombre completo.').max(100),
  phone: z.string().trim().min(6, 'Ingresá un número de teléfono válido.').max(30),
  email: z.string().trim().email('Ingresá un correo electrónico válido.').max(160),
  password: z.string().min(8, 'Elegí una contraseña de al menos 8 caracteres.').max(256),
  smsProofToken: z.string().trim().min(16, 'Verificá tu teléfono por SMS antes de crear la cuenta.').max(200),
  accountType: z.enum(['Persona', 'Comercio']).optional().default('Persona'),
  businessData: registerBusinessSchema.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(256).optional().default(''),
  newPassword: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres.').max(256),
});

export const reportSchema = z.object({
  businessId: z.string().trim().min(1).max(120),
  reporterName: z.string().trim().max(80).optional(),
  reason: z.string().trim().max(120).optional(),
  detail: z.string().trim().max(600).optional(),
});

export const verificationSchema = z.object({
  businessId: z.string().trim().min(1).max(120),
  ownerName: z.string().trim().max(100).optional(),
  cuitOrDni: z.string().trim().max(32).optional(),
});

export const billingRequestSchema = z.object({
  businessId: z.string().trim().min(1).max(120),
  planName: z.string().trim().min(1).max(60),
});

export const workspaceSyncSchema = z.object({
  chats: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
  activity: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
  favorites: z.array(z.string().max(120)).max(200).optional(),
  securityNotices: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
  businesses: z.array(z.record(z.string(), z.unknown())).max(200).optional(),
});

export const socketJoinSchema = z.object({
  chatId: z.string().trim().min(1).max(120),
});

export const socketMessageSchema = z.object({
  chatId: z.string().trim().min(1).max(120),
  clientTempId: z.string().trim().min(1).max(120).optional(),
  text: z.string().trim().min(1).max(4000),
});

export const socketTypingSchema = z.object({
  chatId: z.string().trim().min(1).max(120),
  typing: z.boolean(),
});
