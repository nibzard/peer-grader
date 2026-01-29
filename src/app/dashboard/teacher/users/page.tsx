import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Mail, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { getAllUsers, deleteUser } from '@/lib/actions/auth';

export default async function UsersPage() {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const result = await getAllUsers();
  const users = result.success && result.data ? result.data : [];

  return (
    <div>
      <DashboardHeader
        title="User Management"
        description="Manage student and teacher accounts"
        actions={
          <Link href="/dashboard/teacher/users/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No users yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {users.map((u) => (
                <div key={u.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {u.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={u.role === 'STUDENT' ? 'secondary' : 'default'}>
                      {u.role}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {u._count.teamMemberships} teams
                    </span>
                    {u._count.grades > 0 && (
                      <span className="text-sm text-muted-foreground">
                        {u._count.grades} grades
                      </span>
                    )}
                    {u.id !== user.user.id && (
                      <form
                        action={async () => {
                          'use server';
                          await deleteUser(u.id);
                        }}
                      >
                        <Button type="submit" variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
