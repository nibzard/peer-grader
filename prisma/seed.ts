import { PrismaClient, GradingDimension, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create default teacher account
  const hashedPassword = await bcrypt.hash('teacher123', 12);
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@peergrader.com' },
    update: {},
    create: {
      email: 'teacher@peergrader.com',
      name: 'Demo Teacher',
      passwordHash: hashedPassword,
      role: UserRole.TEACHER,
    },
  });
  console.log('✅ Created teacher account:', teacher.email);

  // Create default student accounts
  const students = [];
  for (let i = 1; i <= 20; i++) {
    const student = await prisma.user.upsert({
      where: { email: `student${i}@peergrader.com` },
      update: {},
      create: {
        email: `student${i}@peergrader.com`,
        name: `Student ${i}`,
        passwordHash: await bcrypt.hash('student123', 12),
        role: UserRole.STUDENT,
      },
    });
    students.push(student);
  }
  console.log('✅ Created 20 student accounts');

  // Create a demo session
  const session = await prisma.session.upsert({
    where: { id: 'demo-session' },
    update: {},
    create: {
      id: 'demo-session',
      name: 'Spring 2025 Project Presentations',
      description: 'Final project presentations for CS 401',
      courseId: 'CS401',
      courseName: 'Software Engineering',
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      anonymousGrading: false,
      allowSelfGrading: false,
      minGradesPerTeam: 3,
    },
  });
  console.log('✅ Created demo session:', session.name);

  // Create grading criteria
  const criteriaData = [
    {
      dimension: GradingDimension.CONTENT_QUALITY,
      weight: 0.20,
      description: 'Problem definition, solution viability, technical depth, and innovation',
      score1Desc: 'Lacks clear problem definition or viable solution',
      score2Desc: 'Basic problem definition with limited solution depth',
      score3Desc: 'Clear problem definition with adequate technical approach',
      score4Desc: 'Well-defined problem with solid technical depth and some innovation',
      score5Desc: 'Exceptional problem definition with innovative, technically sophisticated solution',
      order: 1,
    },
    {
      dimension: GradingDimension.PRESENTATION_DELIVERY,
      weight: 0.15,
      description: 'Voice clarity, eye contact, confidence, and time management',
      score1Desc: 'Difficult to hear, no eye contact, notably nervous',
      score2Desc: 'Somewhat clear, limited engagement, some nervousness',
      score3Desc: 'Clear delivery, decent engagement, reasonably confident',
      score4Desc: 'Very clear, engaging, confident with good pacing',
      score5Desc: 'Exceptionally polished, captivating, perfectly paced',
      order: 2,
    },
    {
      dimension: GradingDimension.VISUAL_DESIGN,
      weight: 0.15,
      description: 'Slide quality, visual aids, and overall readability',
      score1Desc: 'Poorly designed slides, hard to read, distracting',
      score2Desc: 'Basic design, some readability issues',
      score3Desc: 'Clean design with good readability',
      score4Desc: 'Professional design with effective visuals',
      score5Desc: 'Exceptionally polished visuals that enhance understanding',
      order: 3,
    },
    {
      dimension: GradingDimension.ORGANIZATION,
      weight: 0.15,
      description: 'Logical flow, transitions, and storytelling',
      score1Desc: 'Disorganized, lack of clear structure',
      score2Desc: 'Somewhat organized but with rough transitions',
      score3Desc: 'Well-organized with clear flow',
      score4Desc: 'Excellent structure with smooth transitions',
      score5Desc: 'Masterfully structured with compelling narrative',
      order: 4,
    },
    {
      dimension: GradingDimension.QA_HANDLING,
      weight: 0.15,
      description: 'Response quality and knowledge demonstrated during Q&A',
      score1Desc: 'Unable to answer questions effectively',
      score2Desc: 'Struggles with questions, limited knowledge shown',
      score3Desc: 'Answers most questions adequately',
      score4Desc: 'Handles questions well with good depth',
      score5Desc: 'Exceptional Q&A with deep insights and confidence',
      order: 5,
    },
    {
      dimension: GradingDimension.TEAMWORK,
      weight: 0.10,
      description: 'Coordination, seamless handoffs, and role clarity',
      score1Desc: 'Poor coordination, unclear roles, disjointed',
      score2Desc: 'Basic coordination with some awkward handoffs',
      score3Desc: 'Good coordination and clear roles',
      score4Desc: 'Excellent teamwork with seamless collaboration',
      score5Desc: 'Outstanding coordination, perfectly synchronized',
      order: 6,
    },
    {
      dimension: GradingDimension.TECHNICAL_IMPLEMENTATION,
      weight: 0.10,
      description: 'Code quality, demo effectiveness, and best practices',
      score1Desc: 'Demo fails, poor code quality evident',
      score2Desc: 'Demo works with issues, basic code quality',
      score3Desc: 'Successful demo with good code practices',
      score4Desc: 'Impressive demo with clean, well-structured code',
      score5Desc: 'Flawless demo demonstrating exceptional technical execution',
      order: 7,
    },
  ];

  for (const criteria of criteriaData) {
    await prisma.gradingCriteria.upsert({
      where: {
        sessionId_dimension: {
          sessionId: session.id,
          dimension: criteria.dimension,
        },
      },
      update: criteria,
      create: {
        ...criteria,
        sessionId: session.id,
      },
    });
  }
  console.log('✅ Created 7 grading criteria');

  // Create demo teams with projects
  const teamData = [
    { name: 'CodeCrafters', title: 'AI-Powered Code Review Assistant', techStack: 'Next.js, Python, OpenAI API' },
    { name: 'DevOps Dynamos', title: 'Cloud Infrastructure Dashboard', techStack: 'React, TypeScript, AWS' },
    { name: 'Pixel Perfect', title: 'Collaborative Design Tool', techStack: 'Vue.js, Node.js, Canvas API' },
    { name: 'Data Detectives', title: 'Fraud Detection System', techStack: 'Python, TensorFlow, PostgreSQL' },
    { name: 'Mobile Mavens', title: 'Fitness Tracking App', techStack: 'React Native, Firebase' },
    { name: 'Blockchain Builders', title: 'Decentralized Voting Platform', techStack: 'Solidity, Ethereum, Web3.js' },
    { name: 'Cyber Sentinels', title: 'Security Audit Tool', techStack: 'Go, Docker, Kubernetes' },
    { name: 'ML Masters', title: 'Predictive Analytics Dashboard', techStack: 'Python, FastAPI, Scikit-learn' },
    { name: 'UI/UIX Unicorns', title: 'Accessibility Testing Suite', techStack: 'Svelte, Playwright, Axe-core' },
    { name: 'API Architects', title: 'API Gateway & Management', techStack: 'NestJS, Redis, MongoDB' },
  ];

  for (let i = 0; i < teamData.length; i++) {
    const team = await prisma.team.create({
      data: {
        sessionId: session.id,
        teamNumber: i + 1,
        name: teamData[i].name,
        presentationSlot: new Date(Date.now() + (i + 1) * 30 * 60 * 1000), // 30 min slots starting from now
        project: {
          create: {
            title: teamData[i].title,
            description: `A comprehensive ${teamData[i].title.toLowerCase()} built with modern technologies.`,
            techStack: teamData[i].techStack,
          },
        },
      },
    });

    // Add 2 students to each team
    const studentIndex1 = i * 2;
    const studentIndex2 = i * 2 + 1;

    if (studentIndex1 < students.length) {
      await prisma.teamMember.create({
        data: {
          teamId: team.id,
          userId: students[studentIndex1].id,
          role: 'LEADER',
        },
      });
    }
    if (studentIndex2 < students.length) {
      await prisma.teamMember.create({
        data: {
          teamId: team.id,
          userId: students[studentIndex2].id,
          role: 'MEMBER',
        },
      });
    }
  }
  console.log('✅ Created 10 teams with projects');

  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('Demo Credentials:');
  console.log('  Teacher: teacher@peergrader.com / teacher123');
  console.log('  Students: student1@peergrader.com / student123');
  console.log('            (student2-20 also available)');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
