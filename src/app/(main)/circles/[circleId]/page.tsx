'use client';

import { useState, useEffect, useCallback, use } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { MomentCard } from '@/components/moment-card';

interface Member {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: string;
  joinedAt: string;
}

interface Circle {
  id: string;
  name: string;
  description: string | null;
  role: string;
  members: Member[];
}

interface Post {
  id: string;
  content: string | null;
  author: { id: string; name: string; avatarUrl: string | null };
  circle: { id: string; name: string };
  media: Array<{ id: string; url: string; mediaType: string; order: number }>;
  comments: Array<{
    id: string;
    content: string;
    author: { id: string; name: string; avatarUrl: string | null };
    createdAt: string;
  }>;
  reactions: Array<{ id: string; type: string; user: { id: string; name: string } }>;
  userReaction: string | null;
  reactionCount: number;
  commentCount: number;
  createdAt: string;
}

export default function CircleDetailPage({ params }: { params: Promise<{ circleId: string }> }) {
  const { circleId } = use(params);
  const { data: session } = useSession();
  const router = useRouter();

  const [circle, setCircle] = useState<Circle | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMembersPanel, setShowMembersPanel] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  // Upload state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchCircle = useCallback(async () => {
    try {
      const response = await fetch(`/api/circles/${circleId}`);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403 || response.status === 404) {
          router.push('/circles');
          return;
        }
        throw new Error(data.error);
      }

      setCircle(data.circle);
      setPosts(data.posts.map((p: Post) => ({
        ...p,
        userReaction: p.reactions.find((r) => r.user.id === session?.user?.id)?.type || null,
        reactionCount: p.reactions.length,
        commentCount: p.comments.length,
      })));
    } catch (error) {
      console.error('Error fetching circle:', error);
    } finally {
      setLoading(false);
    }
  }, [circleId, router, session?.user?.id]);

  useEffect(() => {
    if (session?.user?.id) {
      fetchCircle();
    }
  }, [fetchCircle, session?.user?.id]);

  const handleReact = async (postId: string, type: string | null) => {
    try {
      if (type) {
        const response = await fetch(`/api/posts/${postId}/reactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type }),
        });
        const data = await response.json();

        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, userReaction: data.userReaction, reactionCount: data.reactionCount }
              : p
          )
        );
      } else {
        const response = await fetch(`/api/posts/${postId}/reactions`, {
          method: 'DELETE',
        });
        const data = await response.json();

        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, userReaction: null, reactionCount: data.reactionCount }
              : p
          )
        );
      }
    } catch (error) {
      console.error('Error updating reaction:', error);
    }
  };

  const handleComment = async (postId: string, content: string) => {
    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await response.json();

      if (data.comment) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  comments: [...p.comments, data.comment],
                  commentCount: p.commentCount + 1,
                }
              : p
          )
        );
      }
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviting(true);
    setInviteError('');

    try {
      const response = await fetch(`/api/circles/${circleId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail }),
      });

      const data = await response.json();

      if (!response.ok) {
        setInviteError(data.error);
        return;
      }

      // Add new member to circle
      setCircle((prev) =>
        prev
          ? {
              ...prev,
              members: [...prev.members, { ...data.member, joinedAt: new Date().toISOString() }],
            }
          : prev
      );

      setInviteEmail('');
      setShowInviteModal(false);
    } catch (error) {
      setInviteError('Failed to invite member');
    } finally {
      setInviting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setUploadFiles((prev) => [...prev, ...files].slice(0, 10)); // Max 10 files
  };

  const handleRemoveFile = (index: number) => {
    setUploadFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadFiles.length === 0) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('circleId', circleId);
      formData.append('content', uploadCaption);
      uploadFiles.forEach((file) => {
        formData.append('files', file);
      });

      const response = await fetch('/api/posts', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.post) {
        // Add new post to the top of the feed
        setPosts((prev) => [
          {
            ...data.post,
            userReaction: null,
            reactionCount: 0,
            commentCount: 0,
          },
          ...prev,
        ]);

        // Reset upload state
        setUploadFiles([]);
        setUploadCaption('');
        setShowUploadModal(false);
      }
    } catch (error) {
      console.error('Error uploading post:', error);
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-cream-dark rounded w-48" />
            <div className="h-64 bg-cream-dark rounded-xl" />
            <div className="h-64 bg-cream-dark rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!circle) {
    return null;
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Circle Header */}
        <div className="card p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-full bg-sky-light/50 flex items-center justify-center text-sky-dark text-2xl font-bold">
                {circle.name.charAt(0)}
              </div>
              <div>
                <h1 className="font-heading text-2xl font-bold text-stone-800">
                  {circle.name}
                </h1>
                {circle.description && (
                  <p className="text-stone-light mt-1">{circle.description}</p>
                )}
                <button
                  onClick={() => setShowMembersPanel(!showMembersPanel)}
                  className="text-sm text-sage-dark hover:underline mt-2"
                >
                  {circle.members.length} member{circle.members.length !== 1 ? 's' : ''}
                </button>
              </div>
            </div>

            <div className="flex space-x-2">
              <button
                onClick={() => setShowInviteModal(true)}
                className="btn btn-secondary"
              >
                <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Invite
              </button>
            </div>
          </div>

          {/* Members panel */}
          {showMembersPanel && (
            <div className="mt-6 pt-6 border-t border-cream-dark">
              <h3 className="font-medium text-stone-800 mb-4">Members</h3>
              <div className="space-y-3">
                {circle.members.map((member) => (
                  <div key={member.id} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-terracotta-light flex items-center justify-center text-white font-medium">
                        {member.avatarUrl ? (
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          member.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-stone-800">{member.name}</p>
                        <p className="text-xs text-stone-lighter">{member.email}</p>
                      </div>
                    </div>
                    {member.role === 'admin' && (
                      <span className="text-xs font-medium text-sage bg-sage-light/30 px-2 py-1 rounded">
                        Admin
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Create Moment Button */}
        <button
          onClick={() => setShowUploadModal(true)}
          className="w-full card p-4 mb-6 flex items-center space-x-4 hover:shadow-md transition-shadow"
        >
          <div className="w-10 h-10 rounded-full bg-sage-light/30 flex items-center justify-center text-sage">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <span className="text-stone-light">Share a moment with {circle.name}...</span>
        </button>

        {/* Feed */}
        {posts.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-sky-light/30 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-sky" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className="font-heading text-xl font-semibold text-stone-800 mb-2">
              No moments yet
            </h2>
            <p className="text-stone-light mb-6">
              Be the first to share a moment with this circle!
            </p>
            <button
              onClick={() => setShowUploadModal(true)}
              className="btn btn-primary"
            >
              Share Your First Moment
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {posts.map((post) => (
              <MomentCard
                key={post.id}
                post={post}
                currentUserId={session?.user?.id || ''}
                onReact={handleReact}
                onComment={handleComment}
              />
            ))}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setShowInviteModal(false)}
          />
          <div className="relative bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="font-heading text-xl font-semibold text-stone-800 mb-4">
              Invite to {circle.name}
            </h2>
            <p className="text-stone-light text-sm mb-4">
              Enter the email of someone who already has a Family Circles account.
            </p>

            <form onSubmit={handleInviteMember} className="space-y-4">
              <div>
                <label htmlFor="inviteEmail" className="block text-sm font-medium mb-2">
                  Email Address
                </label>
                <input
                  id="inviteEmail"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="input"
                  placeholder="family@example.com"
                  required
                />
              </div>

              {inviteError && (
                <div className="p-3 rounded-lg bg-terracotta-light/20 text-terracotta-dark text-sm">
                  {inviteError}
                </div>
              )}

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviting || !inviteEmail.trim()}
                  className="btn btn-primary flex-1"
                >
                  {inviting ? 'Inviting...' : 'Add to Circle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => !uploading && setShowUploadModal(false)}
          />
          <div className="relative bg-white rounded-xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="font-heading text-xl font-semibold text-stone-800 mb-4">
              Share a Moment
            </h2>

            <form onSubmit={handleUpload} className="space-y-4">
              {/* File upload area */}
              <div>
                <label className="block text-sm font-medium mb-2">Photos</label>
                <div className="border-2 border-dashed border-cream-dark rounded-lg p-6 text-center hover:border-sage transition-colors">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <svg className="w-10 h-10 text-stone-lighter mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-stone-light">
                      Click to upload photos or videos
                    </p>
                    <p className="text-xs text-stone-lighter mt-1">
                      Up to 10 files
                    </p>
                  </label>
                </div>
              </div>

              {/* Selected files preview */}
              {uploadFiles.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {uploadFiles.map((file, index) => (
                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-cream-dark">
                      <img
                        src={URL.createObjectURL(file)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(index)}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Caption */}
              <div>
                <label htmlFor="caption" className="block text-sm font-medium mb-2">
                  Caption (optional)
                </label>
                <textarea
                  id="caption"
                  value={uploadCaption}
                  onChange={(e) => setUploadCaption(e.target.value)}
                  className="input min-h-[80px] resize-none"
                  placeholder="Write something about this moment..."
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  disabled={uploading}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || uploadFiles.length === 0}
                  className="btn btn-primary flex-1"
                >
                  {uploading ? 'Sharing...' : 'Share Moment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
