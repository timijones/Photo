import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, circles, circleMemberships } from '@/db';
import { eq } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';

// GET /api/circles - Get all circles the user is a member of
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's circle memberships with circle data
    const memberships = await db.query.circleMemberships.findMany({
      where: eq(circleMemberships.userId, session.user.id),
      with: {
        circle: {
          with: {
            members: {
              with: {
                user: {
                  columns: { id: true, name: true, avatarUrl: true },
                },
              },
              limit: 5,
            },
          },
        },
      },
    });

    const userCircles = memberships.map((m) => ({
      ...m.circle,
      role: m.role,
      memberCount: m.circle.members.length,
      memberPreviews: m.circle.members.map((member) => member.user),
    }));

    return NextResponse.json({ circles: userCircles });
  } catch (error) {
    console.error('Error fetching circles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch circles' },
      { status: 500 }
    );
  }
}

// POST /api/circles - Create a new circle
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description } = await req.json();

    if (!name || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Circle name is required' },
        { status: 400 }
      );
    }

    const circleId = uuidv4();
    const membershipId = uuidv4();
    const now = new Date();

    // Create the circle
    await db.insert(circles).values({
      id: circleId,
      name: name.trim(),
      description: description?.trim() || null,
      createdAt: now,
      updatedAt: now,
    });

    // Add creator as admin
    await db.insert(circleMemberships).values({
      id: membershipId,
      userId: session.user.id,
      circleId,
      role: 'admin',
      joinedAt: now,
    });

    const newCircle = await db.query.circles.findFirst({
      where: eq(circles.id, circleId),
    });

    return NextResponse.json({ circle: newCircle }, { status: 201 });
  } catch (error) {
    console.error('Error creating circle:', error);
    return NextResponse.json(
      { error: 'Failed to create circle' },
      { status: 500 }
    );
  }
}
