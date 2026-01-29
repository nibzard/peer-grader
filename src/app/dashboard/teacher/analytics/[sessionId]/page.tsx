import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardHeader } from '@/components/dashboard/sidebar-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { GradeHistogram } from '@/components/charts/grade-histogram';
import { DimensionRadarChart } from '@/components/charts/dimension-radar-chart';
import { ParticipationHeatmap } from '@/components/charts/participation-heatmap';
import {
  getSessionGradeStats,
  getSessionHistogram,
  getParticipationMatrix,
  getDimensionStats,
  detectOutlierGrades,
  getTeamAverageScores,
  getSessionCompletionStatus,
} from '@/lib/analytics/queries';
import { prisma } from '@/lib/db';
import { TrendingUp, TrendingDown, AlertTriangle, Download, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

async function getAnalyticsData(sessionId: string) {
  const [
    session,
    gradeStats,
    histogram,
    participationMatrix,
    dimensionStats,
    outliers,
    teamAverages,
    completionStatus,
  ] = await Promise.all([
    prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        teams: {
          select: {
            id: true,
            teamNumber: true,
            name: true,
          },
          orderBy: {
            teamNumber: 'asc',
          },
        },
      },
    }),
    getSessionGradeStats(sessionId),
    getSessionHistogram(sessionId),
    getParticipationMatrix(sessionId),
    getDimensionStats(sessionId),
    detectOutlierGrades(sessionId),
    getTeamAverageScores(sessionId),
    getSessionCompletionStatus(sessionId),
  ]);

  if (!session) {
    return null;
  }

  return {
    session,
    gradeStats,
    histogram,
    participationMatrix,
    dimensionStats,
    outliers,
    teamAverages,
    completionStatus,
  };
}

export default async function AnalyticsPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const user = await auth();

  if (!user?.user || (user.user.role !== 'TEACHER' && user.user.role !== 'ADMIN')) {
    redirect('/dashboard');
  }

  const { sessionId } = await params;
  const data = await getAnalyticsData(sessionId);

  if (!data) {
    return (
      <div>
        <DashboardHeader title="Session Not Found" />
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">This session does not exist.</p>
            <div className="mt-4">
              <Link href="/dashboard/teacher/analytics">
                <Button>Back to Analytics</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <DashboardHeader
        title={`Analytics: ${data.session.name}`}
        description="Grade distributions and participation tracking"
      />

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Grade Count</CardDescription>
            <CardTitle className="text-2xl">
              {data.gradeStats?.count || 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Mean Score</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              {data.gradeStats?.mean.toFixed(1) || 'N/A'}
              {data.gradeStats && data.gradeStats.mean >= 70 ? (
                <TrendingUp className="h-5 w-5 text-green-600" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-600" />
              )}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Median Score</CardDescription>
            <CardTitle className="text-2xl">
              {data.gradeStats?.median.toFixed(1) || 'N/A'}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Std Deviation</CardDescription>
            <CardTitle className="text-2xl">
              {data.gradeStats?.stdDev.toFixed(2) || 'N/A'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Completion Status */}
      {data.completionStatus && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Completion Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">
                    {data.completionStatus.totalGrades} of {data.completionStatus.expectedGrades} grades
                    submitted
                  </span>
                  <span className="text-sm font-medium">
                    {data.completionStatus.completionRate}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${Math.min(data.completionStatus.completionRate, 100)}%`,
                    }}
                  />
                </div>
              </div>
              {data.completionStatus.isComplete ? (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Complete
                </Badge>
              ) : (
                <Badge variant="warning">In Progress</Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="dimensions">By Dimension</TabsTrigger>
          <TabsTrigger value="participation">Participation</TabsTrigger>
          <TabsTrigger value="teams">Team Rankings</TabsTrigger>
          {(data.outliers?.length ?? 0) > 0 && <TabsTrigger value="outliers">Outliers</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Grade Distribution</CardTitle>
              <CardDescription>
                Histogram of all submitted grades
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.histogram && data.histogram.length > 0 ? (
                <GradeHistogram data={data.histogram} />
              ) : (
                <p className="text-muted-foreground text-center py-8">No grades submitted yet</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Score Statistics</CardTitle>
              <CardDescription>Detailed breakdown of grade statistics</CardDescription>
            </CardHeader>
            <CardContent>
              {data.gradeStats ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Minimum</p>
                    <p className="text-2xl font-bold">{data.gradeStats.min.toFixed(1)}</p>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Maximum</p>
                    <p className="text-2xl font-bold">{data.gradeStats.max.toFixed(1)}</p>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Mean</p>
                    <p className="text-2xl font-bold">{data.gradeStats.mean.toFixed(1)}</p>
                  </div>
                  <div className="text-center p-4 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Median</p>
                    <p className="text-2xl font-bold">{data.gradeStats.median.toFixed(1)}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No grades submitted yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dimensions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dimension Analysis</CardTitle>
              <CardDescription>
                Average scores per grading dimension
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.dimensionStats && data.dimensionStats.length > 0 ? (
                <DimensionRadarChart data={data.dimensionStats} />
              ) : (
                <p className="text-muted-foreground text-center py-8">No data available</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dimension Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.dimensionStats?.map((stat) => (
                  <div key={stat.dimension}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{stat.dimensionLabel}</span>
                      <span className="text-sm text-muted-foreground">
                        {stat.mean.toFixed(2)} / 5.00
                      </span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary"
                        style={{ width: `${(stat.mean / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="participation">
          {data.session && (
            <ParticipationHeatmap data={data.participationMatrix} teams={data.session.teams} />
          )}
        </TabsContent>

        <TabsContent value="teams" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Team Rankings</CardTitle>
              <CardDescription>
                Teams ranked by average peer evaluation score
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.teamAverages?.map((team, index) => (
                  <div
                    key={team.teamId}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-background font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">
                          Team {team.teamNumber}
                          {team.teamName && ` - ${team.teamName}`}
                        </p>
                        {team.projectTitle && (
                          <p className="text-sm text-muted-foreground">{team.projectTitle}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{team.avgScore.toFixed(1)}</p>
                      <p className="text-xs text-muted-foreground">
                        {team.gradeCount} grade{team.gradeCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outliers" className="space-y-4">
          {(data.outliers?.length ?? 0) > 0 ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    Outlier Grades Detected
                  </CardTitle>
                  <CardDescription>
                    Grades that deviate significantly from the team mean (may require review)
                  </CardDescription>
                </CardHeader>
              </Card>
              {data.outliers?.map((outlier) => (
                <Card key={outlier.gradeId}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          Team {outlier.teamNumber}
                          {outlier.teamName && ` - ${outlier.teamName}`}
                        </p>
                        <p className="text-sm text-muted-foreground">Graded by: {outlier.graderName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">{outlier.score.toFixed(1)}</p>
                        <p className="text-xs text-muted-foreground">
                          Z-score: {outlier.zScore.toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <Badge variant="warning" className="mt-2">{outlier.reason}</Badge>
                  </CardContent>
                </Card>
              ))}
            </>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
                <p className="text-muted-foreground">No outlier grades detected</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
