import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { GradingForm } from '@/components/grading/grading-form';
import Link from 'next/link';

async function getGradingQueue(userId: string) {
  const activeSession = await prisma.session.findFirst({
    where: { isActive: true },
    include: {
      teams: {
        include: {
          project: true,
          members: true,
          grades: {
            where: { graderId: userId },
          },
        },
        orderBy: {
          teamNumber: 'asc',
        },
      },
    },
  });

  if (!activeSession) {
    return { session: null, teams: [] };
  }

  // Filter teams based on self-grading rules
  const availableTeams = activeSession.teams.filter((team) => {
    if (activeSession.allowSelfGrading) {
      return true;
    }
    const isOnTeam = team.members.some((m) => m.userId === userId);
    return !isOnTeam;
  });

  return {
    session: {
      id: activeSession.id,
      name: activeSession.name,
      anonymousGrading: activeSession.anonymousGrading,
      allowSelfGrading: activeSession.allowSelfGrading,
      minGradesPerTeam: activeSession.minGradesPerTeam,
      maxGradesPerTeam: activeSession.maxGradesPerTeam,
      deadline: activeSession.deadline,
    },
    teams: availableTeams.map((team) => ({
      id: team.id,
      teamNumber: team.teamNumber,
      name: team.name,
      project: team.project,
      hasGraded: team.grades.length > 0,
      gradeStatus: team.grades[0]?.status || null,
    })),
  };
}

export default async function GradesPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const user = await auth();

  if (!user?.user || user.user.role !== 'STUDENT') {
    redirect('/dashboard');
  }

  const { session, teams } = await getGradingQueue(user.user.id);
  const params = await searchParams;
  const selectedTeamId = params.team;

  if (!session) {
    return (
      <div>
        <DashboardHeader title="Grade Presentations" description="No active sessions" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">There are no active grading sessions right now.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);

  if (selectedTeamId && selectedTeam) {
    return <GradingForm session={session} team={selectedTeam} />;
  }

  return (
    <div>
      <DashboardHeader
        title={session.name}
        description={
          session.deadline
            ? `Deadline: ${new Date(session.deadline).toLocaleString()}`
            : 'Grade your peers\' presentations'
        }
      />

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Teams</CardDescription>
            <CardTitle className="text-2xl">{teams.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grades Completed</CardDescription>
            <CardTitle className="text-2xl">
              {teams.filter((t) => t.hasGraded).length}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending</CardDescription>
            <CardTitle className="text-2xl">
              {teams.filter((t) => !t.hasGraded).length}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-4">
        {teams.map((team) => (
          <Card key={team.id} className={team.hasGraded ? 'opacity-60' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    Team {team.teamNumber}
                    {team.name && ` - ${team.name}`}
                  </CardTitle>
                  <CardDescription>
                    {team.project?.title || 'No project info'}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {team.hasGraded && (
                    <Badge variant="success">Completed</Badge>
                  )}
                  <Link href={`/dashboard/student/grades?team=${team.id}`}>
                    <Button variant={team.hasGraded ? 'outline' : 'default'}>
                      {team.hasGraded ? 'View/Edit' : 'Grade'}
                    </Button>
                  </Link>
                </div>
              </div>
            </CardHeader>
            {team.project && (
              <CardContent>
                {team.project.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {team.project.description}
                  </p>
                )}
                {team.project.techStack && (
                  <p className="text-xs text-muted-foreground mt-2">
                    <strong>Tech:</strong> {team.project.techStack}
                  </p>
                )}
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
