import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Plus, Settings, Edit2 } from 'lucide-react';
import Link from 'next/link';
import { formatDateTime, formatTimeRemaining } from '@/lib/utils';
import { AddTeamMemberDialog } from '@/components/dashboard/add-team-member-dialog';
import { UpdateProjectDialog } from '@/components/dashboard/update-project-dialog';

async function getSessionData(sessionId: string) {
  return prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      teams: {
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
          _count: {
            select: {
              grades: true,
            },
          },
        },
        orderBy: {
          teamNumber: 'asc',
        },
      },
      gradingCriteria: {
        orderBy: {
          order: 'asc',
        },
      },
    },
  });
}

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const { id } = await params;
  const session = await getSessionData(id);

  if (!session) {
    return (
      <div>
        <DashboardHeader title="Session Not Found" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">This session does not exist.</p>
            <div className="mt-4">
              <Link href="/dashboard/teacher/sessions">
                <Button>Back to Sessions</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <DashboardHeader
        title={session.name}
        description={session.description || session.courseName || undefined}
      />

      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Teams</CardDescription>
            <CardTitle className="text-2xl">{session.teams.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grades</CardDescription>
            <CardTitle className="text-2xl">
              {session.teams.reduce((sum, team) => sum + team._count.grades, 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Deadline</CardDescription>
            <CardTitle className="text-sm">
              {session.deadline ? formatTimeRemaining(session.deadline) : 'No deadline'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grading</CardDescription>
            <CardTitle className="text-sm">
              {session.anonymousGrading ? <Badge>Anonymous</Badge> : <Badge variant="outline">Named</Badge>}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="teams">
        <TabsList>
          <TabsTrigger value="teams">Teams & Projects</TabsTrigger>
          <TabsTrigger value="criteria">Grading Criteria</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="teams" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Teams</h3>
            <AddTeamMemberDialog sessionId={session.id} teams={session.teams} />
          </div>

          <div className="grid gap-4">
            {session.teams.map((team) => (
              <Card key={team.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>
                        Team {team.teamNumber}
                        {team.name && ` - ${team.name}`}
                      </CardTitle>
                      <CardDescription>
                        {team.members.length} member{team.members.length !== 1 ? 's' : ''} •{' '}
                        {team._count.grades} grade{team._count.grades !== 1 ? 's' : ''} received
                      </CardDescription>
                    </div>
                    <UpdateProjectDialog team={team} project={team.project} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Team Members */}
                    <div>
                      <p className="text-sm font-medium mb-2">Team Members</p>
                      <div className="flex flex-wrap gap-2">
                        {team.members.map((member) => (
                          <Badge key={member.id} variant={member.role === 'LEADER' ? 'default' : 'secondary'}>
                            {member.user.name}
                            {member.role === 'LEADER' && ' (Leader)'}
                          </Badge>
                        ))}
                        {team.members.length === 0 && (
                          <p className="text-sm text-muted-foreground">No members yet</p>
                        )}
                      </div>
                    </div>

                    {/* Project Info */}
                    {team.project ? (
                      <div>
                        <p className="text-sm font-medium mb-1">Project: {team.project.title}</p>
                        {team.project.description && (
                          <p className="text-sm text-muted-foreground">{team.project.description}</p>
                        )}
                        {team.project.techStack && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Tech: {team.project.techStack}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No project info yet</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="criteria" className="space-y-4">
          <h3 className="text-lg font-semibold">Grading Criteria</h3>
          <div className="grid gap-4">
            {session.gradingCriteria.map((criteria) => (
              <Card key={criteria.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{criteria.description}</CardTitle>
                    <Badge>Weight: {(criteria.weight * 100).toFixed(0)}%</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-5 gap-2 text-xs">
                    <div>
                      <p className="font-medium">1 - Poor</p>
                      <p className="text-muted-foreground">{criteria.score1Desc}</p>
                    </div>
                    <div>
                      <p className="font-medium">2 - Fair</p>
                      <p className="text-muted-foreground">{criteria.score2Desc}</p>
                    </div>
                    <div>
                      <p className="font-medium">3 - Good</p>
                      <p className="text-muted-foreground">{criteria.score3Desc}</p>
                    </div>
                    <div>
                      <p className="font-medium">4 - Very Good</p>
                      <p className="text-muted-foreground">{criteria.score4Desc}</p>
                    </div>
                    <div>
                      <p className="font-medium">5 - Excellent</p>
                      <p className="text-muted-foreground">{criteria.score5Desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Session Settings</CardTitle>
              <CardDescription>Update session configuration</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Session editing coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
