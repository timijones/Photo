import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, posts, comments, circleMemberships, notifications } from '@/db';
import { eq, and } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';

// GET /api/posts/[postId]/comments - Get all comments for a post
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { postId } = await params;

    // Get the post to check circle membership
    const post = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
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

    // Get comments
    const postComments = await db.query.comments.findMany({
      where: eq(comments.postId, postId),
      with: {
        author: {
          columns: { id: true, name: true, avatarUrl: true },
        },
      },
      orderBy: (comments, { asc }) => [asc(comments.createdAt)],
    });

    return NextResponse.json({ comments: postComments });
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// POST /api/posts/[postId]/comments - Add a comment to a post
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
    const { content } = await req.json();

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Comment content is required' },
        { status: 400 }
      );
    }

    // Get the post to check circle membership and author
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

    // Create comment
    const commentId = uuidv4();
    const now = new Date();

    await db.insert(comments).values({
      id: commentId,
      postId,
      authorId: session.user.id,
      content: content.trim(),
      createdAt: now,
    });

    // Notify post author if not self
    if (post.authorId !== session.user.id) {
      await db.insert(notifications).values({
        id: uuidv4(),
        userId: post.authorId,
        type: 'comment',
        title: 'New comment on your moment',
        body: `${session.user.name} commented: "${content.trim().substring(0, 50)}${content.length > 50 ? '...' : ''}"`,
        data: JSON.stringify({ postId, commentId }),
        createdAt: now,
      });
    }

    // Fetch the created comment
    const newComment = await db.query.comments.findFirst({
      where: eq(comments.id, commentId),
      with: {
        author: {
          columns: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    return NextResponse.json({ comment: newComment }, { status: 201 });
  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    );
  }
}

// DELETE /api/posts/[postId]/comments - Delete a comment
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
    const { commentId } = await req.json();

    if (!commentId) {
      return NextResponse.json(
        { error: 'Comment ID is required' },
        { status: 400 }
      );
    }

    // Get the comment
    const comment = await db.query.comments.findFirst({
      where: and(
        eq(comments.id, commentId),
        eq(comments.postId, postId)
      ),
    });

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Check if user is the author of the comment
    if (comment.authorId !== session.user.id) {
      return NextResponse.json(
        { error: 'You can only delete your own comments' },
        { status: 403 }
      );
    }

    // Delete comment
    await db.delete(comments).where(eq(comments.id, commentId));

    return NextResponse.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json(
      { error: 'Failed to delete comment' },
      { status: 500 }
    );
  }
}
