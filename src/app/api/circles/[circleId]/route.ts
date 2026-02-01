import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { db, circles, circleMemberships, posts, media, reactions, comments } from '@/db';
import { eq, and, desc } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';

// GET /api/circles/[circleId] - Get circle details and posts
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ circleId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { circleId } = await params;

    // Check if user is a member of the circle
    const membership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    // Get circle details with members
    const circle = await db.query.circles.findFirst({
      where: eq(circles.id, circleId),
      with: {
        members: {
          with: {
            user: {
              columns: { id: true, name: true, avatarUrl: true, email: true },
            },
          },
          orderBy: (circleMemberships, { asc }) => [asc(circleMemberships.joinedAt)],
        },
      },
    });

    if (!circle) {
      return NextResponse.json({ error: 'Circle not found' }, { status: 404 });
    }

    // Get circle posts (moments) with media, comments, and reactions
    const circlePosts = await db.query.posts.findMany({
      where: eq(posts.circleId, circleId),
      with: {
        author: {
          columns: { id: true, name: true, avatarUrl: true },
        },
        media: {
          orderBy: (media, { asc }) => [asc(media.order)],
        },
        comments: {
          with: {
            author: {
              columns: { id: true, name: true, avatarUrl: true },
            },
          },
          orderBy: (comments, { asc }) => [asc(comments.createdAt)],
        },
        reactions: {
          with: {
            user: {
              columns: { id: true, name: true },
            },
          },
        },
      },
      orderBy: [desc(posts.createdAt)],
    });

    return NextResponse.json({
      circle: {
        ...circle,
        role: membership.role,
        members: circle.members.map((m) => ({
          ...m.user,
          role: m.role,
          joinedAt: m.joinedAt,
        })),
      },
      posts: circlePosts,
    });
  } catch (error) {
    console.error('Error fetching circle:', error);
    return NextResponse.json(
      { error: 'Failed to fetch circle' },
      { status: 500 }
    );
  }
}

// PUT /api/circles/[circleId] - Update circle details (admin only)
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ circleId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { circleId } = await params;
    const { name, description } = await req.json();

    // Check if user is an admin of the circle
    const membership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (!membership || membership.role !== 'admin') {
      return NextResponse.json(
        { error: 'Only admins can update circle details' },
        { status: 403 }
      );
    }

    // Update circle
    await db
      .update(circles)
      .set({
        name: name?.trim() || undefined,
        description: description?.trim(),
        updatedAt: new Date(),
      })
      .where(eq(circles.id, circleId));

    const updatedCircle = await db.query.circles.findFirst({
      where: eq(circles.id, circleId),
    });

    return NextResponse.json({ circle: updatedCircle });
  } catch (error) {
    console.error('Error updating circle:', error);
    return NextResponse.json(
      { error: 'Failed to update circle' },
      { status: 500 }
    );
  }
}

// DELETE /api/circles/[circleId] - Leave or delete circle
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

    // Check membership
    const membership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    // Get all members count
    const allMembers = await db.query.circleMemberships.findMany({
      where: eq(circleMemberships.circleId, circleId),
    });

    // If user is the only member, delete the entire circle
    if (allMembers.length === 1) {
      await db.delete(circles).where(eq(circles.id, circleId));
      return NextResponse.json({ message: 'Circle deleted' });
    }

    // If user is admin and there are other members, transfer admin to another member
    if (membership.role === 'admin') {
      const otherMember = allMembers.find((m) => m.userId !== session.user.id);
      if (otherMember) {
        await db
          .update(circleMemberships)
          .set({ role: 'admin' })
          .where(eq(circleMemberships.id, otherMember.id));
      }
    }

    // Remove user from circle
    await db
      .delete(circleMemberships)
      .where(eq(circleMemberships.id, membership.id));

    return NextResponse.json({ message: 'Left circle successfully' });
  } catch (error) {
    console.error('Error leaving circle:', error);
    return NextResponse.json(
      { error: 'Failed to leave circle' },
      { status: 500 }
    );
  }
}
