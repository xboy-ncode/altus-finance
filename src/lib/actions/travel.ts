'use server'

import { db } from '@/db'
import { travelExpenses, sharedGoalMembers } from '@/db/schema'
import { eq, and, inArray } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  travelExpenseCreateSchema,
  travelExpenseUpdateSchema,
  uuidSchema,
} from '@/lib/validations'

async function getUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('Unauthorized')
  return user
}

async function verifyActiveCollaborator(goalId: string, userId: string) {
  return await db.query.sharedGoalMembers.findFirst({
    where: and(
      eq(sharedGoalMembers.goalId, goalId),
      eq(sharedGoalMembers.userId, userId),
      eq(sharedGoalMembers.status, 'active'),
      inArray(sharedGoalMembers.role, ['owner', 'collaborator'])
    ),
  })
}

export async function addTravelExpense(data) {
  try {
    const user = await getUser()
    const parsed = travelExpenseCreateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data
    const member = await verifyActiveCollaborator(input.goalId, user.id)
    if (!member) {
      return { success: false, error: 'No tienes permisos para este viaje.' }
    }

    await db.insert(travelExpenses).values({
      goalId: input.goalId,
      userId: user.id,
      name: input.name,
      amount: input.amount.toFixed(2),
      category: input.category,
      color: input.color,
      priority: input.priority,
    })

    revalidatePath(`/shared-planner/${input.goalId}`)
    revalidatePath(`/travel/${input.goalId}`)
    return { success: true }
  } catch (error) {
    console.error('Error adding travel expense:', error)
    return { success: false, error: 'Error al registrar el ítem.' }
  }
}

export async function editTravelExpense(id, data) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido.' }
    }

    const parsed = travelExpenseUpdateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data
    const member = await verifyActiveCollaborator(input.goalId, user.id)
    if (!member) {
      return { success: false, error: 'No tienes permisos para esta meta.' }
    }

    const [updated] = await db.update(travelExpenses)
      .set({
        name: input.name,
        amount: input.amount.toFixed(2),
        category: input.category,
        color: input.color,
        priority: input.priority,
      })
      .where(and(eq(travelExpenses.id, parsedId.data), eq(travelExpenses.goalId, input.goalId)))
      .returning({ id: travelExpenses.id })

    if (!updated) {
      return { success: false, error: 'Ítem no encontrado.' }
    }

    revalidatePath(`/shared-planner/${input.goalId}`)
    revalidatePath(`/travel/${input.goalId}`)
    return { success: true }
  } catch (error) {
    console.error('Error editing expense:', error)
    return { success: false, error: 'Error al editar el ítem.' }
  }
}

export async function deleteTravelExpense(id, goalId) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    const parsedGoalId = uuidSchema.safeParse(goalId)
    if (!parsedId.success || !parsedGoalId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const member = await verifyActiveCollaborator(parsedGoalId.data, user.id)
    if (!member) {
      return { success: false, error: 'No tienes permisos para este viaje.' }
    }

    const [deleted] = await db.delete(travelExpenses)
      .where(and(eq(travelExpenses.id, parsedId.data), eq(travelExpenses.goalId, parsedGoalId.data)))
      .returning({ id: travelExpenses.id })

    if (!deleted) {
      return { success: false, error: 'Ítem no encontrado.' }
    }

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    revalidatePath(`/travel/${parsedGoalId.data}`)
    return { success: true }
  } catch (error) {
    console.error('Error deleting expense:', error)
    return { success: false, error: 'Error al eliminar el ítem.' }
  }
}

