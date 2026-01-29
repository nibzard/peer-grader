'use server';

import { prisma } from '@/lib/db';
import { gradeSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { GradingDimension, GradeStatus } from '@prisma/client';

// Calculate weighted score for a grade
function calculateTotalScore(scores: Record<GradingDimension, number>): number {
  const weights: Record<GradingDimension, number> = {
    CONTENT_QUALITY: 0.20,
    PRESENTATION_DELIVERY: 0.15,
    VISUAL_DESIGN: 0.15,
    ORGANIZATION: 0.15,
    QA_HANDLING: 0.15,
    TEAMWORK: 0.10,
    TECHNICAL_IMPLEMENTATION: 0.10,
  };

  let total = 0;
  for (const [dimension, score] of Object.entries(scores)) {
    total += score * weights[dimension as GradingDimension];
  }

  return Math.round(total * 100) / 100; // Round to 2 decimal places
}

export async function saveGrade(teamId: string, formData: FormData, isDraft = false) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  // Check if grading is allowed
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      session: true,
      members: true,
    },
  });

  if (!team) {
    return { success: false, error: 'Team not found' };
  }

  // Check self-grading prevention
  if (!team.session.allowSelfGrading) {
    const isOnTeam = team.members.some((m) => m.userId === session.user.id);
    if (isOnTeam) {
      return { success: false, error: 'Cannot grade your own team' };
    }
  }

  const validatedFields = gradeSchema.safeParse({
    teamId,
    scores: {
      CONTENT_QUALITY: Number(formData.get('scores.CONTENT_QUALITY')),
      PRESENTATION_DELIVERY: Number(formData.get('scores.PRESENTATION_DELIVERY')),
      VISUAL_DESIGN: Number(formData.get('scores.VISUAL_DESIGN')),
      ORGANIZATION: Number(formData.get('scores.ORGANIZATION')),
      QA_HANDLING: Number(formData.get('scores.QA_HANDLING')),
      TEAMWORK: Number(formData.get('scores.TEAMWORK')),
      TECHNICAL_IMPLEMENTATION: Number(formData.get('scores.TECHNICAL_IMPLEMENTATION')),
    },
    strengths: formData.get('strengths'),
    improvements: formData.get('improvements'),
    comments: formData.get('comments') || undefined,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  const { scores, strengths, improvements, comments } = validatedFields.data;
  const totalScore = calculateTotalScore(scores);

  try {
    // Check if grade already exists
    const existingGrade = await prisma.grade.findUnique({
      where: {
        sessionId_teamId_graderId: {
          sessionId: team.sessionId,
          teamId,
          graderId: session.user.id,
        },
      },
    });

    let grade;

    if (existingGrade) {
      // Update existing grade
      grade = await prisma.grade.update({
        where: { id: existingGrade.id },
        data: {
          strengths: isDraft ? null : strengths,
          improvements: isDraft ? null : improvements,
          comments: isDraft ? null : comments,
          totalScore: isDraft ? null : totalScore,
          status: isDraft ? GradeStatus.DRAFT : GradeStatus.SUBMITTED,
          submittedAt: isDraft ? null : new Date(),
          scores: {
            deleteMany: {},
            create: Object.entries(scores).map(([dimension, score]) => ({
              dimension: dimension as GradingDimension,
              score,
            })),
          },
        },
      });
    } else {
      // Create new grade
      grade = await prisma.grade.create({
        data: {
          sessionId: team.sessionId,
          teamId,
          graderId: session.user.id,
          strengths: isDraft ? null : strengths,
          improvements: isDraft ? null : improvements,
          comments: isDraft ? null : comments,
          totalScore: isDraft ? null : totalScore,
          status: isDraft ? GradeStatus.DRAFT : GradeStatus.SUBMITTED,
          submittedAt: isDraft ? null : new Date(),
          scores: {
            create: Object.entries(scores).map(([dimension, score]) => ({
              dimension: dimension as GradingDimension,
              score,
            })),
          },
        },
      });
    }

    revalidatePath(`/dashboard/student/grades/${team.sessionId}`);
    revalidatePath(`/dashboard/teacher/analytics/${team.sessionId}`);
    return {
      success: true,
      data: grade,
      message: isDraft ? 'Draft saved' : 'Grade submitted successfully',
    };
  } catch (error) {
    console.error('Save grade error:', error);
    return { success: false, error: 'Failed to save grade' };
  }
}

export async function submitGrade(teamId: string, formData: FormData) {
  return saveGrade(teamId, formData, false);
}

export async function saveDraft(teamId: string, formData: FormData) {
  return saveGrade(teamId, formData, true);
}

export async function getGradingQueue(sessionId: string) {
  const userSession = await auth();

  if (!userSession?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        teams: {
          include: {
            project: true,
            members: true,
            grades: {
              where: {
                graderId: userSession.user.id,
              },
            },
          },
          orderBy: {
            teamNumber: 'asc',
          },
        },
      },
    });

    if (!session) {
      return { success: false, error: 'Session not found' };
    }

    // Filter teams based on self-grading rules
    const availableTeams = session.teams.filter((team) => {
      if (session.allowSelfGrading) {
        return true;
      }
      const isOnTeam = team.members.some((m) => m.userId === userSession.user.id);
      return !isOnTeam;
    });

    return {
      success: true,
      data: {
        session: {
          id: session.id,
          name: session.name,
          anonymousGrading: session.anonymousGrading,
          allowSelfGrading: session.allowSelfGrading,
          minGradesPerTeam: session.minGradesPerTeam,
          maxGradesPerTeam: session.maxGradesPerTeam,
          deadline: session.deadline,
        },
        teams: availableTeams.map((team) => ({
          id: team.id,
          teamNumber: team.teamNumber,
          name: team.name,
          project: team.project,
          hasGraded: team.grades.length > 0,
          gradeStatus: team.grades[0]?.status || null,
        })),
      },
    };
  } catch (error) {
    console.error('Get grading queue error:', error);
    return { success: false, error: 'Failed to fetch grading queue' };
  }
}

export async function getGrade(gradeId: string) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const grade = await prisma.grade.findUnique({
      where: { id: gradeId },
      include: {
        team: {
          include: {
            project: true,
          },
        },
        grader: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        scores: true,
      },
    });

    if (!grade) {
      return { success: false, error: 'Grade not found' };
    }

    // Check authorization
    const isTeacher = session.user.role === 'TEACHER' || session.user.role === 'ADMIN';
    const isOwner = grade.graderId === session.user.id;

    // For students, only show their own grades
    // For teachers, show all grades
    if (!isTeacher && !isOwner) {
      return { success: false, error: 'Unauthorized' };
    }

    return { success: true, data: grade };
  } catch (error) {
    console.error('Get grade error:', error);
    return { success: false, error: 'Failed to fetch grade' };
  }
}

export async function getTeamGrades(teamId: string, sessionId: string) {
  const userSession = await auth();

  if (!userSession?.user) {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        members: true,
      },
    });

    if (!team) {
      return { success: false, error: 'Team not found' };
    }

    const isTeacher = userSession.user.role === 'TEACHER' || userSession.user.role === 'ADMIN';
    const isMember = team.members.some((m) => m.userId === userSession.user.id);

    if (!isTeacher && !isMember) {
      return { success: false, error: 'Unauthorized' };
    }

    const grades = await prisma.grade.findMany({
      where: {
        sessionId,
        teamId,
        status: GradeStatus.SUBMITTED,
      },
      include: {
        scores: true,
        grader: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        totalScore: 'desc',
      },
    });

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        anonymousGrading: true,
      },
    });

    // Anonymize graders if anonymous grading is enabled and user is not a teacher
    const anonymizedGrades = grades.map((grade) => ({
      ...grade,
      grader: session?.anonymousGrading && !isTeacher
        ? { id: '', name: 'Anonymous Peer', email: '' }
        : grade.grader,
    }));

    return { success: true, data: anonymizedGrades };
  } catch (error) {
    console.error('Get team grades error:', error);
    return { success: false, error: 'Failed to fetch team grades' };
  }
}

export async function deleteGrade(gradeId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const grade = await prisma.grade.delete({
      where: { id: gradeId },
    });

    revalidatePath(`/dashboard/teacher/analytics/${grade.sessionId}`);
    return { success: true, message: 'Grade deleted successfully' };
  } catch (error) {
    console.error('Delete grade error:', error);
    return { success: false, error: 'Failed to delete grade' };
  }
}
