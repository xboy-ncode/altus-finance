'use server'

import { db } from '@/db'
import {
  sharedGoals,
  sharedGoalMembers,
  sharedGoalContributions,
  sharedGoalNotes,
  sharedGoalMedia,
  accounts,
  transactions,
} from '@/db/schema'
import { eq, and, inArray, sql } from 'drizzle-orm'
import { customAlphabet } from 'nanoid'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  sharedGoalCreateSchema,
  joinCodeSchema,
  contributionSchema,
  goalNoteCreateSchema,
  goalMediaCreateSchema,
  uuidSchema,
} from '@/lib/validations'
import { getUserEntitlements } from '@/lib/entitlements'

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 8)

async function getUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('Unauthorized')
  return user
}

export async function createSharedGoal(data) {
  try {
    const user = await getUser()
    const entitlements = await getUserEntitlements(user.id)
    if (!entitlements.limits.sharedPlannerEnabled) {
      return {
        success: false,
        error: 'Shared Planner está disponible en el plan Altus Pro. Actualiza tu plan para crear metas colaborativas.',
      }
    }

    const parsed = sharedGoalCreateSchema.safeParse({
      ...data,
      description: data?.description || null,
      targetDate: data?.targetDate || null,
    })

    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data
    let parsedTargetDate = null
    if (input.targetDate) {
      parsedTargetDate = new Date(
        input.targetDate.includes('T') ? input.targetDate : `${input.targetDate}T12:00:00Z`
      )
      if (isNaN(parsedTargetDate.getTime())) {
        return { success: false, error: 'Fecha objetivo inválida.' }
      }
    }

    const inviteCode = nanoid()

    const newGoal = await db.transaction(async (tx) => {
      const [created] = await tx.insert(sharedGoals).values({
        creatorId: user.id,
        title: input.title,
        description: input.description,
        type: input.type,
        targetAmount: input.targetAmount.toFixed(2),
        currency: input.currency,
        targetDate: parsedTargetDate,
        inviteCode,
      }).returning()

      await tx.insert(sharedGoalMembers).values({
        goalId: created.id,
        userId: user.id,
        role: 'owner',
        status: 'active',
        joinedAt: new Date(),
      })

      return created
    })

    revalidatePath('/shared-planner')
    return { success: true, goal: newGoal }
  } catch (error) {
    console.error('Error creating shared goal:', error)
    return { success: false, error: 'Error al crear el plan.' }
  }
}

export async function joinSharedGoalByCode(code) {
  try {
    const user = await getUser()
    const entitlements = await getUserEntitlements(user.id)
    if (!entitlements.limits.sharedPlannerEnabled) {
      return {
        success: false,
        error: 'Shared Planner está disponible en el plan Altus Pro. Actualiza tu plan para unirte a metas colaborativas.',
      }
    }

    const parsedCode = joinCodeSchema.safeParse(code)
    if (!parsedCode.success) {
      return { success: false, error: parsedCode.error.issues[0]?.message || 'Código inválido.' }
    }

    const goal = await db.query.sharedGoals.findFirst({
      where: eq(sharedGoals.inviteCode, parsedCode.data),
    })

    if (!goal) return { success: false, error: 'Código inválido o meta no encontrada.' }

    const existingMember = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, goal.id),
        eq(sharedGoalMembers.userId, user.id)
      ),
    })

    if (existingMember) {
      if (existingMember.status === 'pending') return { success: false, error: 'Tu solicitud ya está pendiente.' }
      if (existingMember.status === 'removed') return { success: false, error: 'Fuiste removido de este plan.' }
      return { success: false, error: 'Ya eres miembro de este plan.' }
    }

    await db.insert(sharedGoalMembers).values({
      goalId: goal.id,
      userId: user.id,
      role: 'collaborator',
      status: 'pending',
    })

    return { success: true, message: 'Solicitud enviada al creador exitosamente.' }
  } catch (error) {
    console.error('Error joining goal:', error)
    return { success: false, error: 'Error al unirse al plan.' }
  }
}

export async function acceptMember(goalId, userId) {
  try {
    const currentUser = await getUser()

    const parsedGoalId = uuidSchema.safeParse(goalId)
    const parsedUserId = uuidSchema.safeParse(userId)
    if (!parsedGoalId.success || !parsedUserId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const ownerCheck = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, currentUser.id),
        eq(sharedGoalMembers.role, 'owner'),
        eq(sharedGoalMembers.status, 'active')
      ),
    })

    if (!ownerCheck) return { success: false, error: 'No tienes permiso para aceptar miembros.' }

    const [updated] = await db.update(sharedGoalMembers)
      .set({ status: 'active', joinedAt: new Date() })
      .where(and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, parsedUserId.data),
        eq(sharedGoalMembers.status, 'pending')
      ))
      .returning({ id: sharedGoalMembers.id })

    if (!updated) {
      return { success: false, error: 'La solicitud ya no está pendiente.' }
    }

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    return { success: true }
  } catch (error) {
    console.error('Error accepting member:', error)
    return { success: false, error: 'Error al aceptar al miembro.' }
  }
}

export async function addContribution(goalId, amount, note = '', accountId, exchangeRate = 1) {
  try {
    const user = await getUser()

    const parsed = contributionSchema.safeParse({
      goalId,
      amount,
      note: note ?? '',
      accountId: accountId || null,
      exchangeRate,
    })

    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, input.goalId),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active'),
        inArray(sharedGoalMembers.role, ['owner', 'collaborator'])
      ),
    })

    if (!member) {
      return { success: false, error: 'No tienes permiso para aportar a esta meta.' }
    }

    await db.transaction(async (tx) => {
      await tx.insert(sharedGoalContributions).values({
        goalId: input.goalId,
        userId: user.id,
        amount: input.amount.toFixed(2),
        note: input.note || null,
      })

      if (input.accountId) {
        const [account] = await tx
          .select()
          .from(accounts)
          .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, user.id)))

        if (!account) {
          throw new Error('Cuenta no encontrada o no autorizada.')
        }

        const deductedAmount = account.currency === 'VES'
          ? (input.amount * input.exchangeRate).toFixed(2)
          : input.amount.toFixed(2)

        const descSuffix = account.currency === 'VES'
          ? ` (${input.amount.toFixed(2)} USD a tasa ${input.exchangeRate.toFixed(2)})`
          : ''

        await tx
          .update(accounts)
          .set({
            balance: sql`${accounts.balance} - ${deductedAmount}::numeric`,
          })
          .where(and(eq(accounts.id, input.accountId), eq(accounts.userId, user.id)))

        const [goalQuery] = await tx
          .select({ title: sharedGoals.title })
          .from(sharedGoals)
          .where(eq(sharedGoals.id, input.goalId))

        const goalName = goalQuery ? goalQuery.title : 'Meta Financiera'

        await tx.insert(transactions).values({
          userId: user.id,
          accountId: input.accountId,
          amount: `-${deductedAmount}`,
          description: `Aporte a: ${goalName}${descSuffix}`,
          merchant: input.note || 'Meta Financiera',
          date: new Date(),
        })
      }
    })

    revalidatePath(`/shared-planner/${input.goalId}`)
    revalidatePath('/accounts')
    revalidatePath('/transactions')
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error: any) {
    console.error('Error adding contribution:', error)
    return { success: false, error: error?.message || 'Error al registrar el aporte.' }
  }
}

export async function rejectOrRemoveMember(goalId: string, targetUserId: string) {
  try {
    const currentUser = await getUser()
    const parsedGoalId = uuidSchema.safeParse(goalId)
    const parsedTargetId = uuidSchema.safeParse(targetUserId)
    if (!parsedGoalId.success || !parsedTargetId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const goal = await db.query.sharedGoals.findFirst({
      where: eq(sharedGoals.id, parsedGoalId.data),
    })
    if (!goal) {
      return { success: false, error: 'Meta no encontrada.' }
    }

    const ownerCheck = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, currentUser.id),
        eq(sharedGoalMembers.role, 'owner'),
        eq(sharedGoalMembers.status, 'active')
      ),
    })

    if (!ownerCheck && goal.creatorId !== currentUser.id) {
      return { success: false, error: 'No tienes permiso para gestionar miembros.' }
    }

    if (parsedTargetId.data === goal.creatorId) {
      return { success: false, error: 'No puedes remover al creador de la meta.' }
    }

    const [deleted] = await db
      .delete(sharedGoalMembers)
      .where(
        and(
          eq(sharedGoalMembers.goalId, parsedGoalId.data),
          eq(sharedGoalMembers.userId, parsedTargetId.data)
        )
      )
      .returning({ id: sharedGoalMembers.id })

    if (!deleted) {
      return { success: false, error: 'Miembro no encontrado.' }
    }

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    revalidatePath('/shared-planner')
    return { success: true }
  } catch (error) {
    console.error('Error removing member:', error)
    return { success: false, error: 'Error al remover al miembro.' }
  }
}

export async function leaveSharedGoal(goalId: string) {
  try {
    const user = await getUser()
    const parsedGoalId = uuidSchema.safeParse(goalId)
    if (!parsedGoalId.success) {
      return { success: false, error: 'ID de meta inválido.' }
    }

    const goal = await db.query.sharedGoals.findFirst({
      where: eq(sharedGoals.id, parsedGoalId.data),
    })
    if (!goal) {
      return { success: false, error: 'Meta no encontrada.' }
    }

    if (goal.creatorId === user.id) {
      return { success: false, error: 'El creador no puede abandonar la meta; puedes eliminarla desde configuración.' }
    }

    await db
      .delete(sharedGoalMembers)
      .where(
        and(
          eq(sharedGoalMembers.goalId, parsedGoalId.data),
          eq(sharedGoalMembers.userId, user.id)
        )
      )

    revalidatePath('/shared-planner')
    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    return { success: true }
  } catch (error) {
    console.error('Error leaving goal:', error)
    return { success: false, error: 'Error al salir del plan.' }
  }
}

export async function addGoalNote(goalId: string, content: string) {
  try {
    const user = await getUser()
    const parsed = goalNoteCreateSchema.safeParse({ goalId, content })
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Nota inválida.' }
    }

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsed.data.goalId),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active'),
        inArray(sharedGoalMembers.role, ['owner', 'collaborator'])
      ),
    })
    if (!member) {
      return { success: false, error: 'No tienes permiso para publicar notas en esta meta.' }
    }

    await db.insert(sharedGoalNotes).values({
      goalId: parsed.data.goalId,
      userId: user.id,
      content: parsed.data.content,
    })

    revalidatePath(`/shared-planner/${parsed.data.goalId}`)
    return { success: true }
  } catch (error) {
    console.error('Error adding note:', error)
    return { success: false, error: 'Error al publicar la nota.' }
  }
}

export async function togglePinGoalNote(noteId: string, goalId: string) {
  try {
    const user = await getUser()
    const parsedNoteId = uuidSchema.safeParse(noteId)
    const parsedGoalId = uuidSchema.safeParse(goalId)
    if (!parsedNoteId.success || !parsedGoalId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const [note] = await db
      .select()
      .from(sharedGoalNotes)
      .where(and(eq(sharedGoalNotes.id, parsedNoteId.data), eq(sharedGoalNotes.goalId, parsedGoalId.data)))

    if (!note) {
      return { success: false, error: 'Nota no encontrada.' }
    }

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active')
      ),
    })

    const isOwner = member?.role === 'owner'
    if (!member || (note.userId !== user.id && !isOwner)) {
      return { success: false, error: 'No tienes permiso para fijar esta nota.' }
    }

    const nextPinned = !note.isPinned
    await db
      .update(sharedGoalNotes)
      .set({ isPinned: nextPinned, updatedAt: new Date() })
      .where(and(eq(sharedGoalNotes.id, parsedNoteId.data), eq(sharedGoalNotes.goalId, parsedGoalId.data)))

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    return { success: true, isPinned: nextPinned }
  } catch (error) {
    console.error('Error pinning note:', error)
    return { success: false, error: 'Error al actualizar la nota.' }
  }
}

export async function deleteGoalNote(noteId: string, goalId: string) {
  try {
    const user = await getUser()
    const parsedNoteId = uuidSchema.safeParse(noteId)
    const parsedGoalId = uuidSchema.safeParse(goalId)
    if (!parsedNoteId.success || !parsedGoalId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const [note] = await db
      .select()
      .from(sharedGoalNotes)
      .where(and(eq(sharedGoalNotes.id, parsedNoteId.data), eq(sharedGoalNotes.goalId, parsedGoalId.data)))

    if (!note) {
      return { success: false, error: 'Nota no encontrada.' }
    }

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active')
      ),
    })

    const isOwner = member?.role === 'owner'
    if (!member || (note.userId !== user.id && !isOwner)) {
      return { success: false, error: 'No tienes permiso para eliminar esta nota.' }
    }

    await db
      .delete(sharedGoalNotes)
      .where(and(eq(sharedGoalNotes.id, parsedNoteId.data), eq(sharedGoalNotes.goalId, parsedGoalId.data)))

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    return { success: true }
  } catch (error) {
    console.error('Error deleting note:', error)
    return { success: false, error: 'Error al eliminar la nota.' }
  }
}

export async function addGoalMedia(goalId: string, storagePath: string, caption = '') {
  try {
    const user = await getUser()
    const parsed = goalMediaCreateSchema.safeParse({ goalId, storagePath, caption })
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message || 'Datos inválidos.' }
    }

    const input = parsed.data
    const expectedPrefix = `${input.goalId}/${user.id}/`
    if (!input.storagePath.startsWith(expectedPrefix) || input.storagePath.includes('..')) {
      return { success: false, error: 'Ruta de almacenamiento no permitida.' }
    }

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, input.goalId),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active'),
        inArray(sharedGoalMembers.role, ['owner', 'collaborator'])
      ),
    })
    if (!member) {
      return { success: false, error: 'No tienes permiso para subir imágenes a esta meta.' }
    }

    await db.insert(sharedGoalMedia).values({
      goalId: input.goalId,
      uploadedBy: user.id,
      storageUrl: input.storagePath,
      caption: input.caption || null,
    })

    revalidatePath(`/shared-planner/${input.goalId}`)
    return { success: true }
  } catch (error) {
    console.error('Error adding goal media:', error)
    return { success: false, error: 'Error al registrar la imagen.' }
  }
}

export async function deleteGoalMedia(mediaId: string, goalId: string) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) throw new Error('Unauthorized')

    const parsedMediaId = uuidSchema.safeParse(mediaId)
    const parsedGoalId = uuidSchema.safeParse(goalId)
    if (!parsedMediaId.success || !parsedGoalId.success) {
      return { success: false, error: 'Identificadores inválidos.' }
    }

    const [media] = await db
      .select()
      .from(sharedGoalMedia)
      .where(and(eq(sharedGoalMedia.id, parsedMediaId.data), eq(sharedGoalMedia.goalId, parsedGoalId.data)))

    if (!media) {
      return { success: false, error: 'Imagen no encontrada.' }
    }

    const member = await db.query.sharedGoalMembers.findFirst({
      where: and(
        eq(sharedGoalMembers.goalId, parsedGoalId.data),
        eq(sharedGoalMembers.userId, user.id),
        eq(sharedGoalMembers.status, 'active')
      ),
    })
    const isOwner = member?.role === 'owner'
    if (!member || (media.uploadedBy !== user.id && !isOwner)) {
      return { success: false, error: 'No tienes permiso para eliminar esta imagen.' }
    }

    if (media.storageUrl && !media.storageUrl.startsWith('http')) {
      const { error: storageErr } = await supabase.storage
        .from('shared-goal-media')
        .remove([media.storageUrl])
      if (storageErr) {
        console.warn('Could not remove storage file:', storageErr.message)
      }
    }

    await db
      .delete(sharedGoalMedia)
      .where(and(eq(sharedGoalMedia.id, parsedMediaId.data), eq(sharedGoalMedia.goalId, parsedGoalId.data)))

    revalidatePath(`/shared-planner/${parsedGoalId.data}`)
    return { success: true }
  } catch (error) {
    console.error('Error deleting goal media:', error)
    return { success: false, error: 'Error al eliminar la imagen.' }
  }
}
