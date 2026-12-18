import { NextResponse } from 'next/server'
import { db } from '@/db'
import { subscriptions } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { verifyStripeWebhook } from '@/lib/stripe'

export async function POST(request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 503 })
  }

  const rawBody = await request.text()
  const sigHeader = request.headers.get('stripe-signature')

  if (!verifyStripeWebhook(rawBody, sigHeader, secret)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
  }

  try {
    const event = JSON.parse(rawBody)
    const obj = event?.data?.object

    switch (event?.type) {
      case 'checkout.session.completed': {
        const userId = obj?.metadata?.userId || obj?.client_reference_id
        if (!userId) break

        const customerId = typeof obj.customer === 'string' ? obj.customer : null
        const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : null

        const existing = await db
          .select({ id: subscriptions.id })
          .from(subscriptions)
          .where(eq(subscriptions.userId, userId))
          .limit(1)

        if (existing[0]) {
          await db
            .update(subscriptions)
            .set({
              status: 'active',
              plan: 'pro',
              provider: 'stripe',
              providerCustomerId: customerId,
              providerSubscriptionId: subscriptionId,
              updatedAt: new Date(),
            })
            .where(eq(subscriptions.id, existing[0].id))
        } else {
          await db.insert(subscriptions).values({
            userId,
            status: 'active',
            plan: 'pro',
            provider: 'stripe',
            providerCustomerId: customerId,
            providerSubscriptionId: subscriptionId,
          })
        }
        break
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscriptionId = obj?.id
        if (!subscriptionId) break

        const status = event.type === 'customer.subscription.deleted' ? 'canceled' : String(obj.status || 'canceled')
        const periodEnd = obj.current_period_end ? new Date(obj.current_period_end * 1000) : null
        const priceId = obj.items?.data?.[0]?.price?.id || null

        await db
          .update(subscriptions)
          .set({
            status,
            plan: status === 'active' ? 'pro' : 'free',
            priceId,
            currentPeriodEnd: periodEnd,
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.providerSubscriptionId, subscriptionId))
        break
      }

      case 'invoice.payment_failed': {
        const subscriptionId = typeof obj?.subscription === 'string' ? obj.subscription : null
        if (!subscriptionId) break

        await db
          .update(subscriptions)
          .set({
            status: 'past_due',
            updatedAt: new Date(),
          })
          .where(eq(subscriptions.providerSubscriptionId, subscriptionId))
        break
      }

      default:
        break
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Error processing Stripe webhook:', error)
    return NextResponse.json({ error: 'Webhook handler error' }, { status: 500 })
  }
}

