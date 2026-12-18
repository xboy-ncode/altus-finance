import { createClient } from '@/lib/supabase/server'
import { db } from '@/db'
import { budgets, categories, transactions, accounts } from '@/db/schema'
import { eq, and, or, isNull, gte, lte } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getExchangeRates } from '@/lib/rates'

function parseMonthRange(monthParam) {
  const now = new Date()
  let year = now.getFullYear()
  let monthIndex = now.getMonth()

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split('-').map(Number)
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      year = y
      monthIndex = m - 1
    }
  }

  const startDate = new Date(year, monthIndex, 1, 0, 0, 0, 0)
  const endDate = new Date(year, monthIndex + 1, 0, 23, 59, 59, 999)
  const normalizedMonth = `${year}-${String(monthIndex + 1).padStart(2, '0')}`
  return { startDate, endDate, normalizedMonth }
}

export async function GET(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const { startDate, endDate, normalizedMonth } = parseMonthRange(searchParams.get('month'))

  try {
    const [ratesData, userBudgets, expenseCategories, monthTransactions] = await Promise.all([
      getExchangeRates('VES'),
      db
        .select({
          id: budgets.id,
          categoryId: budgets.categoryId,
          amount: budgets.amount,
          alertThreshold: budgets.alertThreshold,
          categoryName: categories.name,
          categoryIcon: categories.icon,
          categoryColor: categories.color,
        })
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .where(eq(budgets.userId, user.id)),
      db
        .select({
          id: categories.id,
          name: categories.name,
          icon: categories.icon,
          color: categories.color,
        })
        .from(categories)
        .where(
          and(
            eq(categories.type, 'expense'),
            or(eq(categories.userId, user.id), isNull(categories.userId))
          )
        ),
      db
        .select({
          amount: transactions.amount,
          categoryId: transactions.categoryId,
          categoryType: categories.type,
          currency: accounts.currency,
          merchant: transactions.merchant,
        })
        .from(transactions)
        .leftJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(
          and(
            eq(transactions.userId, user.id),
            gte(transactions.date, startDate),
            lte(transactions.date, endDate)
          )
        ),
    ])

    const rateUsed = ratesData.binance || ratesData.bcv || null

    const spentByCategory = new Map()
    for (const tx of monthTransactions) {
      const isTransfer =
        tx.categoryType === 'transfer' || (tx.merchant && tx.merchant.startsWith('Transferencia'))
      if (isTransfer || !tx.categoryId) continue

      const raw = parseFloat(tx.amount)
      if (!(raw < 0)) continue

      const normalizedUsd =
        tx.currency === 'VES' && rateUsed ? Math.abs(raw) / rateUsed : Math.abs(raw)

      spentByCategory.set(
        tx.categoryId,
        (spentByCategory.get(tx.categoryId) || 0) + normalizedUsd
      )
    }

    let totalBudgeted = 0
    let totalSpent = 0
    let overBudgetCount = 0
    let warningCount = 0

    const formattedBudgets = userBudgets.map((b) => {
      const limit = parseFloat(b.amount)
      const spent = Math.round((spentByCategory.get(b.categoryId) || 0) * 100) / 100
      const percentage = limit > 0 ? (spent / limit) * 100 : 0
      const remaining = Math.round((limit - spent) * 100) / 100

      let status = 'ok'
      if (percentage >= 100) {
        status = 'exceeded'
        overBudgetCount += 1
      } else if (percentage >= b.alertThreshold) {
        status = 'warning'
        warningCount += 1
      }

      totalBudgeted += limit
      totalSpent += spent

      return {
        id: b.id,
        categoryId: b.categoryId,
        categoryName: b.categoryName,
        categoryIcon: b.categoryIcon,
        categoryColor: b.categoryColor,
        amount: limit,
        alertThreshold: b.alertThreshold,
        spent,
        remaining,
        percentage: Math.round(percentage * 10) / 10,
        status,
      }
    })

    return NextResponse.json({
      month: normalizedMonth,
      rateUsed,
      summary: {
        totalBudgeted: Math.round(totalBudgeted * 100) / 100,
        totalSpent: Math.round(totalSpent * 100) / 100,
        totalRemaining: Math.round((totalBudgeted - totalSpent) * 100) / 100,
        overBudgetCount,
        warningCount,
      },
      budgets: formattedBudgets,
      expenseCategories,
    })
  } catch (error) {
    console.error('Error in /api/budgets:', error)
    return NextResponse.json({ error: 'Failed to load budgets' }, { status: 500 })
  }
}

