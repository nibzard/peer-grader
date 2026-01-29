import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { registerUser } from '@/lib/actions/auth';
import Link from 'next/link';

async function handleRegister(formData: FormData) {
  'use server';
  const result = await registerUser(formData);
  if (result.success) {
    redirect('/dashboard/teacher/users');
  }
}

export default async function NewUserPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  return (
    <div>
      <DashboardHeader
        title="Add New User"
        description="Create a new student or teacher account"
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>User Information</CardTitle>
          <CardDescription>
            Enter details for the new user
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleRegister} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                name="name"
                placeholder="John Doe"
                required
                minLength={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="student@peergrader.com"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="•••••••••"
                required
                minLength={6}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                placeholder="•••••••••"
                required
                minLength={6}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Link href="/dashboard/teacher/users">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit">Create User</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
