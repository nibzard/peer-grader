import { UserRole, GradingDimension, GradeStatus, QuestionStatus, TeamRole } from '@prisma/client';

// ============================================
// User Types
// ============================================

export type Role = UserRole;
export type { UserRole };

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface AuthUser extends User {
  // Additional auth-specific fields if needed
}

// ============================================
// Session Types
// ============================================

export interface SessionInfo {
  id: string;
  name: string;
  description: string | null;
  courseId: string | null;
  courseName: string | null;
  deadline: Date | null;
  anonymousGrading: boolean;
  allowSelfGrading: boolean;
  minGradesPerTeam: number;
  maxGradesPerTeam: number | null;
  isActive: boolean;
  createdAt: Date;
  _count?: {
    teams: number;
    grades: number;
  };
}

// ============================================
// Team Types
// ============================================

export interface Team {
  id: string;
  sessionId: string;
  teamNumber: number;
  name: string | null;
  presentationSlot: Date | null;
  project?: Project;
  members?: TeamMember[];
  _count?: {
    members: number;
    grades: number;
  };
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: TeamRole;
  joinedAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

// ============================================
// Project Types
// ============================================

export interface Project {
  id: string;
  teamId: string;
  title: string;
  description: string | null;
  techStack: string | null;
  githubUrl: string | null;
  demoUrl: string | null;
  slidesUrl: string | null;
  otherUrls: string | null;
  updatedAt: Date;
}

// ============================================
// Grading Types
// ============================================

export interface GradingCriteria {
  id: string;
  sessionId: string;
  dimension: GradingDimension;
  weight: number;
  description: string;
  score1Desc: string;
  score2Desc: string;
  score3Desc: string;
  score4Desc: string;
  score5Desc: string;
  order: number;
}

export type DimensionKey = keyof typeof GradingDimensionLabels;

export const GradingDimensionLabels = {
  CONTENT_QUALITY: 'Content Quality & Depth',
  PRESENTATION_DELIVERY: 'Presentation Delivery',
  VISUAL_DESIGN: 'Visual Design & Materials',
  ORGANIZATION: 'Organization & Structure',
  QA_HANDLING: 'Q&A Handling',
  TEAMWORK: 'Teamwork & Collaboration',
  TECHNICAL_IMPLEMENTATION: 'Technical Implementation',
} as const;

export const GradingDimensionWeights = {
  CONTENT_QUALITY: 0.20,
  PRESENTATION_DELIVERY: 0.15,
  VISUAL_DESIGN: 0.15,
  ORGANIZATION: 0.15,
  QA_HANDLING: 0.15,
  TEAMWORK: 0.10,
  TECHNICAL_IMPLEMENTATION: 0.10,
} as const;

export interface Grade {
  id: string;
  sessionId: string;
  teamId: string;
  graderId: string;
  status: GradeStatus;
  submittedAt: Date | null;
  strengths: string | null;
  improvements: string | null;
  comments: string | null;
  totalScore: number | null;
  createdAt: Date;
  updatedAt: Date;
  team?: {
    id: string;
    teamNumber: number;
    name: string | null;
    project?: {
      title: string;
    };
  };
  grader?: {
    id: string;
    name: string;
    email: string;
  };
  scores?: GradeScore[];
}

export interface GradeScore {
  id: string;
  gradeId: string;
  dimension: GradingDimension;
  score: number;
}

export interface GradeFormData {
  scores: Record<GradingDimension, number>;
  strengths: string;
  improvements: string;
  comments?: string;
}

export interface GradeSubmission {
  teamId: string;
  scores: Record<GradingDimension, number>;
  strengths: string;
  improvements: string;
  comments?: string;
}

// ============================================
// Q&A Types
// ============================================

export interface Question {
  id: string;
  sessionId: string;
  teamId: string;
  authorId: string;
  question: string;
  status: QuestionStatus;
  isAnswered: boolean;
  answer: string | null;
  answeredAt: Date | null;
  answeredBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  author?: {
    id: string;
    name: string;
  };
  _count?: {
    upvotes: number;
  };
  userUpvoted?: boolean;
}

export interface QuestionFormData {
  teamId: string;
  question: string;
}

// ============================================
// Analytics Types
// ============================================

export interface GradeDistribution {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
  count: number;
}

export interface HistogramBucket {
  range: string;
  count: number;
}

export interface ParticipationMatrix {
  graderId: string;
  graderName: string;
  teamsGraded: {
    teamId: string;
    teamName: string | null;
    teamNumber: number;
    score: number | null;
    submittedAt: Date | null;
  }[];
  totalGrades: number;
  avgScore: number | null;
}

export interface DimensionStats {
  dimension: GradingDimension;
  dimensionLabel: string;
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}

export interface OutlierGrade {
  gradeId: string;
  graderId: string;
  graderName: string;
  teamId: string;
  teamName: string | null;
  teamNumber: number;
  score: number;
  zScore: number;
  reason: string;
}

// ============================================
// API Response Types
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================
// Form Types
// ============================================

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  name: string;
  role?: UserRole;
}

export interface SessionFormData {
  name: string;
  description?: string;
  courseId?: string;
  courseName?: string;
  deadline?: Date;
  anonymousGrading?: boolean;
  allowSelfGrading?: boolean;
  minGradesPerTeam?: number;
  maxGradesPerTeam?: number;
}

export interface TeamFormData {
  teamNumber: number;
  name?: string;
  presentationSlot?: Date;
}

export interface ProjectFormData {
  title: string;
  description?: string;
  techStack?: string;
  githubUrl?: string;
  demoUrl?: string;
  slidesUrl?: string;
  otherUrls?: string;
}

// ============================================
// Dashboard Types
// ============================================

export interface DashboardStats {
  totalSessions: number;
  activeSessions: number;
  totalTeams: number;
  totalGrades: number;
  pendingGrades: number;
  completedGrades: number;
  avgScore: number;
}

export interface StudentDashboardStats extends DashboardStats {
  myTeam?: {
    id: string;
    name: string | null;
    project?: {
      title: string;
    };
    gradesReceived: number;
    avgScore: number | null;
  };
  gradesToSubmit: number;
  gradesSubmitted: number;
}

export interface TeacherDashboardStats extends DashboardStats {
  participationRate: number;
  sessionsNeedingReview: string[];
}
