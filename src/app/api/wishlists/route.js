import { createClient } from '@/lib/supabase/server';
import { db } from '@/db';
import { sharedGoals, sharedGoalContributions, sharedGoalMembers } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { customAlphabet } from 'nanoid';
import { wishlistCreateSchema } from '@/lib/validations';

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 8);

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userGoals = await db.select({
      id: sharedGoals.id,
      name: sharedGoals.title,
      target: sharedGoals.targetAmount,
      type: sharedGoals.type,
      createdAt: sharedGoals.createdAt,
    })
    .from(sharedGoals)
    .where(eq(sharedGoals.creatorId, user.id))
    .orderBy(desc(sharedGoals.createdAt));

    // Get contributions to calculate "current"
    const allContributions = await db.select().from(sharedGoalContributions)
      .where(eq(sharedGoalContributions.userId, user.id));

    const formattedGoals = userGoals.map(goal => {
      const goalContribs = allContributions.filter(c => c.goalId === goal.id);
      const current = goalContribs.reduce((sum, c) => sum + parseFloat(c.amount), 0);
      
      return {
        id: goal.id,
        name: goal.name,
        target: parseFloat(goal.target),
        current: current,
        type: goal.type,
      };
    });

    return NextResponse.json(formattedGoals);
  } catch (error) {
    console.error('Error fetching wishlists:', error);
    return NextResponse.json({ error: 'Failed to fetch wishlists' }, { status: 500 });
  }
}

export async function POST(request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = wishlistCreateSchema.safeParse({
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

    const newGoal = await db.transaction(async (tx) => {
      const [createdGoal] = await tx.insert(sharedGoals).values({
        creatorId: user.id,
        title: name,
        targetAmount: target.toFixed(2),
        type,
        isPublic: false,
        inviteCode: nanoid(),
      }).returning();

      if (current && current > 0) {
        await tx.insert(sharedGoalContributions).values({
          goalId: createdGoal.id,
          userId: user.id,
          amount: current.toFixed(2),
          note: 'Initial contribution',
        });
      }

      await tx.insert(sharedGoalMembers).values({
        goalId: createdGoal.id,
        userId: user.id,
        role: 'owner',
        status: 'active',
        joinedAt: new Date(),
      });

      return createdGoal;
    });

    return NextResponse.json({
      id: newGoal.id,
      name: newGoal.title,
      target: parseFloat(newGoal.targetAmount),
      current: current || 0,
      type: newGoal.type,
    });
  } catch (error) {
    console.error('Error creating wishlist:', error);
    return NextResponse.json({ error: 'Failed to create wishlist' }, { status: 500 });
  }
}
