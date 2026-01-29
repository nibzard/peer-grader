'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Edit2 } from 'lucide-react';
import { updateProject } from '@/lib/actions/team';
import { toast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface UpdateProjectDialogProps {
  team: {
    id: string;
    teamNumber: number;
    name: string | null;
  };
  project: {
    id: string;
    title: string | null;
    description: string | null;
    techStack: string | null;
    githubUrl: string | null;
    demoUrl: string | null;
    slidesUrl: string | null;
  } | null;
}

export function UpdateProjectDialog({ team, project }: UpdateProjectDialogProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const result = await updateProject(team.id, formData);

    if (result.success) {
      toast({
        title: 'Success',
        description: 'Project updated successfully',
      });
      setOpen(false);
      router.refresh();
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error as string || 'Failed to update project',
      });
    }

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Edit2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {project?.title ? 'Update Project' : 'Add Project'}
          </DialogTitle>
          <DialogDescription>
            Team {team.teamNumber}
            {team.name && ` - ${team.name}`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Project Title *</Label>
            <Input
              id="title"
              name="title"
              defaultValue={project?.title || ''}
              placeholder="My Awesome Project"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={project?.description || ''}
              placeholder="Brief project description..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="techStack">Tech Stack</Label>
            <Input
              id="techStack"
              name="techStack"
              defaultValue={project?.techStack || ''}
              placeholder="React, Node.js, PostgreSQL..."
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="githubUrl">GitHub URL</Label>
              <Input
                id="githubUrl"
                name="githubUrl"
                type="url"
                defaultValue={project?.githubUrl || ''}
                placeholder="https://github.com/..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="demoUrl">Demo URL</Label>
              <Input
                id="demoUrl"
                name="demoUrl"
                type="url"
                defaultValue={project?.demoUrl || ''}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slidesUrl">Slides URL</Label>
              <Input
                id="slidesUrl"
                name="slidesUrl"
                type="url"
                defaultValue={project?.slidesUrl || ''}
                placeholder="https://..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Project'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
