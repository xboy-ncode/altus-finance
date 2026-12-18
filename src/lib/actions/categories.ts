'use server'

import { db } from '@/db'
import { categories } from '@/db/schema'
import { createClient } from '@/lib/supabase/server'
import { eq, and, or, isNull, asc } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { categoryCreateSchema, categoryUpdateSchema, uuidSchema } from '@/lib/validations'

async function getUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  return user
}

export async function listCategories() {
  try {
    const user = await getUser()
    return await db
      .select()
      .from(categories)
      .where(or(eq(categories.userId, user.id), isNull(categories.userId)))
      .orderBy(asc(categories.createdAt))
  } catch (error) {
    console.error('Error listing categories:', error)
    return []
  }
}

export async function createCategory(data: {
  name: string
  type?: 'income' | 'expense' | 'transfer'
  icon?: string
  color?: string
}) {
  try {
    const user = await getUser()
    const parsed = categoryCreateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
    }

    const input = parsed.data
    const [created] = await db
      .insert(categories)
      .values({
        userId: user.id,
        name: input.name,
        type: input.type,
        icon: input.icon,
        color: input.color,
      })
      .returning()

    revalidatePath('/settings')
    revalidatePath('/transactions')
    revalidatePath('/dashboard')

    return { success: true, category: created }
  } catch (error) {
    console.error('Error creating category:', error)
    return { success: false, error: 'Error al crear la categoría' }
  }
}

export async function updateCategory(
  id: string,
  data: {
    name: string
    type?: 'income' | 'expense' | 'transfer'
    icon?: string
    color?: string
  }
) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido' }
    }

    const parsed = categoryUpdateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
    }

    const input = parsed.data
    const [updated] = await db
      .update(categories)
      .set({
        name: input.name,
        type: input.type,
        icon: input.icon,
        color: input.color,
      })
      .where(and(eq(categories.id, parsedId.data), eq(categories.userId, user.id)))
      .returning()

    if (!updated) {
      return { success: false, error: 'Categoría no encontrada o no editable' }
    }

    revalidatePath('/settings')
    revalidatePath('/transactions')
    revalidatePath('/dashboard')

    return { success: true, category: updated }
  } catch (error) {
    console.error('Error updating category:', error)
    return { success: false, error: 'Error al actualizar la categoría' }
  }
}

export async function deleteCategory(id: string) {
  try {
    const user = await getUser()
    const parsedId = uuidSchema.safeParse(id)
    if (!parsedId.success) {
      return { success: false, error: 'ID inválido' }
    }

    const [deleted] = await db
      .delete(categories)
      .where(and(eq(categories.id, parsedId.data), eq(categories.userId, user.id)))
      .returning({ id: categories.id })

    if (!deleted) {
      return { success: false, error: 'Categoría no encontrada o no eliminable' }
    }

    revalidatePath('/settings')
    revalidatePath('/transactions')
    revalidatePath('/dashboard')

    return { success: true }
  } catch (error) {
    console.error('Error deleting category:', error)
    return { success: false, error: 'Error al eliminar la categoría' }
  }
}

