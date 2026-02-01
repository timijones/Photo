'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface Circle {
  id: string;
  name: string;
  description: string | null;
  role: string;
  memberCount: number;
  memberPreviews: Array<{
    id: string;
    name: string;
    avatarUrl: string | null;
  }>;
  createdAt: string;
}

export default function CirclesPage() {
  const router = useRouter();
  const [circles, setCircles] = useState<Circle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCircleName, setNewCircleName] = useState('');
  const [newCircleDescription, setNewCircleDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchCircles();
  }, []);

  const fetchCircles = async () => {
    try {
      const response = await fetch('/api/circles');
      const data = await response.json();
      if (data.circles) {
        setCircles(data.circles);
      }
    } catch (error) {
      console.error('Error fetching circles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCircleName.trim()) return;

    setCreating(true);
    try {
      const response = await fetch('/api/circles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCircleName,
          description: newCircleDescription,
        }),
      });

      const data = await response.json();
      if (data.circle) {
        router.push(`/circles/${data.circle.id}`);
      }
    } catch (error) {
      console.error('Error creating circle:', error);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-cream-dark rounded w-48" />
            <div className="grid gap-6 sm:grid-cols-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-48 bg-cream-dark rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-heading text-2xl lg:text-3xl font-bold text-stone-800">
              My Circles
            </h1>
            <p className="text-stone-light mt-1">
              Your private family groups
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Circle
          </button>
        </div>

        {/* Circles Grid */}
        {circles.length === 0 ? (
          <div className="card p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-sage-light/30 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h2 className="font-heading text-xl font-semibold text-stone-800 mb-2">
              No circles yet
            </h2>
            <p className="text-stone-light mb-6">
              Create your first circle to start sharing moments with family
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              Create Your First Circle
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {circles.map((circle) => (
              <Link
                key={circle.id}
                href={`/circles/${circle.id}`}
                className="card p-6 hover:shadow-lg transition-shadow group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-full bg-sky-light/50 flex items-center justify-center text-sky-dark text-lg font-bold">
                    {circle.name.charAt(0)}
                  </div>
                  {circle.role === 'admin' && (
                    <span className="text-xs font-medium text-sage bg-sage-light/30 px-2 py-1 rounded">
                      Admin
                    </span>
                  )}
                </div>

                <h3 className="font-heading text-lg font-semibold text-stone-800 group-hover:text-sage-dark transition-colors">
                  {circle.name}
                </h3>

                {circle.description && (
                  <p className="text-stone-light text-sm mt-1 line-clamp-2">
                    {circle.description}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {circle.memberPreviews.slice(0, 4).map((member, i) => (
                      <div
                        key={member.id}
                        className="w-8 h-8 rounded-full bg-terracotta-light text-white text-xs font-medium flex items-center justify-center border-2 border-white"
                        style={{ zIndex: 4 - i }}
                      >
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
                    ))}
                    {circle.memberCount > 4 && (
                      <div className="w-8 h-8 rounded-full bg-cream-dark text-stone-light text-xs font-medium flex items-center justify-center border-2 border-white">
                        +{circle.memberCount - 4}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-stone-lighter">
                    {circle.memberCount} member{circle.memberCount !== 1 ? 's' : ''}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Circle Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="font-heading text-xl font-semibold text-stone-800 mb-4">
              Create a New Circle
            </h2>

            <form onSubmit={handleCreateCircle} className="space-y-4">
              <div>
                <label htmlFor="circleName" className="block text-sm font-medium mb-2">
                  Circle Name
                </label>
                <input
                  id="circleName"
                  type="text"
                  value={newCircleName}
                  onChange={(e) => setNewCircleName(e.target.value)}
                  className="input"
                  placeholder="e.g., The Johnson Family"
                  required
                />
              </div>

              <div>
                <label htmlFor="circleDescription" className="block text-sm font-medium mb-2">
                  Description (optional)
                </label>
                <textarea
                  id="circleDescription"
                  value={newCircleDescription}
                  onChange={(e) => setNewCircleDescription(e.target.value)}
                  className="input min-h-[80px] resize-none"
                  placeholder="What's this circle about?"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !newCircleName.trim()}
                  className="btn btn-primary flex-1"
                >
                  {creating ? 'Creating...' : 'Create Circle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
