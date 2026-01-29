import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Clock, Users, FileText, Settings, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { formatDateTime, formatTimeRemaining } from '@/lib/utils';
import { deleteSession } from '@/lib/actions/session';

async function getSessions() {
  return prisma.session.findMany({
    include: {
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

export default async function SessionsPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const sessions = await getSessions();

  return (
    <div>
      <DashboardHeader
        title="Grading Sessions"
        description="Manage your grading sessions and deadlines"
        actions={
          <Link href="/dashboard/teacher/sessions/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Session
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4">
        {sessions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No sessions yet</h3>
              <p className="text-muted-foreground text-center mb-4">
                Create your first grading session to get started
              </p>
              <Link href="/dashboard/teacher/sessions/new">
                <Button>Create Session</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          sessions.map((session) => (
            <Card key={session.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {session.name}
                      {!session.isActive && <Badge variant="secondary">Inactive</Badge>}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {session.courseName && `${session.courseName} • `}
                      {session._count.teams} teams • {session._count.grades} grades submitted
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/dashboard/teacher/sessions/${session.id}`}>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    </Link>
                    <form action={async () => {
                      'use server';
                      await deleteSession(session.id);
                    }}>
                      <Button type="submit" variant="outline" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </form>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    {session.deadline && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        {formatTimeRemaining(session.deadline)}
                      </span>
                    )}
                    {session.anonymousGrading && (
                      <Badge variant="outline">Anonymous Grading</Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/dashboard/teacher/analytics/${session.id}`}>
                      <Button variant="outline" size="sm">
                        Analytics
                      </Button>
                    </Link>
                    <Link href={`/dashboard/teacher/sessions/${session.id}`}>
                      <Button size="sm">Manage</Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
