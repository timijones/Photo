import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, users, circleMemberships, notifications } from '@/db';
import { eq, and } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';

// POST /api/circles/[circleId]/members - Invite a user to the circle
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ circleId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { circleId } = await params;
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Check if inviter is a member of the circle
    const inviterMembership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
      with: {
        circle: true,
      },
    });

    if (!inviterMembership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    // Find the user to invite
    const userToInvite = await db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });

    if (!userToInvite) {
      return NextResponse.json(
        { error: 'User not found. They need to sign up first.' },
        { status: 404 }
      );
    }

    // Check if user is already a member
    const existingMembership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, userToInvite.id),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (existingMembership) {
      return NextResponse.json(
        { error: 'User is already a member of this circle' },
        { status: 400 }
      );
    }

    // Add user to circle
    const membershipId = uuidv4();
    await db.insert(circleMemberships).values({
      id: membershipId,
      userId: userToInvite.id,
      circleId,
      role: 'member',
      joinedAt: new Date(),
    });

    // Create notification for the invited user
    await db.insert(notifications).values({
      id: uuidv4(),
      userId: userToInvite.id,
      type: 'circle_invite',
      title: 'You\'ve been added to a circle!',
      body: `${session.user.name} added you to "${inviterMembership.circle.name}"`,
      data: JSON.stringify({ circleId }),
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: 'User added to circle',
      member: {
        id: userToInvite.id,
        name: userToInvite.name,
        avatarUrl: userToInvite.avatarUrl,
        role: 'member',
      },
    });
  } catch (error) {
    console.error('Error adding member:', error);
    return NextResponse.json(
      { error: 'Failed to add member to circle' },
      { status: 500 }
    );
  }
}

// DELETE /api/circles/[circleId]/members - Remove a member (admin only) or leave
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ circleId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { circleId } = await params;
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Check if requester is a member of the circle
    const requesterMembership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (!requesterMembership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    // Find the membership to remove
    const membershipToRemove = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, userId),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (!membershipToRemove) {
      return NextResponse.json(
        { error: 'User is not a member of this circle' },
        { status: 404 }
      );
    }

    // Check permissions: can only remove others if admin, or can remove self
    const isSelf = userId === session.user.id;
    const isAdmin = requesterMembership.role === 'admin';

    if (!isSelf && !isAdmin) {
      return NextResponse.json(
        { error: 'Only admins can remove other members' },
        { status: 403 }
      );
    }

    // Cannot remove the last admin unless there are other members to promote
    if (membershipToRemove.role === 'admin') {
      const allMembers = await db.query.circleMemberships.findMany({
        where: eq(circleMemberships.circleId, circleId),
      });

      const otherAdmins = allMembers.filter(
        (m) => m.role === 'admin' && m.userId !== userId
      );

      if (otherAdmins.length === 0 && allMembers.length > 1) {
        // Promote another member to admin
        const newAdmin = allMembers.find((m) => m.userId !== userId);
        if (newAdmin) {
          await db
            .update(circleMemberships)
            .set({ role: 'admin' })
            .where(eq(circleMemberships.id, newAdmin.id));
        }
      }
    }

    // Remove the member
    await db
      .delete(circleMemberships)
      .where(eq(circleMemberships.id, membershipToRemove.id));

    return NextResponse.json({ message: 'Member removed from circle' });
  } catch (error) {
    console.error('Error removing member:', error);
    return NextResponse.json(
      { error: 'Failed to remove member' },
      { status: 500 }
    );
  }
}
