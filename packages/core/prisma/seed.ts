import {
  PrismaClient,
  Role,
  UserMode,
  VerificationStatus,
  ResourceStatus,
  ScanStatus,
  HelpRequestStatus,
} from '@prisma/client';
import { hash } from '@node-rs/argon2';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting LearnLoop database seeding...');

  // 1. Password hashing for demo accounts (Argon2id compliant with SR-01)
  const studentPassword = process.env.DEV_SEED_STUDENT_PASSWORD || 'Password123!';
  const adminPassword = process.env.DEV_SEED_ADMIN_PASSWORD || 'AdminPassword123!';

  const studentPasswordHash = await hash(studentPassword, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });

  const adminPasswordHash = await hash(adminPassword, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1,
  });

  // 2. Universities (8 Pakistani Universities)
  const universitiesData = [
    {
      name: 'National University of Computer and Emerging Sciences',
      shortName: 'FAST-NUCES',
      domain: 'nu.edu.pk',
      aliases: ['FAST', 'NUCES', 'FAST-NU'],
    },
    {
      name: 'National University of Sciences and Technology',
      shortName: 'NUST',
      domain: 'nust.edu.pk',
      aliases: ['NUST', 'SEECS', 'SMME'],
    },
    {
      name: 'Ghulam Ishaq Khan Institute of Engineering Sciences and Technology',
      shortName: 'GIKI',
      domain: 'giki.edu.pk',
      aliases: ['GIKI', 'GIK'],
    },
    {
      name: 'COMSATS University Islamabad',
      shortName: 'COMSATS',
      domain: 'comsats.edu.pk',
      aliases: ['COMSATS', 'CUI'],
    },
    {
      name: 'Lahore University of Management Sciences',
      shortName: 'LUMS',
      domain: 'lums.edu.pk',
      aliases: ['LUMS', 'SSE'],
    },
    {
      name: 'University of Engineering and Technology Lahore',
      shortName: 'UET Lahore',
      domain: 'uet.edu.pk',
      aliases: ['UET', 'UETL'],
    },
    {
      name: 'Institute of Business Administration Karachi',
      shortName: 'IBA Karachi',
      domain: 'iba.edu.pk',
      aliases: ['IBA'],
    },
    {
      name: 'Information Technology University Lahore',
      shortName: 'ITU',
      domain: 'itu.edu.pk',
      aliases: ['ITU'],
    },
  ];

  const universityMap = new Map<string, string>();
  for (const u of universitiesData) {
    const record = await prisma.university.upsert({
      where: { domain: u.domain },
      update: { name: u.name, shortName: u.shortName, aliases: u.aliases },
      create: u,
    });
    universityMap.set(u.shortName, record.id);
  }

  // 3. Programs (BSCS, BSSE, BSDS, BSAI)
  const programsData = [
    { code: 'BSCS', name: 'BS Computer Science' },
    { code: 'BSSE', name: 'BS Software Engineering' },
    { code: 'BSDS', name: 'BS Data Science' },
    { code: 'BSAI', name: 'BS Artificial Intelligence' },
  ];

  const programMap = new Map<string, string>();
  for (const [shortName, uId] of universityMap.entries()) {
    for (const prog of programsData) {
      const p = await prisma.program.upsert({
        where: {
          universityId_code: {
            universityId: uId,
            code: prog.code,
          },
        },
        update: { name: prog.name },
        create: {
          universityId: uId,
          code: prog.code,
          name: prog.name,
        },
      });
      programMap.set(`${shortName}-${prog.code}`, p.id);
    }
  }

  // 4. Real Courses (~25 courses)
  const coursesCatalog = [
    { code: 'CS1001', name: 'Programming Fundamentals', aliases: ['PF', 'Intro to Programming'] },
    { code: 'CS1002', name: 'Object Oriented Programming', aliases: ['OOP', 'Object-Oriented'] },
    {
      code: 'CS2001',
      name: 'Data Structures and Algorithms',
      aliases: ['DSA', 'Data Structures', 'Algo'],
    },
    {
      code: 'CS2002',
      name: 'Computer Architecture & Assembly',
      aliases: ['COAL', 'Assembly', 'Architecture'],
    },
    { code: 'CS2003', name: 'Discrete Mathematics', aliases: ['DM', 'Discrete Structures'] },
    { code: 'CS2004', name: 'Database Systems', aliases: ['DB', 'DBMS', 'Databases', 'SQL'] },
    { code: 'CS3001', name: 'Operating Systems', aliases: ['OS', 'Operating System Concepts'] },
    {
      code: 'CS3002',
      name: 'Design and Analysis of Algorithms',
      aliases: ['DAA', 'Advanced Algorithms'],
    },
    { code: 'CS3003', name: 'Computer Networks', aliases: ['CN', 'Networks'] },
    {
      code: 'CS3004',
      name: 'Theory of Automata',
      aliases: ['TOA', 'Automata', 'Computation Theory'],
    },
    { code: 'CS3005', name: 'Software Engineering', aliases: ['SE', 'Software Design'] },
    { code: 'CS3006', name: 'Artificial Intelligence', aliases: ['AI', 'Intro to AI'] },
    { code: 'CS3007', name: 'Web Technologies', aliases: ['Web Dev', 'Web Tech', 'Full Stack'] },
    { code: 'CS4001', name: 'Machine Learning', aliases: ['ML', 'Machine Learning Concepts'] },
    { code: 'CS4002', name: 'Information Security', aliases: ['InfoSec', 'Cyber Security'] },
    { code: 'CS4003', name: 'Cloud Computing', aliases: ['Cloud', 'Distributed Systems'] },
    {
      code: 'CS4004',
      name: 'Mobile Application Development',
      aliases: ['Mobile Dev', 'Android', 'Flutter'],
    },
    { code: 'CS4005', name: 'Compiler Construction', aliases: ['CC', 'Compilers'] },
    { code: 'EE1001', name: 'Digital Logic Design', aliases: ['DLD', 'Logic Design'] },
    { code: 'MT1001', name: 'Calculus & Analytical Geometry', aliases: ['Calculus 1', 'Calc'] },
    { code: 'MT1002', name: 'Linear Algebra', aliases: ['LA', 'Vectors & Matrices'] },
    { code: 'MT2001', name: 'Differential Equations', aliases: ['Diff Eq'] },
    { code: 'MT2002', name: 'Probability & Statistics', aliases: ['Stats', 'Prob and Stats'] },
    { code: 'MT3001', name: 'Numerical Computing', aliases: ['Numerical Analysis'] },
    { code: 'CS4006', name: 'Human Computer Interaction', aliases: ['HCI', 'UX Design'] },
  ];

  const courseRecords: { id: string; name: string; code: string; uShort: string }[] = [];
  for (const [shortName, uId] of universityMap.entries()) {
    for (const c of coursesCatalog) {
      const rec = await prisma.course.upsert({
        where: {
          universityId_code: {
            universityId: uId,
            code: c.code,
          },
        },
        update: { name: c.name, aliases: c.aliases },
        create: {
          universityId: uId,
          code: c.code,
          name: c.name,
          aliases: c.aliases,
        },
      });
      courseRecords.push({ id: rec.id, name: rec.name, code: rec.code, uShort: shortName });
    }
  }

  // 5. System Admin & Moderator Accounts
  await prisma.user.upsert({
    where: { email: 'admin@learnloop.pk' },
    update: { passwordHash: adminPasswordHash, role: Role.ADMIN },
    create: {
      email: 'admin@learnloop.pk',
      fullName: 'System Administrator',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      verificationStatus: VerificationStatus.VERIFIED,
    },
  });

  await prisma.user.upsert({
    where: { email: 'moderator@learnloop.pk' },
    update: { passwordHash: adminPasswordHash, role: Role.MODERATOR },
    create: {
      email: 'moderator@learnloop.pk',
      fullName: 'Lead Moderator',
      passwordHash: adminPasswordHash,
      role: Role.MODERATOR,
      verificationStatus: VerificationStatus.VERIFIED,
    },
  });

  // 6. 12 Demo Students across universities
  const studentsData = [
    {
      email: 'ayesha.khan@nu.edu.pk',
      fullName: 'Ayesha Khan',
      uShort: 'FAST-NUCES',
      progCode: 'BSCS',
      semester: 6,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.LEARNING,
    },
    {
      email: 'ali.raza@nust.edu.pk',
      fullName: 'Ali Raza',
      uShort: 'NUST',
      progCode: 'BSCS',
      semester: 8,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.TEACHING,
    },
    {
      email: 'bilal.ahmed@giki.edu.pk',
      fullName: 'Bilal Ahmed',
      uShort: 'GIKI',
      progCode: 'BSSE',
      semester: 7,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.TEACHING,
    },
    {
      email: 'fatima.zahra@comsats.edu.pk',
      fullName: 'Fatima Zahra',
      uShort: 'COMSATS',
      progCode: 'BSCS',
      semester: 4,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.LEARNING,
    },
    {
      email: 'zainab.tariq@lums.edu.pk',
      fullName: 'Zainab Tariq',
      uShort: 'LUMS',
      progCode: 'BSCS',
      semester: 8,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.TEACHING,
    },
    {
      email: 'usman.farooq@uet.edu.pk',
      fullName: 'Usman Farooq',
      uShort: 'UET Lahore',
      progCode: 'BSCS',
      semester: 5,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.LEARNING,
    },
    {
      email: 'hamza.malik@iba.edu.pk',
      fullName: 'Hamza Malik',
      uShort: 'IBA Karachi',
      progCode: 'BSCS',
      semester: 6,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.TEACHING,
    },
    {
      email: 'mariam.sohail@itu.edu.pk',
      fullName: 'Mariam Sohail',
      uShort: 'ITU',
      progCode: 'BSAI',
      semester: 4,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.TEACHING,
    },
    {
      email: 'saad.iqbal@nu.edu.pk',
      fullName: 'Saad Iqbal',
      uShort: 'FAST-NUCES',
      progCode: 'BSCS',
      semester: 3,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.LEARNING,
    },
    {
      email: 'sara.ahmed@nust.edu.pk',
      fullName: 'Sara Ahmed',
      uShort: 'NUST',
      progCode: 'BSSE',
      semester: 5,
      status: VerificationStatus.VERIFIED,
      mode: UserMode.LEARNING,
    },
    {
      email: 'hassan.ali@comsats.edu.pk',
      fullName: 'Hassan Ali',
      uShort: 'COMSATS',
      progCode: 'BSDS',
      semester: 2,
      status: VerificationStatus.PENDING,
      mode: UserMode.LEARNING,
    },
    {
      email: 'zoya.rehman@lums.edu.pk',
      fullName: 'Zoya Rehman',
      uShort: 'LUMS',
      progCode: 'BSCS',
      semester: 1,
      status: VerificationStatus.UNVERIFIED,
      mode: UserMode.LEARNING,
    },
  ];

  const studentUserMap = new Map<string, string>();
  for (const s of studentsData) {
    const uId = universityMap.get(s.uShort);
    const pId = programMap.get(`${s.uShort}-${s.progCode}`);

    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        fullName: s.fullName,
        universityId: uId,
        programId: pId,
        semester: s.semester,
        verificationStatus: s.status,
        mode: s.mode,
      },
      create: {
        email: s.email,
        passwordHash: studentPasswordHash,
        fullName: s.fullName,
        role: Role.STUDENT,
        mode: s.mode,
        universityId: uId,
        programId: pId,
        semester: s.semester,
        verificationStatus: s.status,
      },
    });
    studentUserMap.set(s.email, user.id);
  }

  // 7. 6 Tutors with profiles, subjects, and weekly availabilities
  const tutorsConfig = [
    {
      email: 'ali.raza@nust.edu.pk',
      headline: 'DSA & Operating Systems Tutor · Ex-TA at NUST',
      bio: 'Final year CS at NUST with 3.8 GPA. Focused on helping students master Trees, Graphs, Dynamic Programming, and OS synchronization.',
      hourlyRateMinor: 150000, // 1500 PKR
      subjectCodes: ['CS2001', 'CS3001'],
      availabilities: [
        { dayOfWeek: 1, startTime: '18:00', endTime: '21:00' },
        { dayOfWeek: 3, startTime: '18:00', endTime: '21:00' },
        { dayOfWeek: 6, startTime: '14:00', endTime: '18:00' },
      ],
    },
    {
      email: 'zainab.tariq@lums.edu.pk',
      headline: 'Machine Learning & Python Mentorship',
      bio: 'Research fellow at LUMS. Teaching Python, Linear Algebra, and introductory ML foundations.',
      hourlyRateMinor: 200000, // 2000 PKR
      subjectCodes: ['CS4001', 'MT1002'],
      availabilities: [
        { dayOfWeek: 2, startTime: '17:00', endTime: '20:00' },
        { dayOfWeek: 4, startTime: '17:00', endTime: '20:00' },
      ],
    },
    {
      email: 'bilal.ahmed@giki.edu.pk',
      headline: 'Computer Networks & InfoSec Specialist',
      bio: 'GIKI senior. Practical, lab-oriented guidance on socket programming, Cisco packet tracer, and protocol analysis.',
      hourlyRateMinor: 120000, // 1200 PKR
      subjectCodes: ['CS3003', 'CS4002'],
      availabilities: [
        { dayOfWeek: 5, startTime: '19:00', endTime: '22:00' },
        { dayOfWeek: 0, startTime: '15:00', endTime: '18:00' },
      ],
    },
    {
      email: 'ayesha.khan@nu.edu.pk',
      headline: 'OOP & C++ Practice Sessions',
      bio: 'FAST junior. Breaking down complex C++ concepts, memory management, pointers, and class design into plain English.',
      hourlyRateMinor: 100000, // 1000 PKR
      subjectCodes: ['CS1002', 'CS1001'],
      availabilities: [
        { dayOfWeek: 2, startTime: '19:00', endTime: '22:00' },
        { dayOfWeek: 6, startTime: '10:00', endTime: '13:00' },
      ],
    },
    {
      email: 'hamza.malik@iba.edu.pk',
      headline: 'Database Systems & SQL Mastery',
      bio: 'Relational design, normalization, complex joins, indexing strategies and transaction management.',
      hourlyRateMinor: 120000, // 1200 PKR
      subjectCodes: ['CS2004'],
      availabilities: [
        { dayOfWeek: 1, startTime: '16:00', endTime: '19:00' },
        { dayOfWeek: 4, startTime: '16:00', endTime: '19:00' },
      ],
    },
    {
      email: 'mariam.sohail@itu.edu.pk',
      headline: 'Discrete Math & Calculus Tutor',
      bio: 'Passionate about mathematical foundations. Step-by-step problem walkthroughs for proof techniques and logic.',
      hourlyRateMinor: 100000, // 1000 PKR
      subjectCodes: ['CS2003', 'MT1001'],
      availabilities: [
        { dayOfWeek: 3, startTime: '16:00', endTime: '19:00' },
        { dayOfWeek: 6, startTime: '11:00', endTime: '14:00' },
      ],
    },
  ];

  for (const t of tutorsConfig) {
    const userId = studentUserMap.get(t.email);
    if (!userId) continue;

    const profile = await prisma.tutorProfile.upsert({
      where: { userId },
      update: {
        headline: t.headline,
        bio: t.bio,
        hourlyRateMinor: t.hourlyRateMinor,
        isVerifiedTutor: true,
      },
      create: {
        userId,
        headline: t.headline,
        bio: t.bio,
        hourlyRateMinor: t.hourlyRateMinor,
        isVerifiedTutor: true,
      },
    });

    // Availabilities
    for (const a of t.availabilities) {
      await prisma.availability.upsert({
        where: {
          tutorProfileId_dayOfWeek_startTime_endTime: {
            tutorProfileId: profile.id,
            dayOfWeek: a.dayOfWeek,
            startTime: a.startTime,
            endTime: a.endTime,
          },
        },
        update: {},
        create: {
          tutorProfileId: profile.id,
          dayOfWeek: a.dayOfWeek,
          startTime: a.startTime,
          endTime: a.endTime,
        },
      });
    }

    // Subjects
    for (const code of t.subjectCodes) {
      const match = courseRecords.find((c) => c.code === code);
      if (match) {
        await prisma.tutorSubject.upsert({
          where: {
            tutorProfileId_courseId: {
              tutorProfileId: profile.id,
              courseId: match.id,
            },
          },
          update: {},
          create: {
            tutorProfileId: profile.id,
            courseId: match.id,
          },
        });
      }
    }
  }

  // 8. 20 Realistic Resources
  const resourcesList = [
    {
      ownerEmail: 'ayesha.khan@nu.edu.pk',
      courseCode: 'CS2001',
      uShort: 'FAST-NUCES',
      title: 'Trees & Graphs Complete Exam Summary',
      description:
        'Comprehensive handwritten summaries on AVL trees, Red-Black rotations, Dijkstra, and BFS/DFS with FAST past paper patterns.',
      topic: 'Non-Linear Data Structures',
      semester: 3,
      priceMinor: 0, // Free
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'ali.raza@nust.edu.pk',
      courseCode: 'CS3001',
      uShort: 'NUST',
      title: 'OS Process Synchronization & Deadlocks Cheat Sheet',
      description:
        'Step-by-step solving guide for Producer-Consumer, Dining Philosophers, and Bankers Algorithm with visual traces.',
      topic: 'Concurrency & Deadlocks',
      semester: 4,
      priceMinor: 25000, // 250 PKR
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'bilal.ahmed@giki.edu.pk',
      courseCode: 'CS3003',
      uShort: 'GIKI',
      title: 'Subnetting & TCP Sliding Window Visual Walkthrough',
      description:
        'Classless Inter-Domain Routing (CIDR) problem set with step-by-step bit calculations and TCP congestion window graphs.',
      topic: 'Transport & Network Layer',
      semester: 5,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'fatima.zahra@comsats.edu.pk',
      courseCode: 'CS2004',
      uShort: 'COMSATS',
      title: 'Database Normalization from 1NF to BCNF (Solved Examples)',
      description:
        'Clean notes on functional dependency closures, candidate keys determination, and lossless join decomposition.',
      topic: 'Relational Design & Normalization',
      semester: 4,
      priceMinor: 15000, // 150 PKR
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'zainab.tariq@lums.edu.pk',
      courseCode: 'MT1002',
      uShort: 'LUMS',
      title: 'Eigenvalues, Eigenvectors & SVD Explained with Intuition',
      description:
        'Geometric perspective on matrix diagonalization, PCA decomposition, and orthonormal projections.',
      topic: 'Matrix Factorization',
      semester: 2,
      priceMinor: 30000, // 300 PKR
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'usman.farooq@uet.edu.pk',
      courseCode: 'CS1002',
      uShort: 'UET Lahore',
      title: 'Polymorphism & Virtual Functions Memory Layout in C++',
      description:
        'In-depth breakdown of vptr and vtable mechanics, multiple inheritance ambiguities, and abstract interfaces.',
      topic: 'Object Oriented Design',
      semester: 2,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'hamza.malik@iba.edu.pk',
      courseCode: 'CS3004',
      uShort: 'IBA Karachi',
      title: 'Pumping Lemma & Turing Machine State Diagrams',
      description:
        'Structured proofs for non-regular and non-context-free languages, with clear step-by-step adversary games.',
      topic: 'Computation Theory',
      semester: 5,
      priceMinor: 20000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'mariam.sohail@itu.edu.pk',
      courseCode: 'CS2003',
      uShort: 'ITU',
      title: 'Proof Techniques & Recurrence Relations Handbook',
      description:
        'Mathematical induction, strong induction, pigeonhole principle, and solving recurrences via Master Theorem.',
      topic: 'Discrete Math Foundations',
      semester: 3,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'saad.iqbal@nu.edu.pk',
      courseCode: 'CS1001',
      uShort: 'FAST-NUCES',
      title: 'Pointer Arithmetic & Dynamic Memory Management in C',
      description:
        'Malloc, calloc, realloc pitfalls, dangling pointers, memory leaks, and 2D dynamic arrays illustrated with diagrams.',
      topic: 'C Memory Model',
      semester: 1,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'sara.ahmed@nust.edu.pk',
      courseCode: 'CS3005',
      uShort: 'NUST',
      title: 'Design Patterns in Practice: Gang of Four with Code Examples',
      description:
        'Singleton, Factory, Observer, Decorator, and Strategy patterns implemented cleanly with UML diagrams.',
      topic: 'Software Architecture',
      semester: 5,
      priceMinor: 20000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'ali.raza@nust.edu.pk',
      courseCode: 'CS3002',
      uShort: 'NUST',
      title: 'Dynamic Programming Masterclass: 0/1 Knapsack to LCS',
      description:
        'Top-down memoization vs bottom-up tabulation tables for classic DP problems asked in Pakistani university exams.',
      topic: 'Algorithm Design',
      semester: 5,
      priceMinor: 35000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'ayesha.khan@nu.edu.pk',
      courseCode: 'CS2002',
      uShort: 'FAST-NUCES',
      title: 'x86 Assembly 32-bit Architecture & Interrupts Guide',
      description:
        'Registers layout, stack frames, calling conventions, and basic screen buffer manipulation.',
      topic: 'Computer Organization & Assembly',
      semester: 4,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'bilal.ahmed@giki.edu.pk',
      courseCode: 'CS4002',
      uShort: 'GIKI',
      title: 'Applied Cryptography: RSA, AES & Digital Signatures',
      description:
        'Modular arithmetic basics, RSA key generation, public key encryption, and message authentication codes.',
      topic: 'Network & System Security',
      semester: 6,
      priceMinor: 25000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'fatima.zahra@comsats.edu.pk',
      courseCode: 'MT2002',
      uShort: 'COMSATS',
      title: 'Bayes Theorem & Probability Distributions Quick Reference',
      description:
        'Binomial, Poisson, Normal, and Exponential distributions with standard z-table lookups.',
      topic: 'Probability & Statistics',
      semester: 3,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'zainab.tariq@lums.edu.pk',
      courseCode: 'CS4001',
      uShort: 'LUMS',
      title: 'Gradient Descent & Backpropagation from Scratch in NumPy',
      description:
        'Mathematical derivation of loss gradients and chain rule for feedforward neural networks without PyTorch.',
      topic: 'Machine Learning Foundations',
      semester: 7,
      priceMinor: 40000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'usman.farooq@uet.edu.pk',
      courseCode: 'EE1001',
      uShort: 'UET Lahore',
      title: 'K-Maps Simplification & Finite State Machines',
      description:
        'Karnaugh maps up to 5 variables, hazard detection, Mealy vs Moore state machines with flip-flop excitations.',
      topic: 'Digital Logic Design',
      semester: 2,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'hamza.malik@iba.edu.pk',
      courseCode: 'CS3007',
      uShort: 'IBA Karachi',
      title: 'Modern REST API Design & JWT Authentication Mechanics',
      description:
        'HTTP status codes, idempotent methods, refresh tokens, cookie security and CORS headers explained.',
      topic: 'Web Development',
      semester: 6,
      priceMinor: 15000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'mariam.sohail@itu.edu.pk',
      courseCode: 'MT1001',
      uShort: 'ITU',
      title: 'Integration Techniques: By Parts, Partial Fractions & Trig Subs',
      description: 'Formula reference sheet and 25 worked problems for Calculus 1 finals.',
      topic: 'Calculus',
      semester: 1,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'saad.iqbal@nu.edu.pk',
      courseCode: 'CS2001',
      uShort: 'FAST-NUCES',
      title: 'Hash Tables, Collision Resolution & Bloom Filters',
      description:
        'Chaining vs open addressing (linear probing, quadratic probing, double hashing) and load factor analysis.',
      topic: 'Hashing',
      semester: 3,
      priceMinor: 10000,
      status: ResourceStatus.PUBLISHED,
    },
    {
      ownerEmail: 'sara.ahmed@nust.edu.pk',
      courseCode: 'CS4003',
      uShort: 'NUST',
      title: 'CAP Theorem, Consensus & Raft Overview',
      description:
        'Consistency, Availability, Partition tolerance trade-offs and leader election in distributed systems.',
      topic: 'Distributed Systems',
      semester: 7,
      priceMinor: 25000,
      status: ResourceStatus.PUBLISHED,
    },
    // SR-10 / SR-08 Test Payloads:
    {
      ownerEmail: 'ayesha.khan@nu.edu.pk',
      courseCode: 'CS2001',
      uShort: 'FAST-NUCES',
      title: "<script>alert('XSS-DRAFT')</script>",
      description: '"><img src=x onerror=alert(1)> Draft payload for security verification',
      topic: 'Security Test',
      semester: 3,
      priceMinor: 0,
      status: ResourceStatus.DRAFT, // Must not be visible to unauthenticated or non-owners
    },
    {
      ownerEmail: 'ali.raza@nust.edu.pk',
      courseCode: 'CS3001',
      uShort: 'NUST',
      title: '<b>HTML in Title Test</b> & "quotes"',
      description:
        '<iframe src="javascript:alert(1)"></iframe> Description with potential XSS tags',
      topic: 'XSS Encoding Test',
      semester: 4,
      priceMinor: 0,
      status: ResourceStatus.PUBLISHED,
    },
  ];

  for (const r of resourcesList) {
    const ownerId = studentUserMap.get(r.ownerEmail);
    const course = courseRecords.find((c) => c.code === r.courseCode && c.uShort === r.uShort);
    if (!ownerId || !course) continue;

    const resource = await prisma.resource.create({
      data: {
        ownerId,
        courseId: course.id,
        title: r.title,
        description: r.description,
        topic: r.topic,
        semester: r.semester,
        priceMinor: r.priceMinor,
        status: r.status,
      },
    });

    const fileStorageKey = `seed_resource_${crypto.randomBytes(8).toString('hex')}.pdf`;
    const fakeChecksum = crypto.createHash('sha256').update(r.title).digest('hex');

    await prisma.resourceFile.create({
      data: {
        resourceId: resource.id,
        filename: `${r.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`,
        storageKey: fileStorageKey,
        mime: 'application/pdf',
        sizeBytes: 1024 * 1024 * 2, // 2MB
        sha256: fakeChecksum,
        scanStatus: ScanStatus.CLEAN,
      },
    });
  }

  // 8B. Seed Saved Resources for demo users
  const ayeshaId = studentUserMap.get('ayesha.khan@nu.edu.pk');
  const aliId = studentUserMap.get('ali.raza@nust.edu.pk');
  const publishedResources = await prisma.resource.findMany({
    where: { status: ResourceStatus.PUBLISHED },
    take: 4,
  });

  if (ayeshaId && publishedResources.length >= 2) {
    for (const res of publishedResources.slice(0, 2)) {
      await prisma.savedResource.upsert({
        where: {
          userId_resourceId: {
            userId: ayeshaId,
            resourceId: res.id,
          },
        },
        update: {},
        create: {
          userId: ayeshaId,
          resourceId: res.id,
        },
      });
    }
  }

  if (aliId && publishedResources.length >= 4) {
    for (const res of publishedResources.slice(2, 4)) {
      await prisma.savedResource.upsert({
        where: {
          userId_resourceId: {
            userId: aliId,
            resourceId: res.id,
          },
        },
        update: {},
        create: {
          userId: aliId,
          resourceId: res.id,
        },
      });
    }
  }

  // 9. 8 Realistic Help Requests
  const helpRequestsData = [
    {
      requesterEmail: 'ayesha.khan@nu.edu.pk',
      courseCode: 'CS2001',
      uShort: 'FAST-NUCES',
      title: 'Help debugging Red-Black Tree rotation double-black case',
      details:
        'Working on FAST CS2001 assignment 3. Having trouble identifying when sibling is black with black children in deletion. Need someone to review my logic.',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'fatima.zahra@comsats.edu.pk',
      courseCode: 'CS3001',
      uShort: 'COMSATS',
      title: 'Confusion about Multi-level Feedback Queue (MLFQ) priority boosting',
      details:
        'Exam in 3 days. Need a quick explanation on how MLFQ prevents starvation of CPU-bound processes when I/O-bound jobs keep arriving.',
      status: HelpRequestStatus.HAS_RESPONSES,
    },
    {
      requesterEmail: 'usman.farooq@uet.edu.pk',
      courseCode: 'CS2004',
      uShort: 'UET Lahore',
      title: 'Need help optimizing complex SQL query with multiple joins and grouping',
      details:
        'My query is taking over 4 seconds on a test dataset. Need guidance on composite index creation and checking EXPLAIN output.',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'saad.iqbal@nu.edu.pk',
      courseCode: 'CS2003',
      uShort: 'FAST-NUCES',
      title: 'Stuck on Strong Induction proof for binary tree vertex relations',
      details:
        'Trying to prove that a full binary tree with n internal vertices has n+1 leaves. Base cases are clear, but inductive step gets messy.',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'sara.ahmed@nust.edu.pk',
      courseCode: 'CS3003',
      uShort: 'NUST',
      title: 'Wireshark packet capture analysis: 3-way handshake reset flags',
      details:
        'Looking at packet captures where client sends SYN and server responds with RST,ACK. Want to understand common causes in firewall settings.',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'hassan.ali@comsats.edu.pk',
      courseCode: 'CS1001',
      uShort: 'COMSATS',
      title: 'Beginner question: Segmentation fault when returning local array pointer',
      details:
        'Getting undefined values when returning pointer from function in C. How does stack frame allocation affect local pointers?',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'zoya.rehman@lums.edu.pk',
      courseCode: 'MT1001',
      uShort: 'LUMS',
      title: 'Epsilon-Delta definition of limits: conceptual walkthrough',
      details:
        'Freshman finding epsilon-delta proofs completely counter-intuitive. Looking for a tutor or senior student to break it down.',
      status: HelpRequestStatus.OPEN,
    },
    {
      requesterEmail: 'bilal.ahmed@giki.edu.pk',
      courseCode: 'CS4002',
      uShort: 'GIKI',
      title: 'Diffie-Hellman Key Exchange Man-in-the-Middle demonstration',
      details:
        'Preparing a presentation on why unauthenticated DH exchange is vulnerable. Want to confirm my interceptor calculation script.',
      status: HelpRequestStatus.COMPLETED,
    },
  ];

  for (const hr of helpRequestsData) {
    const requesterId = studentUserMap.get(hr.requesterEmail);
    const course = courseRecords.find((c) => c.code === hr.courseCode && c.uShort === hr.uShort);
    if (!requesterId || !course) continue;

    await prisma.helpRequest.create({
      data: {
        requesterId,
        courseId: course.id,
        title: hr.title,
        details: hr.details,
        status: hr.status,
      },
    });
  }

  // 10. Initial Genesis Audit Log Entry with Cryptographic Hash Chain
  const genesisHash = crypto
    .createHash('sha256')
    .update('GENESIS_BLOCK_LEARNLOOP_AUDIT_LOG')
    .digest('hex');
  const firstActionHash = crypto
    .createHash('sha256')
    .update(`1:${genesisHash}:DATABASE_INITIALIZED:SYSTEM`)
    .digest('hex');

  const existingAudit = await prisma.auditLog.findFirst({ where: { sequenceNumber: 1 } });
  if (!existingAudit) {
    await prisma.auditLog.create({
      data: {
        sequenceNumber: 1,
        action: 'DATABASE_INITIALIZED',
        targetType: 'SYSTEM',
        metadata: { info: 'LearnLoop database initialized and seeded' },
        prevHash: genesisHash,
        hash: firstActionHash,
      },
    });
  }

  console.log('✅ LearnLoop database successfully seeded!');
  console.log('📋 Seeded counts:');
  console.log(`   - Universities: ${universitiesData.length}`);
  console.log(`   - Courses: ${coursesCatalog.length}`);
  console.log(`   - Demo Students: ${studentsData.length}`);
  console.log(`   - Tutors: ${tutorsConfig.length}`);
  console.log(`   - Resources: ${resourcesList.length}`);
  console.log(`   - Help Requests: ${helpRequestsData.length}`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
