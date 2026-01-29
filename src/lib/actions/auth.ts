'use server';

import { prisma } from '@/lib/db';
import { hashPassword } from '@/lib/auth';
import { registerSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';

export async function registerUser(formData: FormData) {
  const session = await auth();

  // Only teachers can create new users
  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  const validatedFields = registerSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    name: formData.get('name'),
  });

  if (!validatedFields.success) {
    return { success: false, error: validatedFields.error.flatten().fieldErrors };
  }

  const { email, password, name } = validatedFields.data;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { success: false, error: 'User already exists' };
    }

    const passwordHash = await hashPassword(password);

    await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        role: 'STUDENT',
      },
    });

    revalidatePath('/dashboard/teacher/users');
    return { success: true, message: 'User created successfully' };
  } catch (error) {
    console.error('Registration error:', error);
    return { success: false, error: 'Failed to create user' };
  }
}

export async function getAllUsers() {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            teamMemberships: true,
            grades: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return { success: true, data: users };
  } catch (error) {
    console.error('Get users error:', error);
    return { success: false, error: 'Failed to fetch users' };
  }
}

export async function deleteUser(userId: string) {
  const session = await auth();

  if (session?.user?.role !== 'TEACHER' && session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  if (session?.user?.id === userId) {
    return { success: false, error: 'Cannot delete your own account' };
  }

  try {
    await prisma.user.delete({
      where: { id: userId },
    });

    revalidatePath('/dashboard/teacher/users');
    return { success: true, message: 'User deleted successfully' };
  } catch (error) {
    console.error('Delete user error:', error);
    return { success: false, error: 'Failed to delete user' };
  }
}

export async function updateUserRole(userId: string, role: string) {
  const session = await auth();

  if (session?.user?.role !== 'ADMIN') {
    return { success: false, error: 'Unauthorized' };
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
    });

    revalidatePath('/dashboard/teacher/users');
    return { success: true, message: 'User role updated successfully' };
  } catch (error) {
    console.error('Update user role error:', error);
    return { success: false, error: 'Failed to update user role' };
  }
}
