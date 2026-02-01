import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import Link from 'next/link';

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (session?.user) {
    redirect('/circles');
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Hero Section */}
      <div className="max-w-6xl mx-auto px-4 py-16 lg:py-24">
        <div className="text-center">
          {/* Logo */}
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-sage mb-8">
            <svg
              className="w-10 h-10 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>

          <h1 className="font-heading text-4xl lg:text-6xl font-bold text-stone-800 mb-6">
            Family Circles
          </h1>

          <p className="text-xl lg:text-2xl text-stone-light max-w-2xl mx-auto mb-8">
            Share moments with your loved ones. Private, secure, and free from algorithms.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/login" className="btn btn-primary px-8 py-3 text-lg">
              Sign In
            </Link>
            <Link href="/signup" className="btn btn-secondary px-8 py-3 text-lg">
              Get Started
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-16">
          <div className="card p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-sage-light/30 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-7 h-7 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="font-heading text-xl font-semibold text-stone-800 mb-2">
              Private by Design
            </h3>
            <p className="text-stone-light">
              Invite-only access. No public profiles, no discovery. Your moments stay within your circles.
            </p>
          </div>

          <div className="card p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-sky-light/30 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-7 h-7 text-sky" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <h3 className="font-heading text-xl font-semibold text-stone-800 mb-2">
              No Algorithm
            </h3>
            <p className="text-stone-light">
              See everything in chronological order. No engagement optimization, no hidden content.
            </p>
          </div>

          <div className="card p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-terracotta-light/30 mx-auto mb-4 flex items-center justify-center">
              <svg className="w-7 h-7 text-terracotta" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="font-heading text-xl font-semibold text-stone-800 mb-2">
              Ad-Free Forever
            </h3>
            <p className="text-stone-light">
              No ads, no data selling. Your family photos are yours, not marketing material.
            </p>
          </div>
        </div>

        {/* How It Works */}
        <div className="mt-24">
          <h2 className="font-heading text-3xl font-bold text-stone-800 text-center mb-12">
            How It Works
          </h2>

          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-sage text-white mx-auto mb-4 flex items-center justify-center font-bold text-lg">
                1
              </div>
              <h3 className="font-medium text-stone-800 mb-1">Get Invited</h3>
              <p className="text-sm text-stone-light">
                Receive an invite code from family
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-sage text-white mx-auto mb-4 flex items-center justify-center font-bold text-lg">
                2
              </div>
              <h3 className="font-medium text-stone-800 mb-1">Create Circles</h3>
              <p className="text-sm text-stone-light">
                Make groups for different family branches
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-sage text-white mx-auto mb-4 flex items-center justify-center font-bold text-lg">
                3
              </div>
              <h3 className="font-medium text-stone-800 mb-1">Share Moments</h3>
              <p className="text-sm text-stone-light">
                Post photos and videos to your circles
              </p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-sage text-white mx-auto mb-4 flex items-center justify-center font-bold text-lg">
                4
              </div>
              <h3 className="font-medium text-stone-800 mb-1">Stay Connected</h3>
              <p className="text-sm text-stone-light">
                React, comment, and cherish together
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-24 pt-8 border-t border-cream-dark text-center">
          <p className="text-sm text-stone-lighter">
            Family Circles - Private photo sharing for families
          </p>
        </footer>
      </div>
    </div>
  );
}
