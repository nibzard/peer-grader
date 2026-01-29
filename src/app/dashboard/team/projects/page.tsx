import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { updateProject, getUserTeam } from '@/lib/actions/team';
import Link from 'next/link';

async function getProjectPageData(userId: string) {
  const activeSession = await prisma.session.findFirst({
    where: { isActive: true },
    select: { id: true },
  });

  if (!activeSession) {
    return { session: null, team: null };
  }

  const teamResult = await getUserTeam(userId, activeSession.id);

  return {
    session: activeSession,
    team: teamResult.success ? teamResult.data : null,
  };
}

export default async function ProjectPage() {
  const user = await auth();

  if (!user?.user || user.user.role !== 'STUDENT') {
    redirect('/dashboard');
  }

  const { session, team } = await getProjectPageData(user.user.id);

  if (!session || !team) {
    return (
      <div>
        <DashboardHeader title="My Project" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              {!session ? 'No active session' : 'You are not assigned to a team'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <DashboardHeader
        title="Edit Project"
        description={`Team ${team.teamNumber}${team.name ? ` - ${team.name}` : ''}`}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Project Information</CardTitle>
          <CardDescription>
            Update your team&apos;s project details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={async (formData) => {
            'use server';
            const result = await updateProject(team.id, formData);
            if (result.success) {
              redirect('/dashboard/team');
            }
          }} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Project Title *</Label>
              <Input
                id="title"
                name="title"
                defaultValue={team.project?.title || ''}
                placeholder="My Awesome Project"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                defaultValue={team.project?.description || ''}
                placeholder="Brief project description..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="techStack">Tech Stack</Label>
              <Input
                id="techStack"
                name="techStack"
                defaultValue={team.project?.techStack || ''}
                placeholder="React, Node.js, PostgreSQL..."
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="githubUrl">GitHub URL</Label>
                <Input
                  id="githubUrl"
                  name="githubUrl"
                  type="url"
                  defaultValue={team.project?.githubUrl || ''}
                  placeholder="https://github.com/..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="demoUrl">Demo URL</Label>
                <Input
                  id="demoUrl"
                  name="demoUrl"
                  type="url"
                  defaultValue={team.project?.demoUrl || ''}
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slidesUrl">Slides URL</Label>
                <Input
                  id="slidesUrl"
                  name="slidesUrl"
                  type="url"
                  defaultValue={team.project?.slidesUrl || ''}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Link href="/dashboard/team">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit">Save Project</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
