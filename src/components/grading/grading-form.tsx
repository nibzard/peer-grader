'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Send } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Badge } from '@/components/ui/badge';
import { submitGrade, saveDraft } from '@/lib/actions/grade';
import { toast } from '@/hooks/use-toast';

const GRADING_DIMENSIONS = [
  {
    key: 'CONTENT_QUALITY' as const,
    label: 'Content Quality & Depth',
    weight: 0.20,
    description: 'Problem definition, solution viability, technical depth, innovation',
  },
  {
    key: 'PRESENTATION_DELIVERY' as const,
    label: 'Presentation Delivery',
    weight: 0.15,
    description: 'Voice clarity, eye contact, confidence, time management',
  },
  {
    key: 'VISUAL_DESIGN' as const,
    label: 'Visual Design & Materials',
    weight: 0.15,
    description: 'Slide quality, visual aids, readability',
  },
  {
    key: 'ORGANIZATION' as const,
    label: 'Organization & Structure',
    weight: 0.15,
    description: 'Logical flow, transitions, storytelling',
  },
  {
    key: 'QA_HANDLING' as const,
    label: 'Q&A Handling',
    weight: 0.15,
    description: 'Response quality, knowledge demonstrated',
  },
  {
    key: 'TEAMWORK' as const,
    label: 'Teamwork & Collaboration',
    weight: 0.10,
    description: 'Coordination, seamless handoffs, role clarity',
  },
  {
    key: 'TECHNICAL_IMPLEMENTATION' as const,
    label: 'Technical Implementation',
    weight: 0.10,
    description: 'Code quality, demo effectiveness, best practices',
  },
];

const SCORE_LABELS = [
  { value: 1, label: 'Poor', color: 'text-red-600' },
  { value: 2, label: 'Fair', color: 'text-orange-600' },
  { value: 3, label: 'Good', color: 'text-yellow-600' },
  { value: 4, label: 'Very Good', color: 'text-lime-600' },
  { value: 5, label: 'Excellent', color: 'text-green-600' },
];

interface GradingFormProps {
  session: {
    id: string;
    name: string;
    anonymousGrading: boolean;
  };
  team: {
    id: string;
    teamNumber: number;
    name: string | null;
    project?: {
      title: string | null;
      description: string | null;
      techStack: string | null;
    } | null;
  };
}

export function GradingForm({ session, team }: GradingFormProps) {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const calculateTotal = () => {
    let total = 0;
    let totalWeight = 0;

    for (const dim of GRADING_DIMENSIONS) {
      if (scores[dim.key]) {
        total += scores[dim.key] * dim.weight;
        totalWeight += dim.weight;
      }
    }

    return totalWeight > 0 ? Math.round(total * 100) / 100 : 0;
  };

  const isFormValid = () => {
    const allScoresFilled = GRADING_DIMENSIONS.every((dim) => scores[dim.key]);
    const feedbackValid =
      strengths.trim().length >= 20 && improvements.trim().length >= 20;
    return allScoresFilled && feedbackValid;
  };

  const handleSubmit = async (saveAsDraft = false) => {
    if (!saveAsDraft && !isFormValid()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please fill in all scores and provide at least 20 characters for strengths and areas for improvement.',
      });
      return;
    }

    if (saveAsDraft) {
      setIsSaving(true);
    } else {
      setIsSubmitting(true);
    }

    const formData = new FormData();
    GRADING_DIMENSIONS.forEach((dim) => {
      formData.set(`scores.${dim.key}`, String(scores[dim.key] || 0));
    });
    formData.set('strengths', strengths);
    formData.set('improvements', improvements);
    if (comments) formData.set('comments', comments);

    const action = saveAsDraft ? saveDraft : submitGrade;
    const result = await action(team.id, formData);

    if (result.success) {
      toast({
        title: saveAsDraft ? 'Draft Saved' : 'Grade Submitted',
        description: saveAsDraft
          ? 'Your draft has been saved'
          : 'Your grade has been submitted successfully',
      });
      router.push('/dashboard/student/grades');
      router.refresh();
    } else {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: result.error as string || 'Failed to save grade',
      });
    }

    setIsSubmitting(false);
    setIsSaving(false);
  };

  const totalScore = calculateTotal();
  const completedDimensions = GRADING_DIMENSIONS.filter((dim) => scores[dim.key]).length;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard/student/grades">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">
            Grading: Team {team.teamNumber}
            {team.name && ` - ${team.name}`}
          </h1>
          <p className="text-muted-foreground">
            {team.project?.title || 'No project information'}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {GRADING_DIMENSIONS.map((dimension) => (
            <Card key={dimension.key}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base">{dimension.label}</CardTitle>
                    <CardDescription>{dimension.description}</CardDescription>
                  </div>
                  <Badge variant="outline">{(dimension.weight * 100).toFixed(0)}%</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={String(scores[dimension.key] || '')}
                  onValueChange={(value) =>
                    setScores({ ...scores, [dimension.key]: parseInt(value) })
                  }
                >
                  <div className="grid grid-cols-5 gap-2">
                    {SCORE_LABELS.map((score) => (
                      <div key={score.value} className="text-center">
                        <RadioGroupItem
                          value={String(score.value)}
                          id={`${dimension.key}-${score.value}`}
                          className="sr-only"
                        />
                        <Label
                          htmlFor={`${dimension.key}-${score.value}`}
                          className={`
                            flex flex-col items-center justify-center p-3 rounded-md border-2 cursor-pointer
                            transition-all hover:bg-accent
                            ${scores[dimension.key] === score.value
                              ? 'border-primary bg-primary/10'
                              : 'border-muted hover:border-muted-foreground/50'
                            }
                          `}
                        >
                          <span className="text-2xl font-bold">{score.value}</span>
                          <span className={`text-xs ${score.color}`}>{score.label}</span>
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Qualitative Feedback</CardTitle>
              <CardDescription>
                Provide constructive feedback to help the team improve
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="strengths">
                  Strengths * <span className="text-muted-foreground">(min 20 chars)</span>
                </Label>
                <Textarea
                  id="strengths"
                  placeholder="What did this team do well? What were the highlights of their presentation and project?"
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  rows={4}
                  className={strengths.length < 20 && strengths.length > 0 ? 'border-yellow-500' : ''}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {strengths.length}/20 minimum
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="improvements">
                  Areas for Improvement * <span className="text-muted-foreground">(min 20 chars)</span>
                </Label>
                <Textarea
                  id="improvements"
                  placeholder="What could this team improve? What specific suggestions do you have?"
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  rows={4}
                  className={improvements.length < 20 && improvements.length > 0 ? 'border-yellow-500' : ''}
                />
                <p className="text-xs text-muted-foreground text-right">
                  {improvements.length}/20 minimum
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="comments">Additional Comments (optional)</Label>
                <Textarea
                  id="comments"
                  placeholder="Any other feedback or comments..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle className="text-base">Grade Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Progress</span>
                  <span className="text-sm font-medium">
                    {completedDimensions}/{GRADING_DIMENSIONS.length} dimensions
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${(completedDimensions / GRADING_DIMENSIONS.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Calculated Score</p>
                <p className="text-4xl font-bold">{totalScore.toFixed(1)}</p>
                <p className="text-xs text-muted-foreground mt-1">out of 100</p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Strengths</span>
                  <span className={strengths.length >= 20 ? 'text-green-600' : 'text-yellow-600'}>
                    {strengths.length >= 20 ? '✓' : '○'} {strengths.length}/20
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Improvements</span>
                  <span className={improvements.length >= 20 ? 'text-green-600' : 'text-yellow-600'}>
                    {improvements.length >= 20 ? '✓' : '○'} {improvements.length}/20
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t">
                <Button
                  onClick={() => handleSubmit(true)}
                  variant="outline"
                  className="w-full"
                  disabled={isSaving || isSubmitting}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save Draft'}
                </Button>
                <Button
                  onClick={() => handleSubmit(false)}
                  className="w-full"
                  disabled={!isFormValid() || isSubmitting || isSaving}
                >
                  <Send className="h-4 w-4 mr-2" />
                  {isSubmitting ? 'Submitting...' : 'Submit Grade'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
