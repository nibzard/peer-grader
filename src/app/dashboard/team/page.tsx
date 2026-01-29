import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, FileText, Settings } from 'lucide-react';
import Link from 'next/link';
import { getTeamGrades } from '@/lib/actions/grade';

async function getUserTeamData(userId: string) {
  // Find active session
  const activeSession = await prisma.session.findFirst({
    where: { isActive: true },
    select: { id: true },
  });

  if (!activeSession) {
    return { session: null, team: null };
  }

  // Find user's team in active session
  const teamMember = await prisma.teamMember.findFirst({
    where: {
      userId,
      team: {
        sessionId: activeSession.id,
      },
    },
    include: {
      team: {
        include: {
          project: true,
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return {
    session: activeSession,
    team: teamMember?.team || null,
  };
}

export default async function TeamPage() {
  const user = await auth();

  if (!user?.user || user.user.role !== 'STUDENT') {
    redirect('/dashboard');
  }

  const { session, team } = await getUserTeamData(user.user.id);

  if (!session) {
    return (
      <div>
        <DashboardHeader title="My Team" description="No active sessions" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">There are no active sessions right now.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!team) {
    return (
      <div>
        <DashboardHeader title="My Team" description="You are not assigned to a team" />
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">
              You haven&apos;t been assigned to a team in the current session yet.
            </p>
            <p className="text-sm text-muted-foreground">
              Please contact your instructor to be assigned to a team.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Get grades for this team
  const gradesResult = await getTeamGrades(team.id, session.id);
  const grades = (gradesResult.success && gradesResult.data) ? gradesResult.data : [];

  const avgScore = grades.length > 0
    ? grades.reduce((sum, g) => sum + (g.totalScore || 0), 0) / grades.length
    : null;

  return (
    <div>
      <DashboardHeader
        title={`Team ${team.teamNumber}${team.name ? ` - ${team.name}` : ''}`}
        description="Manage your team and view peer evaluations"
      />

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Team Members</CardDescription>
            <CardTitle className="text-2xl">{team.members.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grades Received</CardDescription>
            <CardTitle className="text-2xl">{grades.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Score</CardDescription>
            <CardTitle className="text-2xl">
              {avgScore ? avgScore.toFixed(1) : 'N/A'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Team Members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Members
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {team.members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                >
                  <div>
                    <p className="font-medium">{member.user.name}</p>
                    <p className="text-sm text-muted-foreground">{member.user.email}</p>
                  </div>
                  {member.role === 'LEADER' && (
                    <Badge variant="default">Leader</Badge>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Project */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Project
              </CardTitle>
              <Link href={`/dashboard/team/projects`}>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {team.project ? (
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium">{team.project.title}</p>
                  {team.project.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {team.project.description}
                    </p>
                  )}
                </div>
                {team.project.techStack && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Tech Stack</p>
                    <p className="text-sm">{team.project.techStack}</p>
                  </div>
                )}
                <div className="flex gap-2 text-sm">
                  {team.project.githubUrl && (
                    <a
                      href={team.project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      GitHub
                    </a>
                  )}
                  {team.project.demoUrl && (
                    <a
                      href={team.project.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Demo
                    </a>
                  )}
                  {team.project.slidesUrl && (
                    <a
                      href={team.project.slidesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Slides
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-muted-foreground mb-4">No project information yet</p>
                <Link href="/dashboard/team/projects">
                  <Button size="sm">Add Project</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Grades Received */}
      {grades.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Peer Evaluations</CardTitle>
            <CardDescription>
              Feedback from other students
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {grades.map((grade) => (
                <div
                  key={grade.id}
                  className="p-4 border rounded-lg"
                >
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium">{grade.grader.name}</p>
                    <Badge variant="outline">{grade.totalScore?.toFixed(1)}/100</Badge>
                  </div>
                  {grade.strengths && (
                    <div className="mb-2">
                      <p className="text-xs font-medium text-green-700">Strengths</p>
                      <p className="text-sm text-muted-foreground">{grade.strengths}</p>
                    </div>
                  )}
                  {grade.improvements && (
                    <div>
                      <p className="text-xs font-medium text-orange-700">Areas for Improvement</p>
                      <p className="text-sm text-muted-foreground">{grade.improvements}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
