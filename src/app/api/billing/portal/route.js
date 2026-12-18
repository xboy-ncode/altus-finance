import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getUserEntitlements } from '@/lib/entitlements'
import { createStripePortalSession } from '@/lib/stripe'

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

  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Stripe no está configurado' }, { status: 503 })
  }

  try {
    const entitlements = await getUserEntitlements(user.id)
    const customerId = entitlements.subscription?.providerCustomerId
    if (!customerId) {
      return NextResponse.json(
        { error: 'No tienes una suscripción activa gestionada por Stripe.' },
        { status: 400 }
      )
    }

    const origin = resolveOrigin(request)
    const session = await createStripePortalSession({
      customerId,
      returnUrl: `${origin}/settings?tab=billing`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Error creating Stripe portal session:', error)
    return NextResponse.json({ error: 'No se pudo abrir el portal de facturación' }, { status: 500 })
  }
}

