'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';

interface MobileHeaderProps {
  circles?: Array<{
    id: string;
    name: string;
  }>;
}

export function MobileHeader({ circles = [] }: MobileHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();

  const navItems = [
    { name: 'My Circles', href: '/circles' },
    { name: 'Invite Friends', href: '/invites' },
    { name: 'Settings', href: '/settings' },
  ];

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-cream-dark">
        <div className="flex items-center justify-between px-4 py-3">
          <Link href="/circles" className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-sage flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <span className="font-heading text-lg font-bold text-stone-800">Family Circles</span>
          </Link>

          <button
            onClick={() => setMenuOpen(true)}
            className="p-2 text-stone-light hover:bg-cream-dark rounded-lg"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-xl flex flex-col">
            {/* Close button */}
            <div className="flex items-center justify-between p-4 border-b border-cream-dark">
              <span className="font-heading font-bold text-stone-800">Menu</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-2 text-stone-light hover:bg-cream-dark rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'block px-4 py-3 rounded-lg transition-colors',
                    pathname === item.href
                      ? 'bg-sage-light/30 text-sage-dark font-medium'
                      : 'text-stone-light hover:bg-cream-dark'
                  )}
                >
                  {item.name}
                </Link>
              ))}

              {/* Circles List */}
              {circles.length > 0 && (
                <div className="mt-6 pt-6 border-t border-cream-dark">
                  <h3 className="px-4 text-xs font-semibold text-stone-lighter uppercase tracking-wider mb-2">
                    Your Circles
                  </h3>
                  {circles.map((circle) => (
                    <Link
                      key={circle.id}
                      href={`/circles/${circle.id}`}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        'flex items-center space-x-3 px-4 py-2.5 rounded-lg transition-colors',
                        pathname === `/circles/${circle.id}`
                          ? 'bg-sage-light/30 text-sage-dark font-medium'
                          : 'text-stone-light hover:bg-cream-dark'
                      )}
                    >
                      <div className="w-8 h-8 rounded-full bg-sky-light/50 flex items-center justify-center text-sky-dark text-sm font-medium">
                        {circle.name.charAt(0)}
                      </div>
                      <span className="truncate">{circle.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </nav>

            {/* User Section */}
            <div className="p-4 border-t border-cream-dark">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-terracotta-light flex items-center justify-center text-white font-medium">
                  {session?.user?.name?.charAt(0) || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-800 truncate">
                    {session?.user?.name}
                  </p>
                  <p className="text-xs text-stone-lighter truncate">
                    {session?.user?.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="w-full btn btn-secondary"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
