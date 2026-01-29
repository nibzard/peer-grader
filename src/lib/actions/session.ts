'use server';

import { prisma } from '@/lib/db';
import { sessionSchema, sessionUpdateSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { GradingDimension } from '@prisma/client';

const DEFAULT_CRITERIA = [
  {
    dimension: GradingDimension.CONTENT_QUALITY,
    weight: 0.20,
    description: 'Problem definition, solution viability, technical depth, and innovation',
    score1Desc: 'Lacks clear problem definition or viable solution',
    score2Desc: 'Basic problem definition with limited solution depth',
    score3Desc: 'Clear problem definition with adequate technical approach',
    score4Desc: 'Well-defined problem with solid technical depth and some innovation',
    score5Desc: 'Exceptional problem definition with innovative, technically sophisticated solution',
    order: 1,
  },
  {
    dimension: GradingDimension.PRESENTATION_DELIVERY,
    weight: 0.15,
    description: 'Voice clarity, eye contact, confidence, and time management',
    score1Desc: 'Difficult to hear, no eye contact, notably nervous',
    score2Desc: 'Somewhat clear, limited engagement, some nervousness',
    score3Desc: 'Clear delivery, decent engagement, reasonably confident',
    score4Desc: 'Very clear, engaging, confident with good pacing',
    score5Desc: 'Exceptionally polished, captivating, perfectly paced',
    order: 2,
  },
  {
    dimension: GradingDimension.VISUAL_DESIGN,
    weight: 0.15,
    description: 'Slide quality, visual aids, and overall readability',
    score1Desc: 'Poorly designed slides, hard to read, distracting',
    score2Desc: 'Basic design, some readability issues',
    score3Desc: 'Clean design with good readability',
    score4Desc: 'Professional design with effective visuals',
    score5Desc: 'Exceptionally polished visuals that enhance understanding',
    order: 3,
  },
  {
    dimension: GradingDimension.ORGANIZATION,
    weight: 0.15,
    description: 'Logical flow, transitions, and storytelling',
    score1Desc: 'Disorganized, lack of clear structure',
    score2Desc: 'Somewhat organized but with rough transitions',
    score3Desc: 'Well-organized with clear flow',
    score4Desc: 'Excellent structure with smooth transitions',
    score5Desc: 'Masterfully structured with compelling narrative',
    order: 4,
  },
  {
    dimension: GradingDimension.QA_HANDLING,
    weight: 0.15,
    description: 'Response quality and knowledge demonstrated during Q&A',
    score1Desc: 'Unable to answer questions effectively',
    score2Desc: 'Struggles with questions, limited knowledge shown',
    score3Desc: 'Answers most questions adequately',
    score4Desc: 'Handles questions well with good depth',
    score5Desc: 'Exceptional Q&A with deep insights and confidence',
    order: 5,
  },
  {
    dimension: GradingDimension.TEAMWORK,
    weight: 0.10,
    description: 'Coordination, seamless handoffs, and role clarity',
    score1Desc: 'Poor coordination, unclear roles, disjointed',
    score2Desc: 'Basic coordination with some awkward handoffs',
    score3Desc: 'Good coordination and clear roles',
    score4Desc: 'Excellent teamwork with seamless collaboration',
    score5Desc: 'Outstanding coordination, perfectly synchronized',
    order: 6,
  },
  {
    dimension: GradingDimension.TECHNICAL_IMPLEMENTATION,
    weight: 0.10,
    description: 'Code quality, demo effectiveness, and best practices',
    score1Desc: 'Demo fails, poor code quality evident',
    score2Desc: 'Demo works with issues, basic code quality',
    score3Desc: 'Successful demo with good code practices',
    score4Desc: 'Impressive demo with clean, well-structured code',
    score5Desc: 'Flawless demo demonstrating exceptional technical execution',
    order: 7,
  },
];

export async function createSession(formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = sessionSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description'),
    courseId: formData.get('courseId'),
    courseName: formData.get('courseName'),
    deadline: formData.get('deadline'),
    anonymousGrading: formData.get('anonymousGrading') === 'true',
    allowSelfGrading: formData.get('allowSelfGrading') === 'true',
    minGradesPerTeam: Number(formData.get('minGradesPerTeam')) || 1,
    maxGradesPerTeam: formData.get('maxGradesPerTeam') ? Number(formData.get('maxGradesPerTeam')) : null,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const newSession = await prisma.session.create({
      data: validatedFields.data,
    });

    // Create default grading criteria
    await prisma.gradingCriteria.createMany({
      data: DEFAULT_CRITERIA.map((criteria) => ({
        sessionId: newSession.id,
        ...criteria,
      })),
    });

    revalidatePath('/dashboard/teacher/sessions');
    return { success: true, data: newSession };
  } catch (error) {
    console.error('Create session error:', error);
    return { success: false, error: 'Failed to create session' };
  }
}

export async function updateSession(sessionId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = sessionUpdateSchema.safeParse({
    ...Object.fromEntries(formData),
    id: sessionId,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const updatedSession = await prisma.session.update({
      where: { id: sessionId },
      data: validatedFields.data,
    });

    revalidatePath('/dashboard/teacher/sessions');
    revalidatePath(`/dashboard/teacher/sessions/${sessionId}`);
    return { success: true, data: updatedSession };
  } catch (error) {
    console.error('Update session error:', error);
    return { success: false, error: 'Failed to update session' };
  }
}

export async function deleteSession(sessionId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await prisma.session.delete({
      where: { id: sessionId },
    });

    revalidatePath('/dashboard/teacher/sessions');
    return { success: true, message: 'Session deleted successfully' };
  } catch (error) {
    console.error('Delete session error:', error);
    return { success: false, error: 'Failed to delete session' };
  }
}

export async function getSessions(options?: { includeInactive?: boolean }) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const isTeacher = session.user.role === 'TEACHER' || session.user.role === 'ADMIN';

  try {
    const sessions = await prisma.session.findMany({
      where: options?.includeInactive ? undefined : { isActive: true },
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

    // For students, only return active sessions
    const filteredSessions = isTeacher
      ? sessions
      : sessions.filter((s) => s.isActive);

    return { success: true, data: filteredSessions };
  } catch (error) {
    console.error('Get sessions error:', error);
    return { success: false, error: 'Failed to fetch sessions' };
  }
}

export async function getSession(sessionId: string) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const sessionData = await prisma.session.findUnique({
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
        _count: {
          select: {
            grades: true,
          },
        },
      },
    });

    if (!sessionData) {
      return { success: false, error: 'Session not found' };
    }

    return { success: true, data: sessionData };
  } catch (error) {
    console.error('Get session error:', error);
    return { success: false, error: 'Failed to fetch session' };
  }
}
