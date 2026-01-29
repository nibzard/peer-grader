'use server';

import { prisma } from '@/lib/db';
import { teamSchema, projectSchema, addTeamMemberSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';

export async function createTeam(sessionId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = teamSchema.safeParse({
    teamNumber: Number(formData.get('teamNumber')),
    name: formData.get('name') || undefined,
    presentationSlot: formData.get('presentationSlot') || undefined,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const team = await prisma.team.create({
      data: {
        sessionId,
        ...validatedFields.data,
      },
    });

    revalidatePath(`/dashboard/teacher/sessions/${sessionId}`);
    return { success: true, data: team };
  } catch (error) {
    console.error('Create team error:', error);
    return { success: false, error: 'Failed to create team' };
  }
}

export async function updateTeam(teamId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = teamSchema.partial().safeParse({
    name: formData.get('name') || undefined,
    presentationSlot: formData.get('presentationSlot') || undefined,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const team = await prisma.team.update({
      where: { id: teamId },
      data: validatedFields.data,
    });

    revalidatePath(`/dashboard/teacher/sessions/${team.sessionId}`);
    return { success: true, data: team };
  } catch (error) {
    console.error('Update team error:', error);
    return { success: false, error: 'Failed to update team' };
  }
}

export async function deleteTeam(teamId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const team = await prisma.team.delete({
      where: { id: teamId },
    });

    revalidatePath(`/dashboard/teacher/sessions/${team.sessionId}`);
    return { success: true, message: 'Team deleted successfully' };
  } catch (error) {
    console.error('Delete team error:', error);
    return { success: false, error: 'Failed to delete team' };
  }
}

export async function addTeamMember(teamId: string, formData: FormData) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = addTeamMemberSchema.safeParse({
    email: formData.get('email'),
    role: formData.get('role') || 'MEMBER',
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: validatedFields.data.email },
    });

    if (!user) {
      return { success: false, error: 'User not found' };
    }

    // Check if user is already on the team
    const existingMember = await prisma.teamMember.findUnique({
      where: {
        teamId_userId: {
          teamId,
          userId: user.id,
        },
      },
    });

    if (existingMember) {
      return { success: false, error: 'User is already a member of this team' };
    }

    const teamMember = await prisma.teamMember.create({
      data: {
        teamId,
        userId: user.id,
        role: validatedFields.data.role as any,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    revalidatePath(`/dashboard/teacher/sessions/${teamId}`);
    return { success: true, data: teamMember };
  } catch (error) {
    console.error('Add team member error:', error);
    return { success: false, error: 'Failed to add team member' };
  }
}

export async function removeTeamMember(teamMemberId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const teamMember = await prisma.teamMember.delete({
      where: { id: teamMemberId },
    });

    revalidatePath(`/dashboard/teacher/sessions/${teamMember.teamId}`);
    return { success: true, message: 'Team member removed successfully' };
  } catch (error) {
    console.error('Remove team member error:', error);
    return { success: false, error: 'Failed to remove team member' };
  }
}

export async function updateProject(teamId: string, formData: FormData) {
  const session = await auth();

  // Check if user is authorized (teacher or team member)
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: true,
    },
  });

  if (!team) {
    return { success: false, error: 'Team not found' };
  }

  const isTeacher = session?.user?.role === 'TEACHER' || session?.user?.role === 'ADMIN';
  const isMember = team.members.some((m) => m.userId === session?.user?.id);

  if (!isTeacher && !isMember) {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = projectSchema.safeParse({
    title: formData.get('title'),
    description: formData.get('description') || undefined,
    techStack: formData.get('techStack') || undefined,
    githubUrl: formData.get('githubUrl') || '',
    demoUrl: formData.get('demoUrl') || '',
    slidesUrl: formData.get('slidesUrl') || '',
    otherUrls: formData.get('otherUrls') || undefined,
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  try {
    const project = await prisma.project.upsert({
      where: { teamId },
      update: validatedFields.data,
      create: {
        teamId,
        ...validatedFields.data,
      },
    });

    revalidatePath(`/dashboard/team/projects/${teamId}`);
    return { success: true, data: project };
  } catch (error) {
    console.error('Update project error:', error);
    return { success: false, error: 'Failed to update project' };
  }
}

export async function getUserTeam(userId: string, sessionId: string) {
  try {
    const teamMembership = await prisma.teamMember.findFirst({
      where: {
        userId,
        team: {
          sessionId,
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

    if (!teamMembership) {
      return { success: false, error: 'User is not a member of any team in this session' };
    }

    return { success: true, data: teamMembership.team };
  } catch (error) {
    console.error('Get user team error:', error);
    return { success: false, error: 'Failed to fetch user team' };
  }
}
