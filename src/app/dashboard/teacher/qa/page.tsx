import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MessageSquare, ThumbsUp, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { answerQuestion, moderateQuestion } from '@/lib/actions/question';
import { revalidatePath } from 'next/cache';

async function getQAData() {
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
    return { session: null, questions: [] };
  }

  const questions = await prisma.question.findMany({
    where: {
      sessionId: activeSession.id,
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
        },
      },
      team: {
        select: {
          id: true,
          teamNumber: true,
          name: true,
        },
      },
      _count: {
        select: {
          upvotes: true,
        },
      },
    },
    orderBy: [
      { status: 'asc' },
      { createdAt: 'desc' },
    ],
  });

  return {
    session: activeSession,
    questions,
  };
}

export default async function QAPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const { session, questions } = await getQAData();

  const pendingCount = questions.filter((q) => q.status === 'PENDING').length;
  const approvedCount = questions.filter((q) => q.status === 'APPROVED').length;
  const answeredCount = questions.filter((q) => q.status === 'ANSWERED').length;

  return (
    <div>
      <DashboardHeader
        title="Q&A Management"
        description="Review and answer student questions"
      />

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pending</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {pendingCount}
              <Clock className="h-5 w-5 text-yellow-600" />
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Approved</CardDescription>
            <CardTitle className="text-2xl">{approvedCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Answered</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {answeredCount}
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {!session ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No active session</p>
          </CardContent>
        </Card>
      ) : questions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No questions submitted yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {questions.map((question) => (
            <Card key={question.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Team {question.team.teamNumber}
                      {question.team.name && ` - ${question.team.name}`}
                    </CardTitle>
                    <CardDescription>
                      By {question.author.name} • {new Date(question.createdAt).toLocaleString()}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="flex items-center gap-1">
                      <ThumbsUp className="h-3 w-3" />
                      {question._count.upvotes}
                    </Badge>
                    {question.status === 'PENDING' && (
                      <Badge variant="warning">Pending</Badge>
                    )}
                    {question.status === 'APPROVED' && (
                      <Badge variant="success">Approved</Badge>
                    )}
                    {question.status === 'ANSWERED' && (
                      <Badge variant="success">Answered</Badge>
                    )}
                    {question.status === 'REJECTED' && (
                      <Badge variant="destructive">Rejected</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm mb-4">{question.question}</p>

                {question.answer ? (
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs font-medium text-green-700 mb-1">Answer:</p>
                    <p className="text-sm">{question.answer}</p>
                    {question.answeredAt && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Answered {new Date(question.answeredAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <form
                      action={async (formData: FormData) => {
                        'use server';
                        await answerQuestion(question.id, formData);
                        revalidatePath('/dashboard/teacher/qa');
                      }}
                      className="space-y-3"
                    >
                      <div className="space-y-2">
                        <Label htmlFor={`answer-${question.id}`}>Your Answer</Label>
                        <Textarea
                          id={`answer-${question.id}`}
                          name="answer"
                          placeholder="Type your answer..."
                          rows={3}
                          required
                        />
                      </div>
                      <Button type="submit" size="sm">
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Answer & Approve
                      </Button>
                    </form>
                    <form
                      action={async (formData: FormData) => {
                        'use server';
                        await moderateQuestion(question.id, formData);
                        revalidatePath('/dashboard/teacher/qa');
                      }}
                    >
                      <input type="hidden" name="status" value="REJECTED" />
                      <Button type="submit" variant="outline" size="sm">
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                    </form>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
