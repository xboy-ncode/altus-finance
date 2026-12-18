import { z } from 'zod'

export const uuidSchema = z.string().uuid('ID inválido')

const numericInput = z.coerce.number().finite('Valor numérico inválido')

export const accountCreateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'El nombre es demasiado largo'),
  type: z.enum(['cash', 'bank', 'credit', 'investment', 'savings']).default('bank'),
  currency: z.enum(['USD', 'VES', 'EUR', 'MXN', 'USDT']).default('USD'),
  balance: numericInput.default(0),
  color: z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Color inválido').optional(),
})

export const accountUpdateSchema = accountCreateSchema.extend({
  id: uuidSchema,
})

export const transactionCreateSchema = z.object({
  description: z.string().trim().min(1, 'La descripción es obligatoria').max(255),
  amount: numericInput.refine((v) => v !== 0, 'El monto no puede ser 0'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Fecha inválida'),
  accountId: uuidSchema,
  categoryId: uuidSchema.optional().nullable(),
  merchant: z.string().trim().max(120).optional().nullable(),
  isRecurring: z.boolean().optional(),
})

export const transactionUpdateSchema = transactionCreateSchema

export const transferCreateSchema = z
  .object({
    description: z.string().trim().min(1, 'La descripción es obligatoria').max(255),
    fromAmount: numericInput.positive('El monto enviado debe ser positivo'),
    toAmount: numericInput.positive('El monto recibido debe ser positivo'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Fecha inválida'),
    fromAccountId: uuidSchema,
    toAccountId: uuidSchema,
    categoryId: uuidSchema.optional().nullable(),
  })
  .refine((d) => d.fromAccountId !== d.toAccountId, {
    message: 'La cuenta origen y destino deben ser distintas',
  })

export const wishlistCreateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  target: numericInput.positive('El monto objetivo debe ser mayor a 0'),
  current: numericInput.min(0, 'El monto actual no puede ser negativo').optional(),
  type: z.enum(['travel', 'property', 'product', 'event', 'custom']).default('custom'),
})

export const wishlistUpdateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  target: numericInput.positive('El monto objetivo debe ser mayor a 0'),
  current: numericInput.min(0, 'El monto actual no puede ser negativo').optional(),
  type: z.enum(['travel', 'property', 'product', 'event', 'custom']).optional(),
})

export const sharedGoalCreateSchema = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio').max(120),
  description: z.string().trim().max(500).optional().nullable(),
  type: z.enum(['travel', 'property', 'product', 'event', 'custom']).default('custom'),
  targetAmount: numericInput.positive('El monto objetivo debe ser mayor a 0'),
  currency: z.enum(['USD', 'VES', 'EUR', 'MXN', 'USDT']).default('USD'),
  targetDate: z.string().optional().nullable(),
})

export const joinCodeSchema = z
  .string()
  .trim()
  .min(4, 'El código es demasiado corto')
  .max(20, 'El código es demasiado largo')
  .transform((s) => s.toUpperCase())

export const contributionSchema = z.object({
  goalId: uuidSchema,
  amount: numericInput.positive('El monto debe ser mayor a 0'),
  note: z.string().trim().max(300).optional().default(''),
  accountId: uuidSchema.optional().nullable().or(z.literal('')),
  exchangeRate: numericInput.positive('La tasa de cambio debe ser positiva').default(1),
})

export const travelExpenseCreateSchema = z.object({
  goalId: uuidSchema,
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  amount: numericInput.positive('El monto debe ser mayor a 0'),
  category: z.string().trim().min(1).max(60).default('Otros'),
  color: z.string().trim().max(30).default('#8884d8'),
  priority: z.coerce.number().int().min(1).max(5).default(1),
})

export const travelExpenseUpdateSchema = travelExpenseCreateSchema

export const billCreateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  amount: numericInput.positive('El monto debe ser mayor a 0'),
  dueDate: z
    .string()
    .min(1, 'La fecha de vencimiento es obligatoria')
    .refine((v) => !isNaN(Date.parse(v)), 'Fecha de vencimiento inválida'),
  iconType: z.string().trim().max(30).optional().default('file'),
})

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  avatarUrl: z.string().trim().max(500).optional().nullable(),
  avatarType: z.enum(['url', 'icon']).optional(),
  currency: z.enum(['USD', 'VES', 'EUR', 'MXN', 'USDT']).optional(),
})

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(60),
  type: z.enum(['income', 'expense', 'transfer']).default('expense'),
  icon: z.string().trim().min(1).max(40).default('tag'),
  color: z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Color inválido').default('#10b981'),
})

export const categoryUpdateSchema = categoryCreateSchema

export const feedbackCreateSchema = z.object({
  type: z.enum(['feature', 'bug', 'general']).default('general'),
  rating: z.coerce.number().int().min(0).max(5).default(0),
  subject: z.string().trim().min(1, 'El asunto es obligatorio').max(150),
  message: z.string().trim().min(1, 'El mensaje es obligatorio').max(2000),
})

export const goalNoteCreateSchema = z.object({
  goalId: uuidSchema,
  content: z.string().trim().min(1, 'La nota no puede estar vacía').max(1000),
})

export const goalMediaCreateSchema = z.object({
  goalId: uuidSchema,
  storagePath: z.string().trim().min(1).max(500),
  caption: z.string().trim().max(240).optional().default(''),
})

export const budgetUpsertSchema = z.object({
  categoryId: uuidSchema,
  amount: numericInput.positive('El límite debe ser mayor a 0'),
  alertThreshold: z.coerce.number().int().min(50).max(100).default(80),
})

export const assistantMessageSchema = z.object({
  message: z.string().trim().min(1, 'Escribe una pregunta').max(1500),
  history: z
    .array(
      z.object({
        sender: z.enum(['user', 'ai']),
        text: z.string().max(3000),
      })
    )
    .max(10)
    .optional()
    .default([]),
})

export const paymentRequestCreateSchema = z.object({
  method: z.enum(['pago_movil', 'binance_pay']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
  referenceCode: z.string().trim().min(4, 'Ingresa el número de referencia').max(80),
  payerInfo: z.string().trim().min(3, 'Ingresa tus datos de pago').max(160),
})

