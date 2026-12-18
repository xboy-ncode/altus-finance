import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getUserEntitlements } from '@/lib/entitlements'
import { createStripeCheckoutSession, isStripeConfigured } from '@/lib/stripe'

function resolveOrigin(request) {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '')
  }
  const url = new URL(request.url)
  return url.origin
}

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error: 'Stripe aún no está configurado en este entorno. Usa el pago regional o contacta a soporte.',
        stripeNotConfigured: true,
      },
      { status: 503 }
    )
  }

  try {
    const body = await request.json().catch(() => ({}))
    const cycle = body?.cycle === 'yearly' ? 'yearly' : 'monthly'
    const priceId =
      cycle === 'yearly'
        ? process.env.STRIPE_PRICE_PRO_YEARLY || process.env.STRIPE_PRICE_PRO_MONTHLY
        : process.env.STRIPE_PRICE_PRO_MONTHLY || process.env.STRIPE_PRICE_PRO_YEARLY

    if (!priceId) {
      return NextResponse.json({ error: 'Precio de Stripe no configurado' }, { status: 503 })
    }

    const entitlements = await getUserEntitlements(user.id)
    const origin = resolveOrigin(request)

    const session = await createStripeCheckoutSession({
      userId: user.id,
      email: user.email,
      priceId,
      customerId: entitlements.subscription?.providerCustomerId || null,
      successUrl: `${origin}/settings?tab=billing&checkout=success`,
      cancelUrl: `${origin}/pricing?checkout=canceled`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating Stripe checkout session:', error)
    return NextResponse.json({ error: 'No se pudo iniciar el checkout de Stripe' }, { status: 500 })
  }
}

