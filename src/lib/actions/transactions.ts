'use server'

import { db } from '@/db'
import { transactions, accounts, categories } from '@/db/schema'
import { eq, and, or, isNull, sql } from 'drizzle-orm'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import {
  transactionCreateSchema,
  transactionUpdateSchema,
  transferCreateSchema,
  uuidSchema,
} from '@/lib/validations'

export async function createTransaction(formData: {
  description: string
  amount: number
  date: string
  accountId: string
  categoryId?: string
  merchant?: string
  isRecurring?: boolean
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const parsed = transactionCreateSchema.safeParse({
    ...formData,
    categoryId: formData.categoryId || null,
    merchant: formData.merchant || null,
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
  }

  const data = parsed.data

  try {
    const result = await db.transaction(async (tx) => {
      const [account] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))

      if (!account) {
        throw new Error('Cuenta no encontrada o no autorizada')
      }

      if (data.categoryId) {
        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.id, data.categoryId),
              or(eq(categories.userId, user.id), isNull(categories.userId))
            )
          )

        if (!category) {
          throw new Error('Categoría no válida')
        }
      }

      const amountStr = data.amount.toFixed(2)

      const [newTx] = await tx
        .insert(transactions)
        .values({
          userId: user.id,
          description: data.description,
          amount: amountStr,
          date: new Date(data.date + 'T12:00:00Z'),
          accountId: data.accountId,
          categoryId: data.categoryId ?? null,
          merchant: data.merchant ?? null,
          isRecurring: data.isRecurring ?? false,
        })
        .returning()

      await tx
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} + ${amountStr}::numeric`,
        })
        .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))

      return newTx
    })

    revalidatePath('/transactions')
    revalidatePath('/dashboard')
    revalidatePath('/accounts')

    return { success: true, data: result }
  } catch (error: any) {
    console.error('Error creating transaction:', error)
    return { success: false, error: error?.message || 'Failed to create transaction' }
  }
}

export async function deleteTransaction(txId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const parsedId = uuidSchema.safeParse(txId)
  if (!parsedId.success) {
    return { success: false, error: 'ID de transacción inválido' }
  }

  try {
    await db.transaction(async (tx) => {
      const [deletedTx] = await tx
        .delete(transactions)
        .where(and(eq(transactions.id, parsedId.data), eq(transactions.userId, user.id)))
        .returning()

      if (!deletedTx) {
        throw new Error('Transacción no encontrada o no autorizada')
      }

      await tx
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} - ${deletedTx.amount}::numeric`,
        })
        .where(and(eq(accounts.id, deletedTx.accountId), eq(accounts.userId, user.id)))
    })

    revalidatePath('/transactions')
    revalidatePath('/dashboard')
    revalidatePath('/accounts')

    return { success: true }
  } catch (error: any) {
    console.error('Error deleting transaction:', error)
    return { success: false, error: error?.message || 'Failed to delete transaction' }
  }
}

export async function updateTransaction(
  txId: string,
  formData: {
    description: string
    amount: number
    date: string
    accountId: string
    categoryId?: string
    merchant?: string
    isRecurring?: boolean
  }
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const parsedId = uuidSchema.safeParse(txId)
  if (!parsedId.success) {
    return { success: false, error: 'ID de transacción inválido' }
  }

  const parsed = transactionUpdateSchema.safeParse({
    ...formData,
    categoryId: formData.categoryId || null,
    merchant: formData.merchant || null,
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
  }

  const data = parsed.data

  try {
    await db.transaction(async (tx) => {
      const [existingTx] = await tx
        .select()
        .from(transactions)
        .where(and(eq(transactions.id, parsedId.data), eq(transactions.userId, user.id)))

      if (!existingTx) {
        throw new Error('Transacción no encontrada o no autorizada')
      }

      const [targetAccount] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))

      if (!targetAccount) {
        throw new Error('Cuenta no encontrada o no autorizada')
      }

      if (data.categoryId) {
        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.id, data.categoryId),
              or(eq(categories.userId, user.id), isNull(categories.userId))
            )
          )

        if (!category) {
          throw new Error('Categoría no válida')
        }
      }

      const newAmountStr = data.amount.toFixed(2)

      await tx
        .update(transactions)
        .set({
          description: data.description,
          amount: newAmountStr,
          date: new Date(data.date + 'T12:00:00Z'),
          accountId: data.accountId,
          categoryId: data.categoryId ?? null,
          merchant: data.merchant ?? null,
          isRecurring: data.isRecurring ?? false,
        })
        .where(and(eq(transactions.id, parsedId.data), eq(transactions.userId, user.id)))

      if (existingTx.accountId === data.accountId) {
        await tx
          .update(accounts)
          .set({
            balance: sql`${accounts.balance} - ${existingTx.amount}::numeric + ${newAmountStr}::numeric`,
          })
          .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))
      } else {
        await tx
          .update(accounts)
          .set({
            balance: sql`${accounts.balance} - ${existingTx.amount}::numeric`,
          })
          .where(and(eq(accounts.id, existingTx.accountId), eq(accounts.userId, user.id)))

        await tx
          .update(accounts)
          .set({
            balance: sql`${accounts.balance} + ${newAmountStr}::numeric`,
          })
          .where(and(eq(accounts.id, data.accountId), eq(accounts.userId, user.id)))
      }
    })

    revalidatePath('/transactions')
    revalidatePath('/dashboard')
    revalidatePath('/accounts')

    return { success: true }
  } catch (error: any) {
    console.error('Error updating transaction:', error)
    return { success: false, error: error?.message || 'Failed to update transaction' }
  }
}

export async function createTransfer(formData: {
  description: string
  fromAmount: number
  toAmount: number
  date: string
  fromAccountId: string
  toAccountId: string
  categoryId?: string
  notes?: string
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Unauthorized')
  }

  const parsed = transferCreateSchema.safeParse({
    ...formData,
    categoryId: formData.categoryId || null,
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
  }

  const data = parsed.data

  try {
    const result = await db.transaction(async (tx) => {
      const [fromAcc] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.id, data.fromAccountId), eq(accounts.userId, user.id)))

      const [toAcc] = await tx
        .select({ id: accounts.id })
        .from(accounts)
        .where(and(eq(accounts.id, data.toAccountId), eq(accounts.userId, user.id)))

      if (!fromAcc || !toAcc) {
        throw new Error('Una o ambas cuentas no son válidas')
      }

      if (data.categoryId) {
        const [category] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.id, data.categoryId),
              or(eq(categories.userId, user.id), isNull(categories.userId))
            )
          )

        if (!category) {
          throw new Error('Categoría no válida')
        }
      }

      const outAmountStr = (-Math.abs(data.fromAmount)).toFixed(2)
      const inAmountStr = Math.abs(data.toAmount).toFixed(2)
      const txDate = new Date(data.date + 'T12:00:00Z')

      const [outTx] = await tx
        .insert(transactions)
        .values({
          userId: user.id,
          description: data.description,
          amount: outAmountStr,
          date: txDate,
          accountId: data.fromAccountId,
          categoryId: data.categoryId ?? null,
          merchant: 'Transferencia Saliente',
        })
        .returning()

      await tx
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} + ${outAmountStr}::numeric`,
        })
        .where(and(eq(accounts.id, data.fromAccountId), eq(accounts.userId, user.id)))

      const [inTx] = await tx
        .insert(transactions)
        .values({
          userId: user.id,
          description: data.description,
          amount: inAmountStr,
          date: txDate,
          accountId: data.toAccountId,
          categoryId: data.categoryId ?? null,
          merchant: 'Transferencia Entrante',
        })
        .returning()

      await tx
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} + ${inAmountStr}::numeric`,
        })
        .where(and(eq(accounts.id, data.toAccountId), eq(accounts.userId, user.id)))

      return { outTx, inTx }
    })

    revalidatePath('/transactions')
    revalidatePath('/dashboard')
    revalidatePath('/accounts')

    return { success: true, data: result.inTx }
  } catch (error: any) {
    console.error('Error creating transfer:', error)
    return { success: false, error: error?.message || 'Failed to create transfer' }
  }
}

