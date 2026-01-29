import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { submitQuestion } from '@/lib/actions/question';
import { MessageSquare } from 'lucide-react';

async function getQuestionData(userId: string) {
  const activeSession = await prisma.session.findFirst({
    where: { isActive: true },
    include: {
      teams: {
        select: {
          id: true,
          teamNumber: true,
          name: true,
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

  return {
    session: {
      id: activeSession.id,
      name: activeSession.name,
    },
    teams: activeSession.teams,
  };
}

export default async function QuestionsPage() {
  const user = await auth();

  if (!user?.user || user.user.role !== 'STUDENT') {
    redirect('/dashboard');
  }

  const { session, teams } = await getQuestionData(user.user.id);

  if (!session) {
    return (
      <div>
        <DashboardHeader title="Submit Questions" description="No active sessions" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">There are no active grading sessions right now.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <DashboardHeader
        title={session.name}
        description="Ask questions about team presentations"
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Submit a Question
          </CardTitle>
          <CardDescription>
            Ask a question about a team&apos;s presentation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={async (formData: FormData) => {
            'use server';
            const result = await submitQuestion(formData);
            if (!result.success) {
              console.error('Failed to submit question:', result.error);
            }
          }} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="teamId">Select Team *</Label>
              <select
                id="teamId"
                name="teamId"
                required
                className="w-full px-3 py-2 border rounded-md bg-background"
              >
                <option value="">Choose a team...</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    Team {team.teamNumber}
                    {team.name && ` - ${team.name}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="question">Your Question *</Label>
              <Textarea
                id="question"
                name="question"
                placeholder="Type your question about the presentation..."
                rows={5}
                required
                minLength={10}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                Minimum 10 characters, maximum 500 characters
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="submit">Submit Question</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Q&A Guidelines</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Be respectful and constructive in your questions
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Questions should be relevant to the presentation topic
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              One question per submission - submit multiple if needed
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              Questions will be reviewed by the instructor before being displayed
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
