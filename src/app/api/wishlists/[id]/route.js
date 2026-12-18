import { createClient } from '@/lib/supabase/server';
import { db } from '@/db';
import { sharedGoals, sharedGoalContributions } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { wishlistUpdateSchema, uuidSchema } from '@/lib/validations';

export async function PUT(request, { params }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: 'Invalid goal ID' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = wishlistUpdateSchema.safeParse({
      ...body,
      current: body?.current === '' ? undefined : body?.current,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
        { status: 400 }
      );
    }

    const { name, target, current, type } = parsed.data;

    const updated = await db.transaction(async (tx) => {
      const [goal] = await tx.select({ id: sharedGoals.id })
        .from(sharedGoals)
        .where(and(eq(sharedGoals.id, parsedId.data), eq(sharedGoals.creatorId, user.id)));

      if (!goal) {
        return null;
      }

      await tx.update(sharedGoals).set({
        title: name,
        targetAmount: target.toFixed(2),
        ...(type ? { type } : {}),
        updatedAt: new Date(),
      }).where(and(eq(sharedGoals.id, parsedId.data), eq(sharedGoals.creatorId, user.id)));

      if (current !== undefined) {
        await tx.delete(sharedGoalContributions)
          .where(and(eq(sharedGoalContributions.goalId, parsedId.data), eq(sharedGoalContributions.userId, user.id)));

        if (current > 0) {
          await tx.insert(sharedGoalContributions).values({
            goalId: parsedId.data,
            userId: user.id,
            amount: current.toFixed(2),
            note: 'Updated contribution',
          });
        }
      }

      return goal;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating wishlist:', error);
    return NextResponse.json({ error: 'Failed to update wishlist' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: 'Invalid goal ID' }, { status: 400 });
  }

  try {
    const [deleted] = await db.delete(sharedGoals)
      .where(and(eq(sharedGoals.id, parsedId.data), eq(sharedGoals.creatorId, user.id)))
      .returning({ id: sharedGoals.id });

    if (!deleted) {
      return NextResponse.json({ error: 'Goal not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting wishlist:', error);
    return NextResponse.json({ error: 'Failed to delete wishlist' }, { status: 500 });
  }
}
