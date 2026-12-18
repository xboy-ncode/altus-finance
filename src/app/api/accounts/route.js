import { createClient } from '@/lib/supabase/server'
import { db } from '@/db'
import { accounts } from '@/db/schema'
import { eq, desc, and, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { accountCreateSchema, accountUpdateSchema, uuidSchema } from '@/lib/validations'
import { getUserEntitlements } from '@/lib/entitlements'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const userAccounts = await db.select({
      id: accounts.id,
      name: accounts.name,
      type: accounts.type,
      balance: accounts.balance,
      currency: accounts.currency,
      color: accounts.color,
    })
    .from(accounts)
    .where(eq(accounts.userId, user.id))
    .orderBy(desc(accounts.createdAt))

    const formattedAccounts = userAccounts.map(acc => ({
      ...acc,
      balance: parseFloat(acc.balance),
    }))

    return NextResponse.json(formattedAccounts)
  } catch (error) {
    console.error('Error fetching accounts:', error)
    return NextResponse.json({ error: 'Failed to fetch accounts' }, { status: 500 })
  }
}

export async function POST(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const entitlements = await getUserEntitlements(user.id)
    if (!entitlements.isPro) {
      const [{ count }] = await db
        .select({ count: sql`count(*)::int` })
        .from(accounts)
        .where(eq(accounts.userId, user.id))

      if (Number(count) >= entitlements.limits.maxAccounts) {
        return NextResponse.json(
          {
            error: `El plan Free permite hasta ${entitlements.limits.maxAccounts} cuentas. Actualiza a Altus Pro para crear cuentas ilimitadas.`,
            upgradeRequired: true,
          },
          { status: 403 }
        )
      }
    }

    const body = await request.json()
    const parsed = accountCreateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
        { status: 400 }
      )
    }

    const { name, type, balance, currency, color } = parsed.data

    const [newAccount] = await db.insert(accounts).values({
      userId: user.id,
      name,
      type,
      currency,
      balance: balance.toFixed(2),
      ...(color ? { color } : {}),
    }).returning()

    return NextResponse.json(newAccount)
  } catch (error) {
    console.error('Error creating account:', error)
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 })
  }
}

export async function PUT(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const parsed = accountUpdateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
        { status: 400 }
      )
    }

    const { id, name, type, balance, currency, color } = parsed.data

    const [updatedAccount] = await db.update(accounts)
      .set({
        name,
        type,
        currency,
        balance: balance.toFixed(2),
        ...(color ? { color } : {}),
      })
      .where(and(eq(accounts.id, id), eq(accounts.userId, user.id)))
      .returning()

    if (!updatedAccount) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    return NextResponse.json(updatedAccount)
  } catch (error) {
    console.error('Error updating account:', error)
    return NextResponse.json({ error: 'Failed to update account' }, { status: 500 })
  }
}

export async function DELETE(request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return NextResponse.json({ error: 'Invalid account ID' }, { status: 400 })
    }

    const [deleted] = await db.delete(accounts)
      .where(and(eq(accounts.id, parsedId.data), eq(accounts.userId, user.id)))
      .returning({ id: accounts.id })

    if (!deleted) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting account:', error)
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
  }
}

