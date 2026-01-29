import { auth } from '@/lib/auth';
import { UserRole } from '@prisma/client';
import { redirect } from 'next/navigation';

export async function getCurrentUser() {
  const session = await auth();
  return session?.user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}

export async function requireTeacher() {
  const user = await requireAuth();
  if (user.role !== UserRole.TEACHER && user.role !== UserRole.ADMIN) {
    redirect('/dashboard');
  }
  return user;
}

export async function requireStudent() {
  const user = await requireAuth();
  if (user.role !== UserRole.STUDENT) {
    redirect('/dashboard/teacher');
  }
  return user;
}

export function isTeacher(user?: { role?: string } | null): boolean {
  return user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN;
}

export function isStudent(user?: { role?: string } | null): boolean {
  return user?.role === UserRole.STUDENT;
}

export function isAdmin(user?: { role?: string } | null): boolean {
  return user?.role === UserRole.ADMIN;
}

export function canManageSession(user?: { role?: string } | null): boolean {
  return isTeacher(user);
}

export function canGradeTeams(user?: { role?: string } | null): boolean {
  return user?.role === UserRole.STUDENT || isTeacher(user);
}

export function canViewAllGrades(user?: { role?: string } | null): boolean {
  return isTeacher(user);
}

export function canViewOwnTeamGrades(user?: { role?: string } | null): boolean {
  return isStudent(user);
}
