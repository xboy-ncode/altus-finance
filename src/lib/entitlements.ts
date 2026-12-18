import { db } from '@/db'
import { subscriptions, aiUsageLogs } from '@/db/schema'
import { eq, and, gte, desc, sql } from 'drizzle-orm'

export type PlanKey = 'free' | 'pro' | 'pro_beta'

export interface PlanLimits {
  label: string
  isPro: boolean
  sharedPlannerEnabled: boolean
  aiMonthlyQueries: number
  maxAccounts: number
}

export const PLAN_LIMITS: Record<PlanKey, PlanLimits> = {
  free: {
    label: 'Free',
    isPro: false,
    sharedPlannerEnabled: false,
    aiMonthlyQueries: 0,
    maxAccounts: 5,
  },
  pro: {
    label: 'Pro',
    isPro: true,
    sharedPlannerEnabled: true,
    aiMonthlyQueries: 100,
    maxAccounts: Infinity,
  },
  pro_beta: {
    label: 'Pro Beta',
    isPro: true,
    sharedPlannerEnabled: true,
    aiMonthlyQueries: 100,
    maxAccounts: Infinity,
  },
}

export interface UserEntitlements {
  plan: PlanKey
  label: string
  isPro: boolean
  limits: PlanLimits
  subscription: {
    id: string
    status: string
    plan: string
    provider: string
    providerCustomerId: string | null
    providerSubscriptionId: string | null
    priceId: string | null
    currentPeriodEnd: Date | null
  } | null
  aiUsage: {
    used: number
    limit: number
    remaining: number
  }
}

export async function getUserEntitlements(userId: string): Promise<UserEntitlements> {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)

  const [subRows, usageRows] = await Promise.all([
    db
      .select({
        id: subscriptions.id,
        status: subscriptions.status,
        plan: subscriptions.plan,
        provider: subscriptions.provider,
        providerCustomerId: subscriptions.providerCustomerId,
        providerSubscriptionId: subscriptions.providerSubscriptionId,
        priceId: subscriptions.priceId,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
      })
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1),
    db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(aiUsageLogs)
      .where(and(eq(aiUsageLogs.userId, userId), gte(aiUsageLogs.createdAt, monthStart))),
  ])

  const sub = subRows[0] ?? null
  const isPeriodValid = !sub?.currentPeriodEnd || new Date(sub.currentPeriodEnd) > now

  let activePlan: PlanKey = 'free'
  if (sub && sub.status === 'active' && isPeriodValid) {
    if (sub.plan === 'pro_beta' || sub.priceId === 'pro_beta') {
      activePlan = 'pro_beta'
    } else if (sub.plan === 'pro' || sub.priceId) {
      activePlan = 'pro'
    }
  }

  const limits = PLAN_LIMITS[activePlan]
  const used = Number(usageRows[0]?.count ?? 0)
  const limit = limits.aiMonthlyQueries
  const remaining = Math.max(0, limit - used)

  return {
    plan: activePlan,
    label: limits.label,
    isPro: limits.isPro,
    limits,
    subscription: sub,
    aiUsage: {
      used,
      limit,
      remaining,
    },
  }
}

