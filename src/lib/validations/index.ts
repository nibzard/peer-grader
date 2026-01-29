import { z } from 'zod';

// ============================================
// Auth Validations
// ============================================

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
    name: z.string().min(2, 'Name must be at least 2 characters'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

// ============================================
// Session Validations
// ============================================

export const sessionSchema = z.object({
  name: z.string().min(3, 'Session name must be at least 3 characters'),
  description: z.string().optional(),
  courseId: z.string().optional(),
  courseName: z.string().optional(),
  deadline: z.coerce.date().optional(),
  anonymousGrading: z.boolean().default(false),
  allowSelfGrading: z.boolean().default(false),
  minGradesPerTeam: z.number().int().min(0).default(1),
  maxGradesPerTeam: z.number().int().positive().optional(),
});

export const sessionUpdateSchema = sessionSchema.partial().extend({
  id: z.string(),
});

// ============================================
// Team & Project Validations
// ============================================

export const teamSchema = z.object({
  teamNumber: z.number().int().positive(),
  name: z.string().optional(),
  presentationSlot: z.coerce.date().optional(),
});

export const projectSchema = z.object({
  title: z.string().min(3, 'Project title must be at least 3 characters'),
  description: z.string().optional(),
  techStack: z.string().optional(),
  githubUrl: z.string().url('Invalid GitHub URL').optional().or(z.literal('')),
  demoUrl: z.string().url('Invalid demo URL').optional().or(z.literal('')),
  slidesUrl: z.string().url('Invalid slides URL').optional().or(z.literal('')),
  otherUrls: z.string().optional(),
});

export const addTeamMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['LEADER', 'MEMBER']).default('MEMBER'),
});

// ============================================
// Grading Validations
// ============================================

export const gradeSchema = z.object({
  teamId: z.string().min(1, 'Team is required'),
  scores: z.object({
    CONTENT_QUALITY: z.number().int().min(1).max(5),
    PRESENTATION_DELIVERY: z.number().int().min(1).max(5),
    VISUAL_DESIGN: z.number().int().min(1).max(5),
    ORGANIZATION: z.number().int().min(1).max(5),
    QA_HANDLING: z.number().int().min(1).max(5),
    TEAMWORK: z.number().int().min(1).max(5),
    TECHNICAL_IMPLEMENTATION: z.number().int().min(1).max(5),
  }),
  strengths: z
    .string()
    .min(20, 'Strengths must be at least 20 characters')
    .max(1000, 'Strengths must be less than 1000 characters'),
  improvements: z
    .string()
    .min(20, 'Areas for improvement must be at least 20 characters')
    .max(1000, 'Areas for improvement must be less than 1000 characters'),
  comments: z.string().max(1000, 'Comments must be less than 1000 characters').optional(),
});

export const gradeDraftSchema = gradeSchema.partial({
  scores: true,
  strengths: true,
  improvements: true,
  comments: true,
});

// ============================================
// Q&A Validations
// ============================================

export const questionSchema = z.object({
  teamId: z.string().min(1, 'Team is required'),
  question: z.string().min(10, 'Question must be at least 10 characters').max(500, 'Question must be less than 500 characters'),
});

export const answerQuestionSchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  answer: z.string().min(10, 'Answer must be at least 10 characters').max(2000, 'Answer must be less than 2000 characters'),
});

export const moderateQuestionSchema = z.object({
  questionId: z.string().min(1, 'Question ID is required'),
  status: z.enum(['PENDING', 'APPROVED', 'ANSWERED', 'REJECTED']),
});

// ============================================
// Export Types
// ============================================

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type SessionInput = z.infer<typeof sessionSchema>;
export type TeamInput = z.infer<typeof teamSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type AddTeamMemberInput = z.infer<typeof addTeamMemberSchema>;
export type GradeInput = z.infer<typeof gradeSchema>;
export type QuestionInput = z.infer<typeof questionSchema>;
export type AnswerQuestionInput = z.infer<typeof answerQuestionSchema>;
export type ModerateQuestionInput = z.infer<typeof moderateQuestionSchema>;
