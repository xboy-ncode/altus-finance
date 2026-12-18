'use server'

import { db } from '@/db'
import { feedbackSubmissions } from '@/db/schema'
import { createClient } from '@/lib/supabase/server'
import { feedbackCreateSchema } from '@/lib/validations'

export async function submitFeedback(data: {
  type?: 'feature' | 'bug' | 'general'
  rating?: number
  subject: string
  message: string
}) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Debes iniciar sesión para enviar sugerencias.' }
    }

    const parsed = feedbackCreateSchema.safeParse(data)
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos' }
    }

    const input = parsed.data
    await db.insert(feedbackSubmissions).values({
      userId: user.id,
      type: input.type,
      rating: input.rating,
      subject: input.subject,
      message: input.message,
    })

    return { success: true }
  } catch (error) {
    console.error('Error submitting feedback:', error)
    return { success: false, error: 'No se pudo enviar tu sugerencia. Intenta de nuevo.' }
  }
}

