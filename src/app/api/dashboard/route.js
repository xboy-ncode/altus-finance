import { createClient } from '@/lib/supabase/server'
import { db } from '@/db'
import { accounts, transactions, categories, bills } from '@/db/schema'
import { eq, and, gte, lte, or, isNull, desc } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { getExchangeRates } from '@/lib/rates'

export async function GET(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const period = searchParams.get('period') || 'this-month'

  const now = new Date()
  let startDate, endDate

  if (period === 'this-year') {
    startDate = new Date(now.getFullYear(), 0, 1)
    endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59)
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  }

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const queryStartDate = startDate < sixMonthsAgo ? startDate : sixMonthsAgo

  try {
    const [
      ratesData,
      userAccounts,
      rangeTransactions,
      recentTransactions,
      userCategories,
      upcomingBills,
    ] = await Promise.all([
      getExchangeRates('VES'),
      db.select().from(accounts).where(eq(accounts.userId, user.id)),
      db
        .select({
          id: transactions.id,
          amount: transactions.amount,
          date: transactions.date,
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
            gte(transactions.date, queryStartDate),
            lte(transactions.date, endDate)
          )
        ),
      db
        .select({
          id: transactions.id,
          amount: transactions.amount,
          date: transactions.date,
          description: transactions.description,
          categoryId: transactions.categoryId,
          currency: accounts.currency,
        })
        .from(transactions)
        .leftJoin(accounts, eq(transactions.accountId, accounts.id))
        .where(eq(transactions.userId, user.id))
        .orderBy(desc(transactions.date))
        .limit(10),
      db
        .select()
        .from(categories)
        .where(or(eq(categories.userId, user.id), isNull(categories.userId))),
      db
        .select()
        .from(bills)
        .where(eq(bills.userId, user.id))
        .orderBy(bills.dueDate),
    ])

    const bcvRate = ratesData.bcv
    const binanceRate = ratesData.binance

    let totalBalanceUSDT = 0
    let totalBs = 0
    let totalUSD = 0

    for (const acc of userAccounts) {
      const bal = parseFloat(acc.balance || 0)
      if (acc.currency === 'VES') {
        totalBs += bal
        totalBalanceUSDT += binanceRate ? bal / binanceRate : 0
      } else {
        totalUSD += bal
        totalBalanceUSDT += bal
      }
    }

    const totalBalanceBCV = totalUSD + (bcvRate ? totalBs / bcvRate : 0)

    const getNormalizedAmount = (amount, currency) => {
      const num = parseFloat(amount)
      if (currency === 'VES' && binanceRate) return num / binanceRate
      return num
    }

    const isTransfer = (t) =>
      t.categoryType === 'transfer' || (t.merchant && t.merchant.startsWith('Transferencia'))

    const categoryMap = new Map(userCategories.map((c) => [c.id, c]))

    // Single pass for period totals, category aggregation, and 6-month buckets
    let totalIncome = 0
    let totalExpenses = 0
    const categoryTotals = new Map()
    const monthlyBuckets = new Map()

    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const bucketKey = `${mStart.getFullYear()}-${mStart.getMonth()}`
      monthlyBuckets.set(bucketKey, {
        month: mStart.toLocaleString('es', { month: 'short' }),
        income: 0,
        expenses: 0,
      })
    }

    for (const tx of rangeTransactions) {
      if (isTransfer(tx)) continue

      const txDate = new Date(tx.date)
      const rawAmount = parseFloat(tx.amount)
      const normalized = getNormalizedAmount(tx.amount, tx.currency)

      if (txDate >= startDate && txDate <= endDate) {
        if (rawAmount > 0) {
          totalIncome += normalized
        } else if (rawAmount < 0) {
          const absNorm = Math.abs(normalized)
          totalExpenses += absNorm
          if (tx.categoryId && categoryMap.has(tx.categoryId)) {
            categoryTotals.set(
              tx.categoryId,
              (categoryTotals.get(tx.categoryId) || 0) + absNorm
            )
          }
        }
      }

      if (txDate >= sixMonthsAgo) {
        const bucketKey = `${txDate.getFullYear()}-${txDate.getMonth()}`
        const bucket = monthlyBuckets.get(bucketKey)
        if (bucket) {
          if (rawAmount > 0) bucket.income += normalized
          else if (rawAmount < 0) bucket.expenses += Math.abs(normalized)
        }
      }
    }

    const recentTxWithCategory = recentTransactions.map((tx) => {
      const cat = tx.categoryId ? categoryMap.get(tx.categoryId) : undefined
      return {
        ...tx,
        category: cat ? cat.name : 'Sin categoría',
        type: cat ? cat.type : parseFloat(tx.amount) > 0 ? 'income' : 'expense',
      }
    })

    const expensesByCategory = []
    for (const [catId, value] of categoryTotals.entries()) {
      const cat = categoryMap.get(catId)
      if (cat && value > 0) {
        expensesByCategory.push({ name: cat.name, value, icon: cat.icon })
      }
    }

    const monthlyBalance = Array.from(monthlyBuckets.values()).map((b) => ({
      month: b.month,
      income: b.income,
      expenses: b.expenses,
      balance: b.income - b.expenses,
    }))

    return NextResponse.json({
      overview: {
        totalBalance: totalBalanceUSDT,
        totalBalanceBCV,
        totalBs,
        totalUSD,
        rates: { bcv: bcvRate, binance: binanceRate },
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        accountCount: userAccounts.length,
      },
      recentTransactions: recentTxWithCategory,
      expensesByCategory,
      monthlyBalance,
      upcomingBills,
    })
  } catch (error) {
    console.error('Error en /api/dashboard:', error)
    return NextResponse.json({ error: 'Failed to fetch data' }, { status: 500 })
  }
}
