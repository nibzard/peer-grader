'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ParticipationHeatmapProps {
  data: Array<{
    graderId: string;
    graderName: string;
    teamsGraded: Array<{
      teamId: string;
      teamName: string | null;
      teamNumber: number;
      score: number | null;
      submittedAt: Date | null;
    }>;
    totalGrades: number;
    avgScore: number | null;
  }>;
  teams: Array<{
    id: string;
    teamNumber: number;
    name: string | null;
  }>;
}

export function ParticipationHeatmap({ data, teams }: ParticipationHeatmapProps) {
  const getScoreColor = (score: number | null) => {
    if (score === null) return 'bg-muted';
    if (score >= 90) return 'bg-green-500';
    if (score >= 80) return 'bg-lime-500';
    if (score >= 70) return 'bg-yellow-500';
    if (score >= 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Participation Matrix</CardTitle>
        <p className="text-sm text-muted-foreground">
          Shows which students have graded which teams
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left text-xs font-medium sticky left-0 bg-background">
                  Student
                </th>
                {teams.map((team) => (
                  <th
                    key={team.id}
                    className="p-2 text-center text-xs font-medium min-w-[60px]"
                  >
                    T{team.teamNumber}
                  </th>
                ))}
                <th className="p-2 text-center text-xs font-medium">Total</th>
                <th className="p-2 text-center text-xs font-medium">Avg</th>
              </tr>
            </thead>
            <tbody>
              {data.map((student) => (
                <tr key={student.graderId} className="border-t">
                  <td className="p-2 text-xs sticky left-0 bg-background">
                    {student.graderName}
                  </td>
                  {teams.map((team) => {
                    const grade = student.teamsGraded.find((g) => g.teamId === team.id);
                    return (
                      <td key={team.id} className="p-1 text-center">
                        <div
                          className={`w-full h-8 rounded flex items-center justify-center text-xs font-medium ${getScoreColor(
                            grade?.score ?? null
                          )}`}
                          title={
                            grade?.score
                              ? `${team.name || `Team ${team.teamNumber}`}: ${grade.score.toFixed(1)}`
                              : `${team.name || `Team ${team.teamNumber}`}: Not graded`
                          }
                        >
                          {grade?.score ? grade.score.toFixed(0) : '-'}
                        </div>
                      </td>
                    );
                  })}
                  <td className="p-2 text-center text-xs font-medium">
                    {student.totalGrades}
                  </td>
                  <td className="p-2 text-center text-xs font-medium">
                    {student.avgScore ? student.avgScore.toFixed(1) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center gap-4 text-xs">
          <span>Score ranges:</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-green-500" />
            <span>90+</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-lime-500" />
            <span>80-89</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-yellow-500" />
            <span>70-79</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-orange-500" />
            <span>60-69</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-red-500" />
            <span>&lt;60</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 rounded bg-muted" />
            <span>Not graded</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
