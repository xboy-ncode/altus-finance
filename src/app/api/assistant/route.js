import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { db } from '@/db'
import {
  accounts,
  transactions,
  categories,
  budgets,
  bills,
  sharedGoalMembers,
  aiUsageLogs,
} from '@/db/schema'
import { eq, and, gte } from 'drizzle-orm'
import { getUserEntitlements } from '@/lib/entitlements'
import { getExchangeRates } from '@/lib/rates'
import { assistantMessageSchema } from '@/lib/validations'

function fmt(n) {
  return `$${(Number(n) || 0).toFixed(2)}`
}

function buildLocalAnalyticsReply(message, ctx) {
  const q = message.toLowerCase()
  const { currentMonth, previousMonth, balances, topCategories, budgetsStatus, upcomingBills, goals } = ctx

  if (q.includes('categor') || q.includes('gasto más') || q.includes('gasto mas')) {
    if (topCategories.length === 0) {
      return 'Aún no tienes gastos categorizados este mes. Registra algunos movimientos en **Transacciones** para que pueda analizar en qué gastas más.'
    }
    const list = topCategories
      .slice(0, 5)
      .map((c, i) => `${i + 1}. **${c.name}**: ${fmt(c.amount)} (${c.sharePct.toFixed(1)}%)`)
      .join('\n')
    return `En lo que va del mes llevas **${fmt(currentMonth.expenses)}** en gastos (expresados en USD aprox.):\n\n${list}\n\nTu categoría principal es **${topCategories[0].name}**.`
  }

  if (q.includes('compar') || q.includes('anterior') || q.includes('mes pasado')) {
    const expDiff = currentMonth.expenses - previousMonth.expenses
    const incDiff = currentMonth.income - previousMonth.income
    const expTrend = expDiff > 0 ? `+${fmt(expDiff)} más` : `${fmt(Math.abs(expDiff))} menos`
    const incTrend = incDiff >= 0 ? `+${fmt(incDiff)} más` : `${fmt(Math.abs(incDiff))} menos`
    return `Comparativa **mes actual vs. mes anterior** (USD aprox.):\n\n- **Ingresos**: ${fmt(currentMonth.income)} vs. ${fmt(previousMonth.income)} (${incTrend})\n- **Gastos**: ${fmt(currentMonth.expenses)} vs. ${fmt(previousMonth.expenses)} (${expTrend})\n- **Ahorro neto**: ${fmt(currentMonth.netSavings)} vs. ${fmt(previousMonth.netSavings)}`
  }

  if (q.includes('meta') || q.includes('viaje') || q.includes('ahorr')) {
    if (goals.length === 0) {
      return `Actualmente tu tasa de ahorro del mes es **${currentMonth.savingsRate.toFixed(1)}%** (${fmt(currentMonth.netSavings)} netos). Aún no tienes metas creadas: puedes iniciar una en **Wishlists** o **Shared Planner**.`
    }
    const lines = goals
      .slice(0, 4)
      .map((g) => `- **${g.title}**: ${g.currency} ${g.saved.toFixed(2)} / ${g.target.toFixed(2)} (${g.progressPct.toFixed(1)}%)`)
      .join('\n')
    return `Así van tus metas activas:\n\n${lines}\n\nCon tu flujo neto actual del mes (${fmt(currentMonth.netSavings)}), prioriza aportar a la meta con mayor urgencia.`
  }

  if (q.includes('presupuesto') || q.includes('límite') || q.includes('limite') || q.includes('factura') || q.includes('pago')) {
    const budgetText = budgetsStatus.length
      ? budgetsStatus.map((b) => `- **${b.category}**: ${fmt(b.spent)} / ${fmt(b.limit)} (${b.pct.toFixed(0)}%)`).join('\n')
      : 'No tienes presupuestos configurados aún.'
    const billText = upcomingBills.length
      ? upcomingBills.slice(0, 4).map((b) => `- **${b.name}**: ${fmt(b.amount)} (vence ${b.dueDate})`).join('\n')
      : 'No tienes pagos pendientes registrados.'
    return `**Presupuestos del mes:**\n${budgetText}\n\n**Próximos pagos pendientes:**\n${billText}`
  }

  const topLine = topCategories[0]
    ? `Tu mayor categoría de gasto este mes es **${topCategories[0].name}** (${fmt(topCategories[0].amount)}).`
    : 'Aún no registras gastos este mes.'

  return `Aquí tienes tu resumen financiero real en vivo (USD aprox.):\n\n- **Balance total (Binance P2P)**: ${fmt(balances.totalUSDT)}\n- **Balance total (BCV)**: ${fmt(balances.totalBCV)} (incluye Bs ${balances.totalBs.toFixed(2)})\n- **Ingresos del mes**: ${fmt(currentMonth.income)}\n- **Gastos del mes**: ${fmt(currentMonth.expenses)}\n- **Flujo neto**: ${fmt(currentMonth.netSavings)} (tasa de ahorro: ${currentMonth.savingsRate.toFixed(1)}%)\n\n${topLine}`
}

async function callGemini({ systemPrompt, history, message }) {
  const apiKey = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`

  const contents = [
    ...history.map((h) => ({
      role: h.sender === 'ai' ? 'model' : 'user',
      parts: [{ text: h.text }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ]

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 800,
      },
    }),
    signal: AbortSignal.timeout(20000),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 200)}`)
  }

  const data = await res.json()
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!reply) throw new Error('Gemini returned empty response')

  return {
    reply,
    model,
    promptTokens: Number(data?.usageMetadata?.promptTokenCount ?? 0),
    completionTokens: Number(data?.usageMetadata?.candidatesTokenCount ?? 0),
  }
}

async function callOpenAI({ systemPrompt, history, message }) {
  const apiKey = process.env.OPENAI_API_KEY
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini'

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.map((h) => ({
      role: h.sender === 'ai' ? 'assistant' : 'user',
      content: h.text,
    })),
    { role: 'user', content: message },
  ]

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: 800,
    }),
    signal: AbortSignal.timeout(20000),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`OpenAI API ${res.status}: ${errText.slice(0, 200)}`)
  }

  const data = await res.json()
  const reply = data?.choices?.[0]?.message?.content
  if (!reply) throw new Error('OpenAI returned empty response')

  return {
    reply,
    model,
    promptTokens: Number(data?.usage?.prompt_tokens ?? 0),
    completionTokens: Number(data?.usage?.completion_tokens ?? 0),
  }
}

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const entitlements = await getUserEntitlements(user.id)
    return NextResponse.json({
      plan: entitlements.plan,
      label: entitlements.label,
      isPro: entitlements.isPro,
      aiUsage: entitlements.aiUsage,
      providerConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    })
  } catch (error) {
    console.error('Error in GET /api/assistant:', error)
    return NextResponse.json({ error: 'Failed to load assistant status' }, { status: 500 })
  }
}

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const parsed = assistantMessageSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Pregunta inválida' },
        { status: 400 }
      )
    }

    const entitlements = await getUserEntitlements(user.id)
    if (!entitlements.isPro || entitlements.limits.aiMonthlyQueries <= 0) {
      return NextResponse.json(
        {
          error: 'El Asistente IA es exclusivo de Altus Pro.',
          upgradeRequired: true,
        },
        { status: 403 }
      )
    }

    if (entitlements.aiUsage.remaining <= 0) {
      return NextResponse.json(
        {
          error: `Has alcanzado tu límite mensual de ${entitlements.limits.aiMonthlyQueries} consultas de IA.`,
          quotaExceeded: true,
        },
        { status: 429 }
      )
    }

    const now = new Date()
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)

    const [ratesData, userAccounts, recentTxs, userBudgets, pendingBills, memberships] = await Promise.all([
      getExchangeRates('VES'),
      db.select().from(accounts).where(eq(accounts.userId, user.id)),
      db
        .select({
          amount: transactions.amount,
          date: transactions.date,
          merchant: transactions.merchant,
          currency: accounts.currency,
          categoryId: transactions.categoryId,
          categoryName: categories.name,
          categoryType: categories.type,
        })
        .from(transactions)
        .leftJoin(accounts, eq(transactions.accountId, accounts.id))
        .leftJoin(categories, eq(transactions.categoryId, categories.id))
        .where(and(eq(transactions.userId, user.id), gte(transactions.date, previousMonthStart))),
      db
        .select({
          categoryId: budgets.categoryId,
          amount: budgets.amount,
          alertThreshold: budgets.alertThreshold,
          categoryName: categories.name,
        })
        .from(budgets)
        .innerJoin(categories, eq(budgets.categoryId, categories.id))
        .where(eq(budgets.userId, user.id)),
      db
        .select({
          name: bills.name,
          amount: bills.amount,
          dueDate: bills.dueDate,
        })
        .from(bills)
        .where(and(eq(bills.userId, user.id), eq(bills.isPaid, false))),
      db.query.sharedGoalMembers.findMany({
        where: and(eq(sharedGoalMembers.userId, user.id), eq(sharedGoalMembers.status, 'active')),
        with: {
          goal: {
            with: {
              contributions: true,
            },
          },
        },
      }),
    ])

    const bcv = ratesData.bcv
    const binance = ratesData.binance
    const normRate = binance || bcv

    let totalUSD = 0
    let totalBs = 0
    let totalUSDT = 0

    for (const acc of userAccounts) {
      const bal = parseFloat(acc.balance || 0)
      if (acc.currency === 'VES') {
        totalBs += bal
        totalUSDT += binance ? bal / binance : 0
      } else {
        totalUSD += bal
        totalUSDT += bal
      }
    }
    const totalBCV = totalUSD + (bcv ? totalBs / bcv : 0)

    const toUsd = (amount, currency) => {
      const n = parseFloat(amount)
      if (currency === 'VES' && normRate) return n / normRate
      return n
    }

    const cur = { income: 0, expenses: 0 }
    const prev = { income: 0, expenses: 0 }
    const catSpent = new Map()
    const catIdSpent = new Map()

    for (const tx of recentTxs) {
      const isTransfer =
        tx.categoryType === 'transfer' || (tx.merchant && tx.merchant.startsWith('Transferencia'))
      if (isTransfer) continue

      const txDate = new Date(tx.date)
      const raw = parseFloat(tx.amount)
      const usdVal = toUsd(tx.amount, tx.currency)

      if (txDate >= currentMonthStart) {
        if (raw > 0) cur.income += usdVal
        else if (raw < 0) {
          const absUsd = Math.abs(usdVal)
          cur.expenses += absUsd
          const cname = tx.categoryName || 'Sin categoría'
          catSpent.set(cname, (catSpent.get(cname) || 0) + absUsd)
          if (tx.categoryId) catIdSpent.set(tx.categoryId, (catIdSpent.get(tx.categoryId) || 0) + absUsd)
        }
      } else if (txDate >= previousMonthStart && txDate < currentMonthStart) {
        if (raw > 0) prev.income += usdVal
        else if (raw < 0) prev.expenses += Math.abs(usdVal)
      }
    }

    const topCategories = Array.from(catSpent.entries())
      .map(([name, amount]) => ({
        name,
        amount: Math.round(amount * 100) / 100,
        sharePct: cur.expenses > 0 ? (amount / cur.expenses) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)

    const budgetsStatus = userBudgets.map((b) => {
      const limit = parseFloat(b.amount)
      const spent = catIdSpent.get(b.categoryId) || 0
      return {
        category: b.categoryName,
        limit,
        spent: Math.round(spent * 100) / 100,
        pct: limit > 0 ? (spent / limit) * 100 : 0,
      }
    })

    const upcomingBillsFormatted = pendingBills
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 6)
      .map((b) => ({
        name: b.name,
        amount: parseFloat(b.amount),
        dueDate: new Date(b.dueDate).toLocaleDateString('es-VE'),
      }))

    const goalsSummary = memberships
      .map((m) => m.goal)
      .filter(Boolean)
      .map((g) => {
        const saved = (g.contributions || []).reduce((s, c) => s + parseFloat(c.amount || 0), 0)
        const target = parseFloat(g.targetAmount || 0)
        return {
          title: g.title,
          currency: g.currency,
          saved: Math.round(saved * 100) / 100,
          target,
          progressPct: target > 0 ? (saved / target) * 100 : 0,
        }
      })

    const currentNet = cur.income - cur.expenses
    const savingsRate = cur.income > 0 ? (currentNet / cur.income) * 100 : 0

    const financialContext = {
      rates: { bcv, binance },
      balances: {
        totalUSDT: Math.round(totalUSDT * 100) / 100,
        totalBCV: Math.round(totalBCV * 100) / 100,
        totalUSD: Math.round(totalUSD * 100) / 100,
        totalBs: Math.round(totalBs * 100) / 100,
      },
      currentMonth: {
        income: Math.round(cur.income * 100) / 100,
        expenses: Math.round(cur.expenses * 100) / 100,
        netSavings: Math.round(currentNet * 100) / 100,
        savingsRate: Math.round(savingsRate * 10) / 10,
      },
      previousMonth: {
        income: Math.round(prev.income * 100) / 100,
        expenses: Math.round(prev.expenses * 100) / 100,
        netSavings: Math.round((prev.income - prev.expenses) * 100) / 100,
      },
      topCategories: topCategories.slice(0, 6),
      budgetsStatus,
      upcomingBills: upcomingBillsFormatted,
      goals: goalsSummary.slice(0, 6),
    }

    const metrics = {
      totalBalanceUSDT: financialContext.balances.totalUSDT,
      totalIncome: financialContext.currentMonth.income,
      totalExpenses: financialContext.currentMonth.expenses,
      savingsRate: financialContext.currentMonth.savingsRate,
      topCategory: topCategories[0] || null,
    }

    const hasProvider = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)

    if (!hasProvider) {
      const reply = buildLocalAnalyticsReply(parsed.data.message, financialContext)
      return NextResponse.json({
        reply,
        mode: 'local-analytics',
        metrics,
        aiUsage: entitlements.aiUsage,
      })
    }

    const systemPrompt = [
      'Eres Altus AI, un asesor financiero personal claro, práctico y conciso.',
      'Responde en el mismo idioma del usuario (español por defecto).',
      'Usa ÚNICAMENTE los datos reales del siguiente JSON financiero del usuario. Nunca inventes números ni saldos.',
      'Si faltan datos para responder algo específico, indícalo con honestidad y sugiere qué registrar.',
      `Datos financieros en vivo (USD aprox. con tasa Binance/BCV): ${JSON.stringify(financialContext)}`,
    ].join('\n\n')

    const llmResult = process.env.GEMINI_API_KEY
      ? await callGemini({
          systemPrompt,
          history: parsed.data.history,
          message: parsed.data.message,
        })
      : await callOpenAI({
          systemPrompt,
          history: parsed.data.history,
          message: parsed.data.message,
        })

    await db.insert(aiUsageLogs).values({
      userId: user.id,
      model: llmResult.model,
      promptTokens: llmResult.promptTokens,
      completionTokens: llmResult.completionTokens,
    })

    const nextUsed = entitlements.aiUsage.used + 1
    const nextLimit = entitlements.aiUsage.limit
    const nextRemaining = Math.max(0, nextLimit - nextUsed)

    return NextResponse.json({
      reply: llmResult.reply,
      mode: 'ai',
      metrics,
      aiUsage: {
        used: nextUsed,
        limit: nextLimit,
        remaining: nextRemaining,
      },
    })
  } catch (error) {
    console.error('Error in POST /api/assistant:', error)
    return NextResponse.json(
      { error: 'Ocurrió un error al consultar el asistente. Intenta de nuevo.' },
      { status: 500 }
    )
  }
}

