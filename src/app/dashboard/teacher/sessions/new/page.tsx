import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { createSession } from '@/lib/actions/session';
import Link from 'next/link';

async function handleCreateSession(formData: FormData) {
  'use server';
  const result = await createSession(formData);
  if (result.success) {
    redirect('/dashboard/teacher/sessions');
  }
  // If there's an error, we'll let the form handle it
}

export default async function NewSessionPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  return (
    <div>
      <DashboardHeader
        title="Create New Session"
        description="Set up a new grading session for student presentations"
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Session Details</CardTitle>
          <CardDescription>
            Configure the settings for this grading session
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleCreateSession} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Session Name *</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., Spring 2025 Final Presentations"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Brief description of this session..."
                rows={3}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="courseId">Course ID</Label>
                <Input
                  id="courseId"
                  name="courseId"
                  placeholder="e.g., CS401"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="courseName">Course Name</Label>
                <Input
                  id="courseName"
                  name="courseName"
                  placeholder="e.g., Software Engineering"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  name="deadline"
                  type="datetime-local"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minGradesPerTeam">Minimum Grades Per Team</Label>
                <Input
                  id="minGradesPerTeam"
                  name="minGradesPerTeam"
                  type="number"
                  min="1"
                  defaultValue="3"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="anonymousGrading"
                  name="anonymousGrading"
                  value="true"
                  className="h-4 w-4"
                />
                <Label htmlFor="anonymousGrading" className="cursor-pointer">
                  Enable anonymous grading (students won&apos;t see who graded them)
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="allowSelfGrading"
                  name="allowSelfGrading"
                  value="true"
                  className="h-4 w-4"
                />
                <Label htmlFor="allowSelfGrading" className="cursor-pointer">
                  Allow students to grade their own team (not recommended)
                </Label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Link href="/dashboard/teacher/sessions">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit">Create Session</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
