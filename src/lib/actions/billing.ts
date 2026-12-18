'use server'

import { db } from '@/db'
import { paymentRequests } from '@/db/schema'
import { createClient } from '@/lib/supabase/server'
import { eq, desc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { getUserEntitlements } from '@/lib/entitlements'
import { getExchangeRates } from '@/lib/rates'
import { isStripeConfigured } from '@/lib/stripe'
import { paymentRequestCreateSchema } from '@/lib/validations'

export const PRICING_TIERS = {
  global: {
    monthly: 5.99,
    yearly: 57.5,
  },
  ve: {
    monthly: 2.99,
    yearly: 29.9,
  },
}

export async function getBillingSummary() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [entitlements, requests, rates] = await Promise.all([
    getUserEntitlements(user.id),
    db
      .select()
      .from(paymentRequests)
      .where(eq(paymentRequests.userId, user.id))
      .orderBy(desc(paymentRequests.createdAt))
      .limit(20),
    getExchangeRates('VES'),
  ])

  return {
    entitlements,
    paymentRequests: requests,
    stripeConfigured: isStripeConfigured(),
    rates,
    pricing: PRICING_TIERS,
  }
}

export async function submitRegionalPaymentRequest(data: {
  method: 'pago_movil' | 'binance_pay'
  billingCycle: 'monthly' | 'yearly'
  referenceCode: string
  payerInfo: string
}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para reportar un pago.' }
    }

    const parsed = paymentRequestCreateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data
    const amountUsd =
      input.billingCycle === 'yearly' ? PRICING_TIERS.ve.yearly : PRICING_TIERS.ve.monthly

    let amountVes: string | null = null
    if (input.method === 'pago_movil') {
      const rates = await getExchangeRates('VES')
      const rate = rates.bcv || rates.binance
      if (rate && rate > 0) {
        amountVes = (amountUsd * rate).toFixed(2)
      }
    }

    const [created] = await db
      .insert(paymentRequests)
      .values({
        userId: user.id,
        method: input.method,
        billingCycle: input.billingCycle,
        amountUsd: amountUsd.toFixed(2),
        amountVes,
        referenceCode: input.referenceCode,
        payerInfo: input.payerInfo,
        status: 'pending',
      })
      .returning()

    revalidatePath('/settings')
    return { success: true, request: created }
  } catch (error) {
    console.error('Error submitting payment request:', error)
    return { success: false, error: 'No se pudo registrar tu reporte de pago.' }
  }
}

