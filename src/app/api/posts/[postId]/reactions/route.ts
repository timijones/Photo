import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, posts, reactions, circleMemberships, notifications } from '@/db';
import { eq, and } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';

// Valid reaction types (family-friendly)
const REACTION_TYPES = ['hug', 'love', 'laugh', 'wow', 'sad'];

// POST /api/posts/[postId]/reactions - Add or update a reaction
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await params;
    const { type } = await req.json();

    if (!type || !REACTION_TYPES.includes(type)) {
      return NextResponse.json(
        { error: `Invalid reaction type. Valid types: ${REACTION_TYPES.join(', ')}` },
        { status: 400 }
      );
    }

    // Get the post to check circle membership
    const post = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
      with: {
        author: true,
        circle: true,
      },
    });

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Check if user is a member of the circle
    const membership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, post.circleId)
      ),
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    // Check for existing reaction
    const existingReaction = await db.query.reactions.findFirst({
      where: and(
        eq(reactions.postId, postId),
        eq(reactions.userId, session.user.id)
      ),
    });

    const now = new Date();

    if (existingReaction) {
      // Update existing reaction
      await db
        .update(reactions)
        .set({ type, createdAt: now })
        .where(eq(reactions.id, existingReaction.id));
    } else {
      // Create new reaction
      await db.insert(reactions).values({
        id: uuidv4(),
        postId,
        userId: session.user.id,
        type,
        createdAt: now,
      });

      // Notify post author if not self
      if (post.authorId !== session.user.id) {
        const reactionEmojis: Record<string, string> = {
          hug: '🤗',
          love: '❤️',
          laugh: '😄',
          wow: '😮',
          sad: '😢',
        };

        await db.insert(notifications).values({
          id: uuidv4(),
          userId: post.authorId,
          type: 'reaction',
          title: 'Someone reacted to your moment',
          body: `${session.user.name} reacted with ${reactionEmojis[type]} to your moment`,
          data: JSON.stringify({ postId }),
          createdAt: now,
        });
      }
    }

    // Get updated reaction count
    const allReactions = await db.query.reactions.findMany({
      where: eq(reactions.postId, postId),
      with: {
        user: {
          columns: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({
      userReaction: type,
      reactions: allReactions,
      reactionCount: allReactions.length,
    });
  } catch (error) {
    console.error('Error adding reaction:', error);
    return NextResponse.json(
      { error: 'Failed to add reaction' },
      { status: 500 }
    );
  }
}

// DELETE /api/posts/[postId]/reactions - Remove a reaction
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await params;

    // Find and delete the reaction
    const existingReaction = await db.query.reactions.findFirst({
      where: and(
        eq(reactions.postId, postId),
        eq(reactions.userId, session.user.id)
      ),
    });

    if (!existingReaction) {
      return NextResponse.json(
        { error: 'No reaction found' },
        { status: 404 }
      );
    }

    await db.delete(reactions).where(eq(reactions.id, existingReaction.id));

    // Get updated reaction count
    const allReactions = await db.query.reactions.findMany({
      where: eq(reactions.postId, postId),
      with: {
        user: {
          columns: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({
      userReaction: null,
      reactions: allReactions,
      reactionCount: allReactions.length,
    });
  } catch (error) {
    console.error('Error removing reaction:', error);
    return NextResponse.json(
      { error: 'Failed to remove reaction' },
      { status: 500 }
    );
  }
}
