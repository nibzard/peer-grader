'use server';

import { prisma } from '@/lib/db';
import { questionSchema, answerQuestionSchema, moderateQuestionSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { QuestionStatus } from '@prisma/client';

export async function submitQuestion(formData: FormData) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = questionSchema.safeParse({
    teamId: formData.get('teamId'),
    question: formData.get('question'),
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  const { teamId, question } = validatedFields.data;

  try {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      select: { sessionId: true },
    });

    if (!team) {
      return { success: false, error: 'Team not found' };
    }

    const newQuestion = await prisma.question.create({
      data: {
        sessionId: team.sessionId,
        teamId,
        authorId: session.user.id,
        question,
        status: QuestionStatus.PENDING,
      },
    });

    revalidatePath(`/dashboard/student/session/${team.sessionId}`);
    return { success: true, data: newQuestion, message: 'Question submitted successfully' };
  } catch (error) {
    console.error('Submit question error:', error);
    return { success: false, error: 'Failed to submit question' };
  }
}

export async function answerQuestion(questionId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = answerQuestionSchema.safeParse({
    questionId,
    answer: formData.get('answer'),
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const question = await prisma.question.update({
      where: { id: questionId },
      data: {
        answer: validatedFields.data.answer,
        answeredAt: new Date(),
        answeredBy: session.user.id,
        status: QuestionStatus.ANSWERED,
        isAnswered: true,
      },
    });

    revalidatePath(`/dashboard/teacher/session/${question.sessionId}`);
    return { success: true, data: question, message: 'Question answered successfully' };
  } catch (error) {
    console.error('Answer question error:', error);
    return { success: false, error: 'Failed to answer question' };
  }
}

export async function moderateQuestion(questionId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = moderateQuestionSchema.safeParse({
    questionId,
    status: formData.get('status'),
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const question = await prisma.question.update({
      where: { id: questionId },
      data: {
        status: validatedFields.data.status,
      },
    });

    revalidatePath(`/dashboard/teacher/session/${question.sessionId}`);
    return { success: true, data: question, message: 'Question status updated' };
  } catch (error) {
    console.error('Moderate question error:', error);
    return { success: false, error: 'Failed to update question status' };
  }
}

export async function upvoteQuestion(questionId: string) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    // Check if already upvoted
    const existingUpvote = await prisma.questionUpvote.findUnique({
      where: {
        questionId_userId: {
          questionId,
          userId: session.user.id,
        },
      },
    });

    if (existingUpvote) {
      // Remove upvote
      await prisma.questionUpvote.delete({
        where: { id: existingUpvote.id },
      });
      return { success: true, data: { upvoted: false }, message: 'Upvote removed' };
    } else {
      // Add upvote
      await prisma.questionUpvote.create({
        data: {
          questionId,
          userId: session.user.id,
        },
      });
      return { success: true, data: { upvoted: true }, message: 'Question upvoted' };
    }
  } catch (error) {
    console.error('Upvote question error:', error);
    return { success: false, error: 'Failed to upvote question' };
  }
}

export async function getQuestions(sessionId: string, teamId?: string) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const questions = await prisma.question.findMany({
      where: {
        sessionId,
        ...(teamId && { teamId }),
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

    // Check user's upvotes
    const userUpvotes = await prisma.questionUpvote.findMany({
      where: {
        userId: session.user.id,
        questionId: {
          in: questions.map((q) => q.id),
        },
      },
      select: {
        questionId: true,
      },
    });

    const upvoteSet = new Set(userUpvotes.map((u) => u.questionId));

    const questionsWithUpvoteInfo = questions.map((q) => ({
      ...q,
      userUpvoted: upvoteSet.has(q.id),
    }));

    return { success: true, data: questionsWithUpvoteInfo };
  } catch (error) {
    console.error('Get questions error:', error);
    return { success: false, error: 'Failed to fetch questions' };
  }
}

export async function deleteQuestion(questionId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const question = await prisma.question.delete({
      where: { id: questionId },
    });

    revalidatePath(`/dashboard/teacher/session/${question.sessionId}`);
    return { success: true, message: 'Question deleted successfully' };
  } catch (error) {
    console.error('Delete question error:', error);
    return { success: false, error: 'Failed to delete question' };
  }
}
