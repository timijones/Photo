import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, users, inviteCodes } from '@/db';
import { eq, isNull, and } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';
import { generateInviteCode } from '@/lib/utils';

// GET /api/invites - Get user's invite codes
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's created invite codes
    const userInvites = await db.query.inviteCodes.findMany({
      where: eq(inviteCodes.createdById, session.user.id),
      with: {
        usedBy: {
          columns: { name: true },
        },
      },
      orderBy: (inviteCodes, { desc }) => [desc(inviteCodes.createdAt)],
    });

    // Get user's remaining invite count
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.user.id),
      columns: { inviteCodesLeft: true },
    });

    return NextResponse.json({
      invites: userInvites,
      remainingInvites: user?.inviteCodesLeft || 0,
    });
  } catch (error) {
    console.error('Error fetching invites:', error);
    return NextResponse.json(
      { error: 'Failed to fetch invites' },
      { status: 500 }
    );
  }
}

// POST /api/invites - Create a new invite code
export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has remaining invites
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.user.id),
    });

    if (!user || user.inviteCodesLeft <= 0) {
      return NextResponse.json(
        { error: 'No invite codes remaining' },
        { status: 400 }
      );
    }

    // Generate unique code
    let code = generateInviteCode();
    let existingCode = await db.query.inviteCodes.findFirst({
      where: eq(inviteCodes.code, code),
    });

    // Regenerate if code already exists (unlikely but possible)
    while (existingCode) {
      code = generateInviteCode();
      existingCode = await db.query.inviteCodes.findFirst({
        where: eq(inviteCodes.code, code),
      });
    }

    // Create invite code
    const inviteId = uuidv4();
    await db.insert(inviteCodes).values({
      id: inviteId,
      code,
      createdById: session.user.id,
      createdAt: new Date(),
    });

    // Decrement user's remaining invites
    await db
      .update(users)
      .set({
        inviteCodesLeft: user.inviteCodesLeft - 1,
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.user.id));

    return NextResponse.json({
      invite: { id: inviteId, code },
      remainingInvites: user.inviteCodesLeft - 1,
    });
  } catch (error) {
    console.error('Error creating invite:', error);
    return NextResponse.json(
      { error: 'Failed to create invite code' },
      { status: 500 }
    );
  }
}

// DELETE /api/invites - Delete an unused invite code
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { inviteId } = await req.json();

    if (!inviteId) {
      return NextResponse.json(
        { error: 'Invite ID required' },
        { status: 400 }
      );
    }

    // Find the invite code
    const invite = await db.query.inviteCodes.findFirst({
      where: and(
        eq(inviteCodes.id, inviteId),
        eq(inviteCodes.createdById, session.user.id),
        isNull(inviteCodes.usedById)
      ),
    });

    if (!invite) {
      return NextResponse.json(
        { error: 'Invite code not found or already used' },
        { status: 404 }
      );
    }

    // Delete the invite code
    await db.delete(inviteCodes).where(eq(inviteCodes.id, inviteId));

    // Give back the invite to the user
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.user.id),
    });

    if (user) {
      await db
        .update(users)
        .set({
          inviteCodesLeft: user.inviteCodesLeft + 1,
          updatedAt: new Date(),
        })
        .where(eq(users.id, session.user.id));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting invite:', error);
    return NextResponse.json(
      { error: 'Failed to delete invite code' },
      { status: 500 }
    );
  }
}
