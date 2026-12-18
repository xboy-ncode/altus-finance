'use server'

import { db } from '@/db'
import { budgets, categories } from '@/db/schema'
import { createClient } from '@/lib/supabase/server'
import { eq, and, or, isNull } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { budgetUpsertSchema, uuidSchema } from '@/lib/validations'

async function getUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('Unauthorized')
  return user
}

export async function upsertBudget(data: {
  categoryId: string
  amount: number | string
  alertThreshold?: number | string
}) {
  try {
    const user = await getUser()
    const parsed = budgetUpsertSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
    }

    const input = parsed.data

    const [cat] = await db
      .select({ id: categories.id, type: categories.type })
      .from(categories)
      .where(
        and(
          eq(categories.id, input.categoryId),
          or(eq(categories.userId, user.id), isNull(categories.userId))
        )
      )

    if (!cat) {
      return { success: false, error: 'Categoría no encontrada o no autorizada' }
    }

    const [saved] = await db
      .insert(budgets)
      .values({
        userId: user.id,
        categoryId: input.categoryId,
        amount: input.amount.toFixed(2),
        alertThreshold: input.alertThreshold,
      })
      .onConflictDoUpdate({
        target: [budgets.userId, budgets.categoryId],
        set: {
          amount: input.amount.toFixed(2),
          alertThreshold: input.alertThreshold,
          updatedAt: new Date(),
        },
      })
      .returning()

    revalidatePath('/budgets')
    revalidatePath('/dashboard')
    return { success: true, budget: saved }
  } catch (error) {
    console.error('Error saving budget:', error)
    return { success: false, error: 'Error al guardar el presupuesto.' }
  }
}

export async function deleteBudget(id: string) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido' }
    }

    const [deleted] = await db
      .delete(budgets)
      .where(and(eq(budgets.id, parsedId.data), eq(budgets.userId, user.id)))
      .returning({ id: budgets.id })

    if (!deleted) {
      return { success: false, error: 'Presupuesto no encontrado' }
    }

    revalidatePath('/budgets')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Error deleting budget:', error)
    return { success: false, error: 'Error al eliminar el presupuesto.' }
  }
}

