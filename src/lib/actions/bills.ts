'use server'

import { db } from '@/db'
import { bills } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { billCreateSchema, uuidSchema } from '@/lib/validations'

async function getUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return user
}

export async function addBill(data: {
  name: string
  amount: number
  dueDate: string
  iconType?: string
}) {
  try {
    const user = await getUser()
    const parsed = billCreateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data

    const [newBill] = await db.insert(bills).values({
      userId: user.id,
      name: input.name,
      amount: input.amount.toFixed(2),
      dueDate: new Date(input.dueDate),
      iconType: input.iconType,
      color: 'bg-primary/10 text-primary',
      isPaid: false,
    }).returning()

    revalidatePath('/dashboard')
    return { success: true, bill: newBill }
  } catch (error: any) {
    console.error('Error adding bill:', error)
    return { success: false, error: error.message || 'Error al agregar el pago.' }
  }
}

export async function markBillAsPaid(id: string, isPaid: boolean) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido.' }
    }

    const [updated] = await db.update(bills)
      .set({ isPaid: Boolean(isPaid) })
      .where(and(eq(bills.id, parsedId.data), eq(bills.userId, user.id)))
      .returning({ id: bills.id })

    if (!updated) {
      return { success: false, error: 'Pago no encontrado.' }
    }

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error: any) {
    console.error('Error updating bill:', error)
    return { success: false, error: error.message || 'Error al actualizar el pago.' }
  }
}

export async function deleteBill(id: string) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido.' }
    }

    const [deleted] = await db.delete(bills)
      .where(and(eq(bills.id, parsedId.data), eq(bills.userId, user.id)))
      .returning({ id: bills.id })

    if (!deleted) {
      return { success: false, error: 'Pago no encontrado.' }
    }

    revalidatePath('/dashboard')
    return { success: true }
  } catch (error: any) {
    console.error('Error deleting bill:', error)
    return { success: false, error: error.message || 'Error al eliminar el pago.' }
  }
}
