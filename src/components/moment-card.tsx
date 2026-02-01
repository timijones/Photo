'use client';

import { useState } from 'react';
import { formatRelativeTime } from '@/lib/utils';

interface Media {
  id: string;
  url: string;
  mediaType: string;
  order: number;
}

interface Author {
  id: string;
  name: string;
  avatarUrl: string | null;
}

interface Comment {
  id: string;
  content: string;
  author: Author;
  createdAt: string;
}

interface Reaction {
  id: string;
  type: string;
  user: { id: string; name: string };
}

interface Post {
  id: string;
  content: string | null;
  author: Author;
  circle: { id: string; name: string };
  media: Media[];
  comments: Comment[];
  reactions: Reaction[];
  userReaction: string | null;
  reactionCount: number;
  commentCount: number;
  createdAt: string;
}

interface MomentCardProps {
  post: Post;
  currentUserId: string;
  onReact: (postId: string, type: string | null) => void;
  onComment: (postId: string, content: string) => void;
}

const REACTIONS = [
  { type: 'hug', emoji: '🤗', label: 'Hug' },
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'laugh', emoji: '😄', label: 'Laugh' },
  { type: 'wow', emoji: '😮', label: 'Wow' },
  { type: 'sad', emoji: '😢', label: 'Sad' },
];

export function MomentCard({ post, currentUserId, onReact, onComment }: MomentCardProps) {
  const [showReactions, setShowReactions] = useState(false);
  const [showAllComments, setShowAllComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);

  const handleReaction = (type: string) => {
    if (post.userReaction === type) {
      onReact(post.id, null); // Remove reaction
    } else {
      onReact(post.id, type);
    }
    setShowReactions(false);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || submittingComment) return;

    setSubmittingComment(true);
    await onComment(post.id, newComment);
    setNewComment('');
    setSubmittingComment(false);
  };

  const currentReaction = REACTIONS.find((r) => r.type === post.userReaction);

  return (
    <article className="card overflow-hidden">
      {/* Header */}
      <div className="p-4 pb-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-terracotta-light flex items-center justify-center text-white font-medium">
            {post.author.avatarUrl ? (
              <img
                src={post.author.avatarUrl}
                alt={post.author.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              post.author.name.charAt(0)
            )}
          </div>
          <div className="flex-1">
            <p className="font-medium text-stone-800">{post.author.name}</p>
            <p className="text-xs text-stone-lighter">
              {formatRelativeTime(new Date(post.createdAt))} in {post.circle.name}
            </p>
          </div>
        </div>
      </div>

      {/* Media - Scrapbook style */}
      {post.media.length > 0 && (
        <div className="relative bg-cream-dark">
          {/* Main image with padding for scrapbook effect */}
          <div className="p-3">
            <div className="relative aspect-square rounded-lg overflow-hidden shadow-md">
              {post.media[currentMediaIndex].mediaType === 'video' ? (
                <video
                  src={post.media[currentMediaIndex].url}
                  controls
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={post.media[currentMediaIndex].url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>

          {/* Navigation dots for multiple images */}
          {post.media.length > 1 && (
            <div className="absolute bottom-6 left-0 right-0 flex justify-center space-x-2">
              {post.media.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentMediaIndex(idx)}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    idx === currentMediaIndex ? 'bg-sage' : 'bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Navigation arrows for multiple images */}
          {post.media.length > 1 && (
            <>
              <button
                onClick={() => setCurrentMediaIndex((i) => (i - 1 + post.media.length) % post.media.length)}
                className="absolute left-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center text-stone-800 hover:bg-white shadow"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => setCurrentMediaIndex((i) => (i + 1) % post.media.length)}
                className="absolute right-5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center text-stone-800 hover:bg-white shadow"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}
        </div>
      )}

      {/* Caption */}
      {post.content && (
        <div className="px-4 py-3">
          <p className="text-stone-800">{post.content}</p>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-3 border-t border-cream-dark">
        <div className="flex items-center justify-between">
          {/* Reaction button with popup */}
          <div className="relative">
            <button
              onClick={() => setShowReactions(!showReactions)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                post.userReaction
                  ? 'bg-sage-light/30 text-sage-dark'
                  : 'hover:bg-cream-dark text-stone-light'
              }`}
            >
              <span className="text-xl">
                {currentReaction ? currentReaction.emoji : '🤗'}
              </span>
              <span className="text-sm font-medium">
                {post.reactionCount > 0 ? post.reactionCount : 'React'}
              </span>
            </button>

            {/* Reaction picker */}
            {showReactions && (
              <div className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg border border-cream-dark p-2 flex space-x-1">
                {REACTIONS.map((reaction) => (
                  <button
                    key={reaction.type}
                    onClick={() => handleReaction(reaction.type)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xl hover:bg-cream-dark transition-transform hover:scale-110 ${
                      post.userReaction === reaction.type ? 'bg-sage-light/30' : ''
                    }`}
                    title={reaction.label}
                  >
                    {reaction.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Comment count */}
          <button
            onClick={() => setShowAllComments(!showAllComments)}
            className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-cream-dark text-stone-light transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span className="text-sm font-medium">
              {post.commentCount > 0 ? `${post.commentCount} comment${post.commentCount !== 1 ? 's' : ''}` : 'Comment'}
            </span>
          </button>
        </div>
      </div>

      {/* Comments section */}
      {(showAllComments || post.comments.length > 0) && (
        <div className="px-4 pb-4 border-t border-cream-dark pt-3 space-y-3">
          {/* Existing comments */}
          {post.comments.slice(0, showAllComments ? undefined : 2).map((comment) => (
            <div key={comment.id} className="flex space-x-3">
              <div className="w-8 h-8 rounded-full bg-sky-light flex items-center justify-center text-sky-dark text-xs font-medium flex-shrink-0">
                {comment.author.avatarUrl ? (
                  <img
                    src={comment.author.avatarUrl}
                    alt={comment.author.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  comment.author.name.charAt(0)
                )}
              </div>
              <div className="flex-1 bg-cream-dark rounded-lg px-3 py-2">
                <p className="text-sm">
                  <span className="font-medium text-stone-800">{comment.author.name}</span>{' '}
                  <span className="text-stone-light">{comment.content}</span>
                </p>
                <p className="text-xs text-stone-lighter mt-1">
                  {formatRelativeTime(new Date(comment.createdAt))}
                </p>
              </div>
            </div>
          ))}

          {/* Show more comments button */}
          {!showAllComments && post.commentCount > 2 && (
            <button
              onClick={() => setShowAllComments(true)}
              className="text-sm text-sage-dark hover:underline"
            >
              View all {post.commentCount} comments
            </button>
          )}

          {/* New comment form */}
          <form onSubmit={handleSubmitComment} className="flex space-x-3 pt-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 input py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!newComment.trim() || submittingComment}
              className="btn btn-primary py-2 px-4"
            >
              {submittingComment ? '...' : 'Post'}
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
