import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db, circleMemberships } from '@/db';
import { eq } from 'drizzle-orm';
import { Sidebar } from '@/components/sidebar';
import { MobileHeader } from '@/components/mobile-header';

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  // Fetch user's circles for navigation
  const memberships = await db.query.circleMemberships.findMany({
    where: eq(circleMemberships.userId, session.user.id),
    with: {
      circle: {
        columns: { id: true, name: true },
      },
    },
  });

  const circles = memberships.map((m) => ({
    id: m.circle.id,
    name: m.circle.name,
  }));

  return (
    <div className="min-h-screen bg-cream">
      {/* Mobile Header */}
      <MobileHeader circles={circles} />

      <div className="flex">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar circles={circles} />
        </div>

        {/* Main Content */}
        <main className="flex-1 min-h-screen">
          {children}
        </main>
      </div>
    </div>
  );
}
