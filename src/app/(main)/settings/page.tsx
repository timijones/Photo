'use client';

import { useSession, signOut } from 'next-auth/react';
import { useState } from 'react';

export default function SettingsPage() {
  const { data: session } = useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-heading text-2xl lg:text-3xl font-bold text-stone-800">
            Settings
          </h1>
          <p className="text-stone-light mt-1">
            Manage your account and preferences
          </p>
        </div>

        {/* Profile Section */}
        <div className="card p-6 mb-6">
          <h2 className="font-heading text-lg font-semibold text-stone-800 mb-4">
            Profile
          </h2>

          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-terracotta-light flex items-center justify-center text-white text-2xl font-bold">
              {session?.user?.name?.charAt(0) || '?'}
            </div>
            <div>
              <p className="font-medium text-stone-800 text-lg">{session?.user?.name}</p>
              <p className="text-stone-light">{session?.user?.email}</p>
            </div>
          </div>
        </div>

        {/* Privacy Section */}
        <div className="card p-6 mb-6">
          <h2 className="font-heading text-lg font-semibold text-stone-800 mb-4">
            Privacy & Security
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-cream-dark">
              <div>
                <p className="font-medium text-stone-800">End-to-End Encryption</p>
                <p className="text-sm text-stone-light">
                  All your photos and messages are encrypted
                </p>
              </div>
              <span className="text-xs font-medium text-sage bg-sage-light/30 px-2 py-1 rounded">
                Phase 2
              </span>
            </div>

            <div className="flex items-center justify-between py-3 border-b border-cream-dark">
              <div>
                <p className="font-medium text-stone-800">Download Your Data</p>
                <p className="text-sm text-stone-light">
                  Export all your photos, posts, and account data
                </p>
              </div>
              <button className="btn btn-secondary py-2 px-4" disabled>
                Coming Soon
              </button>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-stone-800">Two-Factor Authentication</p>
                <p className="text-sm text-stone-light">
                  Add an extra layer of security
                </p>
              </div>
              <button className="btn btn-secondary py-2 px-4" disabled>
                Coming Soon
              </button>
            </div>
          </div>
        </div>

        {/* About Section */}
        <div className="card p-6 mb-6">
          <h2 className="font-heading text-lg font-semibold text-stone-800 mb-4">
            About Family Circles
          </h2>

          <div className="space-y-3 text-sm text-stone-light">
            <p>
              Family Circles is a private, invite-only photo sharing app designed for families.
              We believe in &quot;share without worry&quot; - no ads, no algorithm, no public discovery.
            </p>
            <p>
              Your photos and messages are yours. We don&apos;t use them for advertising or sell your data.
              Phase 2 will add end-to-end encryption so even we can&apos;t access your content.
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-cream-dark">
            <p className="text-xs text-stone-lighter">Version 1.0.0 (Phase 1)</p>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card p-6 border-terracotta/20">
          <h2 className="font-heading text-lg font-semibold text-terracotta mb-4">
            Danger Zone
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-cream-dark">
              <div>
                <p className="font-medium text-stone-800">Sign Out</p>
                <p className="text-sm text-stone-light">
                  Sign out of your account on this device
                </p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="btn btn-secondary py-2 px-4"
              >
                Sign Out
              </button>
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-terracotta">Delete Account</p>
                <p className="text-sm text-stone-light">
                  Permanently delete your account and all data
                </p>
              </div>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="btn py-2 px-4 bg-terracotta-light/20 text-terracotta hover:bg-terracotta hover:text-white transition-colors"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setShowDeleteConfirm(false)}
          />
          <div className="relative bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="w-12 h-12 rounded-full bg-terracotta-light/20 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-6 h-6 text-terracotta" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="font-heading text-xl font-semibold text-stone-800 text-center mb-2">
              Delete Account?
            </h2>
            <p className="text-stone-light text-center text-sm mb-6">
              This action cannot be undone. All your photos, posts, and data will be permanently deleted.
            </p>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                className="btn flex-1 bg-terracotta text-white hover:bg-terracotta-dark"
                disabled
              >
                Delete (Coming Soon)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
