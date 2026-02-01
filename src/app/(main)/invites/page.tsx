'use client';

import { useState, useEffect } from 'react';

interface InviteCode {
  id: string;
  code: string;
  usedBy: { name: string } | null;
  usedAt: string | null;
  createdAt: string;
}

export default function InvitesPage() {
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [remainingInvites, setRemainingInvites] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetchInvites();
  }, []);

  const fetchInvites = async () => {
    try {
      const response = await fetch('/api/invites');
      const data = await response.json();
      setInvites(data.invites || []);
      setRemainingInvites(data.remainingInvites || 0);
    } catch (error) {
      console.error('Error fetching invites:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvite = async () => {
    if (remainingInvites <= 0 || creating) return;

    setCreating(true);
    try {
      const response = await fetch('/api/invites', { method: 'POST' });
      const data = await response.json();

      if (data.invite) {
        setInvites((prev) => [
          { ...data.invite, usedBy: null, usedAt: null, createdAt: new Date().toISOString() },
          ...prev,
        ]);
        setRemainingInvites(data.remainingInvites);
      }
    } catch (error) {
      console.error('Error creating invite:', error);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteInvite = async (inviteId: string) => {
    try {
      const response = await fetch('/api/invites', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId }),
      });

      if (response.ok) {
        setInvites((prev) => prev.filter((i) => i.id !== inviteId));
        setRemainingInvites((prev) => prev + 1);
      }
    } catch (error) {
      console.error('Error deleting invite:', error);
    }
  };

  const copyToClipboard = async (code: string, id: string) => {
    try {
      const signupUrl = `${window.location.origin}/signup?code=${code}`;
      await navigator.clipboard.writeText(signupUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-cream-dark rounded w-48" />
            <div className="h-32 bg-cream-dark rounded-xl" />
            <div className="h-20 bg-cream-dark rounded-xl" />
            <div className="h-20 bg-cream-dark rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-heading text-2xl lg:text-3xl font-bold text-stone-800">
            Invite Friends & Family
          </h1>
          <p className="text-stone-light mt-1">
            Share invite codes to bring loved ones into Family Circles
          </p>
        </div>

        {/* Invite Balance Card */}
        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-stone-light text-sm">Invites Remaining</p>
              <p className="font-heading text-4xl font-bold text-sage">{remainingInvites}</p>
            </div>
            <button
              onClick={handleCreateInvite}
              disabled={remainingInvites <= 0 || creating}
              className="btn btn-primary"
            >
              {creating ? (
                'Creating...'
              ) : (
                <>
                  <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Invite Code
                </>
              )}
            </button>
          </div>
          <p className="text-xs text-stone-lighter mt-4">
            Each user gets 5 invite codes to share with family and friends.
          </p>
        </div>

        {/* Invite Codes List */}
        <div className="space-y-4">
          <h2 className="font-heading text-lg font-semibold text-stone-800">
            Your Invite Codes
          </h2>

          {invites.length === 0 ? (
            <div className="card p-8 text-center">
              <div className="w-12 h-12 rounded-full bg-sky-light/30 mx-auto mb-4 flex items-center justify-center">
                <svg className="w-6 h-6 text-sky" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <p className="text-stone-light">
                No invite codes yet. Create one to invite someone!
              </p>
            </div>
          ) : (
            invites.map((invite) => (
              <div key={invite.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        invite.usedBy
                          ? 'bg-sage-light/30 text-sage'
                          : 'bg-sky-light/30 text-sky'
                      }`}
                    >
                      {invite.usedBy ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="font-mono text-lg font-bold text-stone-800 tracking-wider">
                        {invite.code}
                      </p>
                      {invite.usedBy ? (
                        <p className="text-xs text-sage">
                          Used by {invite.usedBy.name}
                        </p>
                      ) : (
                        <p className="text-xs text-stone-lighter">Available</p>
                      )}
                    </div>
                  </div>

                  {!invite.usedBy && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => copyToClipboard(invite.code, invite.id)}
                        className="btn btn-secondary py-2 px-3"
                      >
                        {copiedId === invite.id ? (
                          <>
                            <svg className="w-4 h-4 mr-1 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            Copied!
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Copy Link
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteInvite(invite.id)}
                        className="p-2 text-stone-lighter hover:text-terracotta hover:bg-terracotta-light/10 rounded-lg transition-colors"
                        title="Delete invite"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-sky-light/20 rounded-lg">
          <h3 className="font-medium text-sky-dark mb-2">How invites work</h3>
          <ul className="text-sm text-stone-light space-y-1">
            <li>• Share your invite link with family members</li>
            <li>• They&apos;ll use the code when signing up</li>
            <li>• Each code can only be used once</li>
            <li>• Unused codes can be deleted to get the invite back</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
