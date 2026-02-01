import { sqliteTable, text, integer, unique } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  encryptedKeyBundle: text('encrypted_key_bundle'), // Phase 2
  publicKey: text('public_key'), // Phase 2
  name: text('name').notNull(),
  avatarUrl: text('avatar_url'),
  inviteCodesLeft: integer('invite_codes_left').notNull().default(5),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Invite codes table
export const inviteCodes = sqliteTable('invite_codes', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  createdById: text('created_by_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  usedById: text('used_by_id').unique().references(() => users.id, { onDelete: 'set null' }),
  usedAt: integer('used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Circles table
export const circles = sqliteTable('circles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  coverUrl: text('cover_url'),
  encryptedGroupKey: text('encrypted_group_key'), // Phase 2
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Circle memberships table
export const circleMemberships = sqliteTable('circle_memberships', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  circleId: text('circle_id').notNull().references(() => circles.id, { onDelete: 'cascade' }),
  role: text('role').notNull().default('member'), // "admin" or "member"
  encryptedGroupKey: text('encrypted_group_key'), // Phase 2
  joinedAt: integer('joined_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  userCircleUnique: unique().on(table.userId, table.circleId),
}));

// Posts table (called "Moments" in UI)
export const posts = sqliteTable('posts', {
  id: text('id').primaryKey(),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  circleId: text('circle_id').notNull().references(() => circles.id, { onDelete: 'cascade' }),
  content: text('content'), // caption
  encryptedContent: text('encrypted_content'), // Phase 2
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Media table
export const media = sqliteTable('media', {
  id: text('id').primaryKey(),
  postId: text('post_id').references(() => posts.id, { onDelete: 'cascade' }),
  storyId: text('story_id').references(() => stories.id, { onDelete: 'cascade' }),
  messageId: text('message_id').references(() => directMessages.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  encryptedUrl: text('encrypted_url'), // Phase 2
  mediaType: text('media_type').notNull(), // "image" or "video"
  order: integer('order').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Comments table
export const comments = sqliteTable('comments', {
  id: text('id').primaryKey(),
  postId: text('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  encryptedContent: text('encrypted_content'), // Phase 2
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Reactions table
export const reactions = sqliteTable('reactions', {
  id: text('id').primaryKey(),
  postId: text('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // "hug", "love", "laugh", "wow", "sad"
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  postUserUnique: unique().on(table.postId, table.userId),
}));

// Stories table (called "Daily Snapshots" or "Today" in UI)
export const stories = sqliteTable('stories', {
  id: text('id').primaryKey(),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  circleId: text('circle_id').notNull().references(() => circles.id, { onDelete: 'cascade' }),
  content: text('content'), // optional caption
  encryptedContent: text('encrypted_content'), // Phase 2
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Story views table
export const storyViews = sqliteTable('story_views', {
  id: text('id').primaryKey(),
  storyId: text('story_id').notNull().references(() => stories.id, { onDelete: 'cascade' }),
  viewerId: text('viewer_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  viewedAt: integer('viewed_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  storyViewerUnique: unique().on(table.storyId, table.viewerId),
}));

// Highlights table (called "Collections" or "Chapters" in UI)
export const highlights = sqliteTable('highlights', {
  id: text('id').primaryKey(),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  coverUrl: text('cover_url'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Highlight items table
export const highlightItems = sqliteTable('highlight_items', {
  id: text('id').primaryKey(),
  highlightId: text('highlight_id').notNull().references(() => highlights.id, { onDelete: 'cascade' }),
  storyId: text('story_id').notNull().references(() => stories.id, { onDelete: 'cascade' }),
  order: integer('order').notNull().default(0),
  addedAt: integer('added_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  highlightStoryUnique: unique().on(table.highlightId, table.storyId),
}));

// Direct messages table
export const directMessages = sqliteTable('direct_messages', {
  id: text('id').primaryKey(),
  senderId: text('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  receiverId: text('receiver_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text('content'),
  encryptedContent: text('encrypted_content'), // Phase 2
  readAt: integer('read_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Notifications table
export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // "new_post", "comment", "reaction", "story", "circle_invite", "dm"
  title: text('title').notNull(),
  body: text('body').notNull(),
  data: text('data'), // JSON string with additional data
  read: integer('read', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  circles: many(circleMemberships),
  posts: many(posts),
  comments: many(comments),
  reactions: many(reactions),
  stories: many(stories),
  highlights: many(highlights),
  storyViews: many(storyViews),
  sentMessages: many(directMessages, { relationName: 'sentMessages' }),
  receivedMessages: many(directMessages, { relationName: 'receivedMessages' }),
  inviteCodeUsed: one(inviteCodes, { fields: [users.id], references: [inviteCodes.usedById] }),
  inviteCodesCreated: many(inviteCodes),
  notifications: many(notifications),
}));

export const inviteCodesRelations = relations(inviteCodes, ({ one }) => ({
  createdBy: one(users, { fields: [inviteCodes.createdById], references: [users.id] }),
  usedBy: one(users, { fields: [inviteCodes.usedById], references: [users.id] }),
}));

export const circlesRelations = relations(circles, ({ many }) => ({
  members: many(circleMemberships),
  posts: many(posts),
  stories: many(stories),
}));

export const circleMembershipsRelations = relations(circleMemberships, ({ one }) => ({
  user: one(users, { fields: [circleMemberships.userId], references: [users.id] }),
  circle: one(circles, { fields: [circleMemberships.circleId], references: [circles.id] }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, { fields: [posts.authorId], references: [users.id] }),
  circle: one(circles, { fields: [posts.circleId], references: [circles.id] }),
  media: many(media),
  comments: many(comments),
  reactions: many(reactions),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  post: one(posts, { fields: [media.postId], references: [posts.id] }),
  story: one(stories, { fields: [media.storyId], references: [stories.id] }),
  message: one(directMessages, { fields: [media.messageId], references: [directMessages.id] }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  post: one(posts, { fields: [comments.postId], references: [posts.id] }),
  author: one(users, { fields: [comments.authorId], references: [users.id] }),
}));

export const reactionsRelations = relations(reactions, ({ one }) => ({
  post: one(posts, { fields: [reactions.postId], references: [posts.id] }),
  user: one(users, { fields: [reactions.userId], references: [users.id] }),
}));

export const storiesRelations = relations(stories, ({ one, many }) => ({
  author: one(users, { fields: [stories.authorId], references: [users.id] }),
  circle: one(circles, { fields: [stories.circleId], references: [circles.id] }),
  media: many(media),
  views: many(storyViews),
  highlightItems: many(highlightItems),
}));

export const storyViewsRelations = relations(storyViews, ({ one }) => ({
  story: one(stories, { fields: [storyViews.storyId], references: [stories.id] }),
  viewer: one(users, { fields: [storyViews.viewerId], references: [users.id] }),
}));

export const highlightsRelations = relations(highlights, ({ one, many }) => ({
  author: one(users, { fields: [highlights.authorId], references: [users.id] }),
  items: many(highlightItems),
}));

export const highlightItemsRelations = relations(highlightItems, ({ one }) => ({
  highlight: one(highlights, { fields: [highlightItems.highlightId], references: [highlights.id] }),
  story: one(stories, { fields: [highlightItems.storyId], references: [stories.id] }),
}));

export const directMessagesRelations = relations(directMessages, ({ one, many }) => ({
  sender: one(users, { fields: [directMessages.senderId], references: [users.id], relationName: 'sentMessages' }),
  receiver: one(users, { fields: [directMessages.receiverId], references: [users.id], relationName: 'receivedMessages' }),
  media: many(media),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));
