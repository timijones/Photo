import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { v4 as uuidv4 } from 'uuid';
import { db, posts, media, circleMemberships, notifications, users } from '@/db';
import { eq, and, desc } from 'drizzle-orm';
import { authOptions } from '@/lib/auth';
import { writeFile } from 'fs/promises';
import path from 'path';

// GET /api/posts - Get posts from all circles the user is in
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const circleId = searchParams.get('circleId');
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get user's circles
    const memberships = await db.query.circleMemberships.findMany({
      where: eq(circleMemberships.userId, session.user.id),
    });

    const circleIds = memberships.map((m) => m.circleId);

    if (circleIds.length === 0) {
      return NextResponse.json({ posts: [] });
    }

    // Build query based on whether circleId is specified
    let postsQuery;
    if (circleId && circleIds.includes(circleId)) {
      postsQuery = await db.query.posts.findMany({
        where: eq(posts.circleId, circleId),
        with: {
          author: {
            columns: { id: true, name: true, avatarUrl: true },
          },
          circle: {
            columns: { id: true, name: true },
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
            limit: 3, // Preview of comments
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
        limit,
        offset,
      });
    } else {
      // Get posts from all user's circles
      postsQuery = await db.query.posts.findMany({
        with: {
          author: {
            columns: { id: true, name: true, avatarUrl: true },
          },
          circle: {
            columns: { id: true, name: true },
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
            limit: 3,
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
        limit,
        offset,
      });

      // Filter to only include posts from user's circles
      postsQuery = postsQuery.filter((p) => circleIds.includes(p.circleId));
    }

    // Add user's reaction to each post
    const postsWithUserReaction = postsQuery.map((post) => {
      const userReaction = post.reactions.find((r) => r.userId === session.user!.id);
      return {
        ...post,
        userReaction: userReaction?.type || null,
        reactionCount: post.reactions.length,
        commentCount: post.comments.length,
      };
    });

    return NextResponse.json({ posts: postsWithUserReaction });
  } catch (error) {
    console.error('Error fetching posts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
      { status: 500 }
    );
  }
}

// POST /api/posts - Create a new post (moment)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const circleId = formData.get('circleId') as string;
    const content = formData.get('content') as string;
    const files = formData.getAll('files') as File[];

    if (!circleId) {
      return NextResponse.json(
        { error: 'Circle ID is required' },
        { status: 400 }
      );
    }

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'At least one photo is required' },
        { status: 400 }
      );
    }

    // Check if user is a member of the circle
    const membership = await db.query.circleMemberships.findFirst({
      where: and(
        eq(circleMemberships.userId, session.user.id),
        eq(circleMemberships.circleId, circleId)
      ),
      with: {
        circle: true,
      },
    });

    if (!membership) {
      return NextResponse.json(
        { error: 'You are not a member of this circle' },
        { status: 403 }
      );
    }

    const postId = uuidv4();
    const now = new Date();

    // Create the post
    await db.insert(posts).values({
      id: postId,
      authorId: session.user.id,
      circleId,
      content: content || null,
      createdAt: now,
      updatedAt: now,
    });

    // Save media files
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    const mediaItems = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Generate unique filename
      const ext = file.name.split('.').pop() || 'jpg';
      const filename = `${uuidv4()}.${ext}`;
      const filepath = path.join(uploadDir, filename);

      await writeFile(filepath, buffer);

      const mediaId = uuidv4();
      const mediaUrl = `/uploads/${filename}`;

      await db.insert(media).values({
        id: mediaId,
        postId,
        url: mediaUrl,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        order: i,
        createdAt: now,
      });

      mediaItems.push({
        id: mediaId,
        url: mediaUrl,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        order: i,
      });
    }

    // Create notifications for other circle members
    const otherMembers = await db.query.circleMemberships.findMany({
      where: and(
        eq(circleMemberships.circleId, circleId)
      ),
    });

    for (const member of otherMembers) {
      if (member.userId !== session.user.id) {
        await db.insert(notifications).values({
          id: uuidv4(),
          userId: member.userId,
          type: 'new_post',
          title: 'New moment shared',
          body: `${session.user.name} shared a moment in "${membership.circle.name}"`,
          data: JSON.stringify({ postId, circleId }),
          createdAt: now,
        });
      }
    }

    // Fetch the created post with all relations
    const newPost = await db.query.posts.findFirst({
      where: eq(posts.id, postId),
      with: {
        author: {
          columns: { id: true, name: true, avatarUrl: true },
        },
        circle: {
          columns: { id: true, name: true },
        },
        media: {
          orderBy: (media, { asc }) => [asc(media.order)],
        },
        comments: true,
        reactions: true,
      },
    });

    return NextResponse.json({ post: newPost }, { status: 201 });
  } catch (error) {
    console.error('Error creating post:', error);
    return NextResponse.json(
      { error: 'Failed to create post' },
      { status: 500 }
    );
  }
}
