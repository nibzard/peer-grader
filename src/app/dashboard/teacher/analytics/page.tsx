import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { prisma } from '@/lib/db';
import Link from 'next/link';
import { BarChart3 } from 'lucide-react';

async function getSessions() {
  return prisma.session.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      courseName: true,
      createdAt: true,
      _count: {
        select: {
          teams: true,
          grades: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

export default async function AnalyticsListPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const sessions = await getSessions();

  return (
    <div>
      <DashboardHeader
        title="Analytics"
        description="View grade distributions, participation tracking, and insights"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sessions.map((session) => (
          <Link key={session.id} href={`/dashboard/teacher/analytics/${session.id}`}>
            <Card className="hover:bg-accent cursor-pointer transition-colors h-full">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base">{session.name}</CardTitle>
                    <CardDescription>
                      {session.courseName || 'No course'}
                    </CardDescription>
                  </div>
                  <BarChart3 className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {session._count.teams} teams
                  </span>
                  <span className="font-medium">
                    {session._count.grades} grades
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}

        {sessions.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No sessions yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create a session first to view analytics
              </p>
              <Link href="/dashboard/teacher/sessions/new">
                <Button>Create Session</Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
