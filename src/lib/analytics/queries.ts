import { prisma } from '@/lib/db';
import { GradeStatus, GradingDimension } from '@prisma/client';
import type {
  GradeDistribution,
  HistogramBucket,
  ParticipationMatrix,
  DimensionStats,
  OutlierGrade,
} from '@/types';

// Calculate grade statistics for a session
export async function getSessionGradeStats(sessionId: string) {
  const grades = await prisma.grade.findMany({
    where: {
      sessionId,
      status: GradeStatus.SUBMITTED,
    },
    select: {
      totalScore: true,
    },
  });

  if (grades.length === 0) {
    return null;
  }

  const scores = grades.map((g) => g.totalScore!).filter((s): s is number => s !== null);

  return calculateDistribution(scores);
}

// Calculate grade distribution statistics
function calculateDistribution(scores: number[]): GradeDistribution {
  if (scores.length === 0) {
    return {
      min: 0,
      max: 0,
      mean: 0,
      median: 0,
      stdDev: 0,
      count: 0,
    };
  }

  const sorted = [...scores].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / sorted.length;

  // Median
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;

  // Standard deviation
  const variance = sorted.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / sorted.length;
  const stdDev = Math.sqrt(variance);

  return {
    min: Math.round(min * 100) / 100,
    max: Math.round(max * 100) / 100,
    mean: Math.round(mean * 100) / 100,
    median: Math.round(median * 100) / 100,
    stdDev: Math.round(stdDev * 100) / 100,
    count: sorted.length,
  };
}

// Get histogram data for grade distribution
export async function getSessionHistogram(sessionId: string, bucketSize = 5): Promise<HistogramBucket[]> {
  const grades = await prisma.grade.findMany({
    where: {
      sessionId,
      status: GradeStatus.SUBMITTED,
    },
    select: {
      totalScore: true,
    },
  });

  const scores = grades.map((g) => g.totalScore!).filter((s): s is number => s !== null);

  if (scores.length === 0) {
    return [];
  }

  // Create buckets from 0 to 100
  const buckets: HistogramBucket[] = [];
  for (let min = 0; min < 100; min += bucketSize) {
    const max = min + bucketSize;
    const count = scores.filter((s) => s >= min && s < max).length;
    buckets.push({
      range: `${min}-${max}`,
      count,
    });
  }

  return buckets;
}

// Get participation matrix (who graded whom)
export async function getParticipationMatrix(sessionId: string): Promise<ParticipationMatrix[]> {
  const grades = await prisma.grade.findMany({
    where: {
      sessionId,
      status: GradeStatus.SUBMITTED,
    },
    include: {
      grader: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      team: {
        select: {
          id: true,
          teamNumber: true,
          name: true,
        },
      },
    },
    orderBy: {
      grader: {
        name: 'asc',
      },
    },
  });

  // Group by grader
  const graderMap = new Map<string, ParticipationMatrix>();

  for (const grade of grades) {
    if (!graderMap.has(grade.graderId)) {
      graderMap.set(grade.graderId, {
        graderId: grade.graderId,
        graderName: grade.grader.name,
        teamsGraded: [],
        totalGrades: 0,
        avgScore: null,
      });
    }

    const matrix = graderMap.get(grade.graderId)!;
    matrix.teamsGraded.push({
      teamId: grade.teamId,
      teamName: grade.team.name,
      teamNumber: grade.team.teamNumber,
      score: grade.totalScore,
      submittedAt: grade.submittedAt!,
    });
    matrix.totalGrades++;
  }

  // Calculate average score for each grader
  for (const matrix of graderMap.values()) {
    const scores = matrix.teamsGraded.map((t) => t.score!).filter((s): s is number => s !== null);
    if (scores.length > 0) {
      matrix.avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    }
  }

  return Array.from(graderMap.values());
}

// Get dimension-specific statistics
export async function getDimensionStats(sessionId: string): Promise<DimensionStats[]> {
  const gradeScores = await prisma.gradeScore.findMany({
    where: {
      grade: {
        sessionId,
        status: GradeStatus.SUBMITTED,
      },
    },
  });

  // Group by dimension
  const dimensionScores = new Map<GradingDimension, number[]>();

  for (const score of gradeScores) {
    if (!dimensionScores.has(score.dimension)) {
      dimensionScores.set(score.dimension, []);
    }
    dimensionScores.get(score.dimension)!.push(score.score);
  }

  const stats: DimensionStats[] = [];
  const dimensionLabels = {
    CONTENT_QUALITY: 'Content Quality & Depth',
    PRESENTATION_DELIVERY: 'Presentation Delivery',
    VISUAL_DESIGN: 'Visual Design & Materials',
    ORGANIZATION: 'Organization & Structure',
    QA_HANDLING: 'Q&A Handling',
    TEAMWORK: 'Teamwork & Collaboration',
    TECHNICAL_IMPLEMENTATION: 'Technical Implementation',
  };

  for (const [dimension, scores] of dimensionScores.entries()) {
    const distribution = calculateDistribution(scores);
    stats.push({
      dimension,
      dimensionLabel: dimensionLabels[dimension],
      ...distribution,
    });
  }

  // Sort by order defined in schema
  const dimensionOrder = [
    GradingDimension.CONTENT_QUALITY,
    GradingDimension.PRESENTATION_DELIVERY,
    GradingDimension.VISUAL_DESIGN,
    GradingDimension.ORGANIZATION,
    GradingDimension.QA_HANDLING,
    GradingDimension.TEAMWORK,
    GradingDimension.TECHNICAL_IMPLEMENTATION,
  ];

  return stats.sort((a, b) => dimensionOrder.indexOf(a.dimension) - dimensionOrder.indexOf(b.dimension));
}

// Detect outlier grades (more than 2 standard deviations from mean)
export async function detectOutlierGrades(sessionId: string): Promise<OutlierGrade[]> {
  const grades = await prisma.grade.findMany({
    where: {
      sessionId,
      status: GradeStatus.SUBMITTED,
    },
    include: {
      grader: {
        select: {
          id: true,
          name: true,
        },
      },
      team: {
        select: {
          id: true,
          teamNumber: true,
          name: true,
        },
      },
    },
  });

  // Calculate mean and std dev for each team
  const teamGrades = new Map<string, number[]>();

  for (const grade of grades) {
    if (grade.totalScore === null) continue;

    if (!teamGrades.has(grade.teamId)) {
      teamGrades.set(grade.teamId, []);
    }
    teamGrades.get(grade.teamId)!.push(grade.totalScore);
  }

  const teamStats = new Map<string, { mean: number; stdDev: number }>();

  for (const [teamId, scores] of teamGrades.entries()) {
    const dist = calculateDistribution(scores);
    teamStats.set(teamId, { mean: dist.mean, stdDev: dist.stdDev });
  }

  // Find outliers
  const outliers: OutlierGrade[] = [];

  for (const grade of grades) {
    if (grade.totalScore === null) continue;

    const stats = teamStats.get(grade.teamId);
    if (!stats) continue;

    const zScore = Math.abs((grade.totalScore - stats.mean) / stats.stdDev);

    if (zScore > 2) {
      outliers.push({
        gradeId: grade.id,
        graderId: grade.graderId,
        graderName: grade.grader.name,
        teamId: grade.teamId,
        teamName: grade.team.name,
        teamNumber: grade.team.teamNumber,
        score: grade.totalScore,
        zScore: Math.round(zScore * 100) / 100,
        reason: zScore > 3
          ? 'Extremely unusual score (>3 SD from team mean)'
          : 'Unusual score (>2 SD from team mean)',
      });
    }
  }

  return outliers.sort((a, b) => b.zScore - a.zScore);
}

// Get team average scores
export async function getTeamAverageScores(sessionId: string) {
  const grades = await prisma.grade.findMany({
    where: {
      sessionId,
      status: GradeStatus.SUBMITTED,
    },
    include: {
      team: {
        select: {
          id: true,
          teamNumber: true,
          name: true,
          project: {
            select: {
              title: true,
            },
          },
        },
      },
    },
  });

  // Group by team
  const teamScores = new Map<string, number[]>();

  for (const grade of grades) {
    if (grade.totalScore === null) continue;

    if (!teamScores.has(grade.teamId)) {
      teamScores.set(grade.teamId, []);
    }
    teamScores.get(grade.teamId)!.push(grade.totalScore);
  }

  // Calculate averages
  const teamAverages: Array<{
    teamId: string;
    teamNumber: number;
    teamName: string | null;
    projectTitle: string | null;
    avgScore: number;
    gradeCount: number;
    minScore: number;
    maxScore: number;
  }> = [];

  for (const [teamId, scores] of teamScores.entries()) {
    const sorted = [...scores].sort((a, b) => a - b);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;

    const team = grades.find((g) => g.teamId === teamId)?.team;

    teamAverages.push({
      teamId,
      teamNumber: team?.teamNumber || 0,
      teamName: team?.name || null,
      projectTitle: team?.project?.title || null,
      avgScore: Math.round(avg * 100) / 100,
      gradeCount: scores.length,
      minScore: sorted[0],
      maxScore: sorted[sorted.length - 1],
    });
  }

  return teamAverages.sort((a, b) => b.avgScore - a.avgScore);
}

// Get grading completion status
export async function getSessionCompletionStatus(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      teams: {
        include: {
          grades: {
            where: {
              status: GradeStatus.SUBMITTED,
            },
          },
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  const totalTeams = session.teams.length;
  const totalGrades = session.teams.reduce((sum, team) => sum + team.grades.length, 0);
  const expectedGrades = totalTeams * session.minGradesPerTeam;
  const completionRate = expectedGrades > 0 ? (totalGrades / expectedGrades) * 100 : 0;

  return {
    totalTeams,
    totalGrades,
    expectedGrades,
    completionRate: Math.round(completionRate),
    isComplete: totalGrades >= expectedGrades,
  };
}
