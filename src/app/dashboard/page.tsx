import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, FileText, ClipboardCheck, Clock, TrendingUp, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

async function getDashboardData(userId: string, userRole: string) {
  if (userRole === 'TEACHER' || userRole === 'ADMIN') {
    const [sessions, teams, grades, users] = await Promise.all([
      prisma.session.count({ where: { isActive: true } }),
      prisma.team.count(),
      prisma.grade.count({ where: { status: 'SUBMITTED' } }),
      prisma.user.count({ where: { role: 'STUDENT' } }),
    ]);

    return {
      role: 'teacher',
      stats: { sessions, teams, grades, users },
    };
  }

  // For students, get their team info and grading progress
  const teamMembership = await prisma.teamMember.findFirst({
    where: { userId },
    include: {
      team: {
        include: {
          project: true,
          session: true,
          grades: {
            where: { status: 'SUBMITTED' },
          },
        },
      },
    },
  });

  const activeSession = teamMembership?.team.session
    ? await prisma.session.findFirst({
        where: { isActive: true },
        include: {
          teams: {
            include: {
              members: {
                where: { userId },
              },
              grades: {
                where: { graderId: userId },
              },
            },
          },
        },
      })
    : null;

  const gradesToSubmit = activeSession?.teams.filter(
    (team) => !activeSession.allowSelfGrading && team.members.some((m) => m.userId === userId)
      ? false
      : team.grades.length === 0
  ).length || 0;

  const gradesSubmitted = activeSession?.teams.filter(
    (team) => team.grades.length > 0
  ).length || 0;

  return {
    role: 'student',
    team: teamMembership?.team || null,
    project: teamMembership?.team.project || null,
    gradesReceived: teamMembership?.team.grades.length || 0,
    avgScore: teamMembership?.team.grades.length
      ? teamMembership.team.grades.reduce((sum, g) => sum + (g.totalScore || 0), 0) / teamMembership.team.grades.length
      : null,
    gradesToSubmit,
    gradesSubmitted,
    activeSession: activeSession || null,
  };
}

export default async function DashboardPage() {
  const user = await auth();

  if (!user?.user) {
    redirect('/login');
  }

  const data = await getDashboardData(user.user.id, user.user.role);

  if (data.role === 'teacher') {
    const stats = data.stats!;
    return (
      <div>
        <DashboardHeader
          title="Teacher Dashboard"
          description="Manage sessions, view analytics, and track student progress"
          actions={
            <Link href="/dashboard/teacher/sessions/new">
              <Button>Create Session</Button>
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.sessions}</div>
              <p className="text-xs text-muted-foreground">Currently active grading sessions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Teams</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.teams}</div>
              <p className="text-xs text-muted-foreground">Teams across all sessions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Grades Submitted</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.grades}</div>
              <p className="text-xs text-muted-foreground">Total peer evaluations</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Students</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.users}</div>
              <p className="text-xs text-muted-foreground">Registered students</p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/dashboard/teacher/sessions">
              <Card className="hover:bg-accent cursor-pointer transition-colors">
                <CardHeader>
                  <CardTitle>Manage Sessions</CardTitle>
                  <CardDescription>Create and manage grading sessions</CardDescription>
                </CardHeader>
              </Card>
            </Link>
            <Link href="/dashboard/teacher/analytics">
              <Card className="hover:bg-accent cursor-pointer transition-colors">
                <CardHeader>
                  <CardTitle>View Analytics</CardTitle>
                  <CardDescription>Grade distributions and participation tracking</CardDescription>
                </CardHeader>
              </Card>
            </Link>
            <Link href="/dashboard/teacher/users">
              <Card className="hover:bg-accent cursor-pointer transition-colors">
                <CardHeader>
                  <CardTitle>Manage Users</CardTitle>
                  <CardDescription>Add students and manage accounts</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Student dashboard
  return (
    <div>
      <DashboardHeader
        title="Student Dashboard"
        description="View your team, manage projects, and grade presentations"
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">My Team</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.team?.name || `Team ${data.team?.teamNumber}`}</div>
            <p className="text-xs text-muted-foreground">Your assigned team</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Grades Received</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.gradesReceived}</div>
            <p className="text-xs text-muted-foreground">
              {data.avgScore ? `Avg: ${data.avgScore.toFixed(1)}/100` : 'No grades yet'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Grades to Submit</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.gradesToSubmit}</div>
            <p className="text-xs text-muted-foreground">Pending evaluations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Grades Submitted</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.gradesSubmitted}</div>
            <p className="text-xs text-muted-foreground">Completed evaluations</p>
          </CardContent>
        </Card>
      </div>

      {data.team && data.project && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold mb-4">My Project</h2>
          <Card>
            <CardHeader>
              <CardTitle>{data.project.title}</CardTitle>
              {data.project.techStack && (
                <CardDescription>Tech Stack: {data.project.techStack}</CardDescription>
              )}
            </CardHeader>
            {data.project.description && (
              <CardContent>
                <p className="text-sm text-muted-foreground">{data.project.description}</p>
              </CardContent>
            )}
          </Card>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/dashboard/student/grades">
            <Card className="hover:bg-accent cursor-pointer transition-colors">
              <CardHeader>
                <CardTitle>Grade Presentations</CardTitle>
                <CardDescription>Evaluate other team presentations</CardDescription>
              </CardHeader>
            </Card>
          </Link>
          <Link href="/dashboard/team/projects">
            <Card className="hover:bg-accent cursor-pointer transition-colors">
              <CardHeader>
                <CardTitle>Manage Project</CardTitle>
                <CardDescription>Update your project information</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
