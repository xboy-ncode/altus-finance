import crypto from 'crypto'

const STRIPE_API_BASE = 'https://api.stripe.com/v1'

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      (process.env.STRIPE_PRICE_PRO_MONTHLY || process.env.STRIPE_PRICE_PRO_YEARLY)
  )
}

async function stripeRequest(endpoint: string, params: URLSearchParams) {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured')
  }

  const res = await fetch(`${STRIPE_API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
    signal: AbortSignal.timeout(15000),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data?.error?.message || `Stripe API error (${res.status})`)
  }
  return data
}

export async function createStripeCheckoutSession(options: {
  userId: string
  email?: string | null
  priceId: string
  successUrl: string
  cancelUrl: string
  customerId?: string | null
}) {
  const params = new URLSearchParams({
    mode: 'subscription',
    success_url: options.successUrl,
    cancel_url: options.cancelUrl,
    'line_items[0][price]': options.priceId,
    'line_items[0][quantity]': '1',
    client_reference_id: options.userId,
    'metadata[userId]': options.userId,
    'subscription_data[metadata][userId]': options.userId,
    allow_promotion_codes: 'true',
  })

  if (options.customerId) {
    params.set('customer', options.customerId)
  } else if (options.email) {
    params.set('customer_email', options.email)
  }

  return await stripeRequest('/checkout/sessions', params)
}

export async function createStripePortalSession(options: {
  customerId: string
  returnUrl: string
}) {
  const params = new URLSearchParams({
    customer: options.customerId,
    return_url: options.returnUrl,
  })
  return await stripeRequest('/billing_portal/sessions', params)
}

export function verifyStripeWebhook(rawBody: string, sigHeader: string | null, secret: string): boolean {
  if (!sigHeader || !secret) return false

  const parts = sigHeader.split(',').reduce<Record<string, string[]>>((acc, part) => {
    const [k, v] = part.split('=')
    if (k && v) {
      if (!acc[k]) acc[k] = []
      acc[k].push(v)
    }
    return acc
  }, {})

  const timestamp = parts['t']?.[0]
  const signatures = parts['v1'] || []
  if (!timestamp || signatures.length === 0) return false

  const tsNum = Number(timestamp)
  if (!Number.isFinite(tsNum)) return false

  // Reject events older/newer than 5 minutes
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum)
  if (ageSeconds > 300) return false

  const payload = `${timestamp}.${rawBody}`
  const expected = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex')
  const expectedBuf = Buffer.from(expected, 'hex')

  return signatures.some((sig) => {
    try {
      const sigBuf = Buffer.from(sig, 'hex')
      return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)
    } catch {
      return false
    }
  })
}

