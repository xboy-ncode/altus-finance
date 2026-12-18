'use server'

import { db } from '@/db'
import { profiles } from '@/db/schema'
import { createClient } from '@/lib/supabase/server'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { profileUpdateSchema } from '@/lib/validations'

export async function updateProfile(data: {
  fullName?: string
  avatarUrl?: string
  avatarType?: 'url' | 'icon'
  currency?: string
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Unauthorized')

  const parsed = profileUpdateSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
  }

  const input = parsed.data

  await db.update(profiles)
    .set({
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(input.avatarType !== undefined ? { avatarType: input.avatarType } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, user.id))

  revalidatePath('/settings')
  revalidatePath('/dashboard')

  return { success: true }
}

export async function getProfile() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  return await db.query.profiles.findFirst({
    where: eq(profiles.id, user.id),
  })
}
