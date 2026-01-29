'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  FileText,
  GraduationCap,
  Settings,
  LogOut,
  PlusCircle,
  ClipboardList,
  BarChart3,
  MessageSquare,
  User,
} from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { signOut, useSession } from 'next-auth/react';

const items = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
  {
    title: 'My Team',
    href: '/dashboard/team',
    icon: Users,
    roles: ['STUDENT'],
  },
  {
    title: 'My Project',
    href: '/dashboard/team/projects',
    icon: FileText,
    roles: ['STUDENT'],
  },
  {
    title: 'Grade Presentations',
    href: '/dashboard/student/grades',
    icon: GraduationCap,
    roles: ['STUDENT'],
  },
  {
    title: 'Ask Questions',
    href: '/dashboard/student/questions',
    icon: MessageSquare,
    roles: ['STUDENT'],
  },
  {
    title: 'Sessions',
    href: '/dashboard/teacher/sessions',
    icon: ClipboardList,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    title: 'Analytics',
    href: '/dashboard/teacher/analytics',
    icon: BarChart3,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    title: 'Q&A',
    href: '/dashboard/teacher/qa',
    icon: MessageSquare,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    title: 'Users',
    href: '/dashboard/teacher/users',
    icon: User,
    roles: ['TEACHER', 'ADMIN'],
  },
  {
    title: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    roles: ['STUDENT', 'TEACHER', 'ADMIN'],
  },
];

interface SidebarNavProps {
  className?: string;
}

export function SidebarNav({ className }: SidebarNavProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role;

  const filteredItems = items.filter((item) =>
    item.roles.includes(userRole || 'STUDENT')
  );

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {filteredItems.map((item) => {
        const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              buttonVariants({ variant: isActive ? 'default' : 'ghost', size: 'sm' }),
              'justify-start gap-2 w-full'
            )}
          >
            <Icon className="h-4 w-4" />
            {item.title}
          </Link>
        );
      })}
    </div>
  );
}

interface DashboardHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function DashboardHeader({ title, description, actions }: DashboardHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="text-muted-foreground mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

interface UserMenuProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export function UserMenu({ user }: UserMenuProps) {
  return (
    <div className="flex items-center gap-3 border-l pl-4 ml-4">
      <div className="text-right hidden sm:block">
        <p className="text-sm font-medium">{user.name}</p>
        <p className="text-xs text-muted-foreground">{user.email}</p>
      </div>
      <button
        onClick={() => signOut({ callbackUrl: '/login' })}
        className="p-2 hover:bg-accent rounded-md transition-colors"
        title="Sign out"
      >
        <LogOut className="h-5 w-5" />
      </button>
    </div>
  );
}
