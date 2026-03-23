const express = require('express');
const { generateJobQuestions } = require('../services/ai');
const prisma = require('../prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
async function getAdminId(prisma, userId) {
  // If bypass token, find the first admin user
  if (userId === 'admin') {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
    if (admin) return admin.id;
  }
  return userId;
}
// GET /api/jobs
router.get('/', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';

    const jobs = await prisma.job.findMany({
      where: {
        deletedAt: null,
        ...(includeInactive ? {} : { status: { not: 'CLOSED' } }),
      },
      include: {
        department: { select: { id: true, name: true } },
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(jobs.map(formatJob));
  } catch (err) {
    console.error('Get jobs error:', err);
    res.status(500).json({ message: 'Failed to fetch jobs' });
  }
});

// GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        department: true,
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
    });

    if (!job) return res.status(404).json({ message: 'Job not found' });

    res.json(formatJob(job));
  } catch (err) {
    console.error('Get job error:', err);
    res.status(500).json({ message: 'Failed to fetch job' });
  }
});

// POST /api/jobs
router.post('/', authenticate, requireRole('ADMIN', 'RECRUITER'), async (req, res) => {
  try {
    const {
      title, department, location, type,
      shortDescription, fullDescription,
      requirements, ctcRange, isActive,
      llmPrompt, scoringCriteria,
      numberOfPositions, targetDate, industry, status,
    } = req.body;

    if (!title || !location || !shortDescription || !fullDescription) {
      return res.status(400).json({ message: 'title, location, shortDescription, fullDescription are required' });
    }

    let departmentRecord = null;
    if (department) {
      departmentRecord = await prisma.department.upsert({
        where: { name: department },
        update: {},
        create: { name: department },
      });
    }

    const jobTypeMap = {
      'FULL_TIME': 'FULL_TIME', 'Full time': 'FULL_TIME',
      'PART_TIME': 'PART_TIME', 'CONTRACT': 'CONTRACT', 'INTERNSHIP': 'INTERNSHIP',
    };

    const job = await prisma.job.create({
      data: {
        title,
        shortDescription,
        fullDescription,
        location,
        jobType: jobTypeMap[type] || 'FULL_TIME',
        industry: industry || null,
        salaryRange: ctcRange || null,
        numberOfPositions: numberOfPositions || 1,
        targetDate: targetDate ? new Date(targetDate) : null,
        status: status || (isActive === false ? 'CLOSED' : 'IN_PROGRESS'),
        llmPrompt: llmPrompt || null,
        scoringCriteria: { ...(scoringCriteria || {}), requirements: requirements || {} },
        departmentId: departmentRecord?.id || null,
        createdById: await getAdminId(prisma, req.user.id),
      },
    });

    if (requirements?.skills?.length) {
      for (const skillName of requirements.skills) {
        const skill = await prisma.skill.upsert({
          where: { name: skillName },
          update: {},
          create: { name: skillName },
        });
        await prisma.jobSkill.upsert({
          where: { jobId_skillId: { jobId: job.id, skillId: skill.id } },
          update: {},
          create: { jobId: job.id, skillId: skill.id },
        });
      }
    }

    const jobWithSkills = await prisma.job.findUnique({
      where: { id: job.id },
      include: {
        department: true,
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
    });

    // res.status(201).json(formatJob(jobWithSkills));
    // Auto-generate questions using AI
    try {
      const skillNames = requirements?.skills?.join(', ') || '';
      const questions = await generateJobQuestions(
        title,
        fullDescription || shortDescription,
        skillNames
      );

      if (questions.length > 0) {
        await prisma.jobQuestion.createMany({
          data: questions.map(q => ({
            jobId: job.id,
            question: q.question,
            questionType: q.questionType || 'TEXT',
            isRequired: q.isRequired || false,
          })),
        });
        console.log(`✅ Generated ${questions.length} AI questions for job: ${title}`);
      }
    } catch (qErr) {
      console.error('Failed to generate questions:', qErr);
    }

    res.status(201).json(formatJob(jobWithSkills));
  } catch (err) {
    console.error('Create job error:', err);
    res.status(500).json({ message: 'Failed to create job' });
  }
});

// PATCH /api/jobs/:id
router.patch('/:id', authenticate, requireRole('ADMIN', 'RECRUITER'), async (req, res) => {
  try {
    const existing = await prisma.job.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!existing) return res.status(404).json({ message: 'Job not found' });

    const {
      title, department, location, type,
      shortDescription, fullDescription,
      requirements, ctcRange, isActive,
      llmPrompt, scoringCriteria,
      numberOfPositions, targetDate, industry, status,
    } = req.body;

    let departmentId = existing.departmentId;
    if (department) {
      const dept = await prisma.department.upsert({
        where: { name: department },
        update: {},
        create: { name: department },
      });
      departmentId = dept.id;
    }

    const jobTypeMap = {
      'FULL_TIME': 'FULL_TIME', 'Full time': 'FULL_TIME',
      'PART_TIME': 'PART_TIME', 'CONTRACT': 'CONTRACT', 'INTERNSHIP': 'INTERNSHIP',
    };

    await prisma.job.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title }),
        ...(location && { location }),
        ...(type && { jobType: jobTypeMap[type] || type }),
        ...(shortDescription && { shortDescription }),
        ...(fullDescription && { fullDescription }),
        ...(ctcRange !== undefined && { salaryRange: ctcRange }),
        ...(industry && { industry }),
        ...(numberOfPositions && { numberOfPositions }),
        ...(targetDate && { targetDate: new Date(targetDate) }),
        ...(departmentId && { departmentId }),
        ...(llmPrompt !== undefined && { llmPrompt }),
        ...(status && { status }),
        ...(isActive !== undefined && { status: isActive ? 'IN_PROGRESS' : 'CLOSED' }),
        ...(scoringCriteria !== undefined && {
          scoringCriteria: { ...(scoringCriteria || {}), requirements: requirements || {} },
        }),
      },
    });

    if (requirements?.skills) {
      await prisma.jobSkill.deleteMany({ where: { jobId: req.params.id } });
      for (const skillName of requirements.skills) {
        const skill = await prisma.skill.upsert({
          where: { name: skillName },
          update: {},
          create: { name: skillName },
        });
        await prisma.jobSkill.create({
          data: { jobId: req.params.id, skillId: skill.id },
        });
      }
    }

    const final = await prisma.job.findUnique({
      where: { id: req.params.id },
      include: {
        department: true,
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
    });

    res.json(formatJob(final));
  } catch (err) {
    console.error('Update job error:', err);
    res.status(500).json({ message: 'Failed to update job' });
  }
});


router.delete('/:id', authenticate, requireRole('ADMIN', 'RECRUITER'), async (req, res) => {
  try {
    const job = await prisma.job.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    // Soft delete all applications for this job
    const applications = await prisma.application.findMany({
      where: { jobId: req.params.id, deletedAt: null },
      include: { interviews: true },
    });

    for (const app of applications) {
      // Cancel all interviews for this application
      for (const interview of app.interviews) {
        await prisma.interview.update({
          where: { id: interview.id },
          data: { status: 'CANCELLED' },
        }).catch(() => {});
      }

      // Soft delete the application
      await prisma.application.update({
        where: { id: app.id },
        data: { deletedAt: new Date(), status: 'REJECTED' },
      }).catch(() => {});
    }

    // Soft delete the job
    await prisma.job.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), status: 'CLOSED' },
    });

    res.status(204).send();
  } catch (err) {
    console.error('Delete job error:', err);
    res.status(500).json({ message: 'Failed to delete job' });
  }
});
function formatJob(job) {
  const sc = job.scoringCriteria || {};
  const requirements = sc.requirements || {};

  return {
    id: job.id,
    title: job.title,
    department: job.department?.name || '',
    location: job.location,
    type: job.jobType,
    shortDescription: job.shortDescription,
    fullDescription: job.fullDescription,
    requirements: {
      skills: job.skills?.map((js) => js.skill?.name) || requirements.skills || [],
      experience: requirements.experience || job.experienceRequired || '',
      education: requirements.education || '',
    },
    ctcRange: job.salaryRange || null,
    isActive: job.status !== 'CLOSED' && job.status !== 'ON_HOLD',
    status: job.status,
    llmPrompt: job.llmPrompt || null,
    scoringCriteria: sc,
    industry: job.industry || null,
    numberOfPositions: job.numberOfPositions,
    targetDate: job.targetDate,
    createdById: job.createdById,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    _count: job._count || { applications: 0 },
  };
}
// GET /api/jobs/:id/questions
router.get('/:id/questions', async (req, res) => {
  try {
    const questions = await prisma.jobQuestion.findMany({
      where: { jobId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(questions);
  } catch (err) {
    console.error('Get questions error:', err);
    res.status(500).json({ message: 'Failed to fetch questions' });
  }
});

// POST /api/jobs/:id/questions
router.post('/:id/questions', authenticate, requireRole('ADMIN', 'RECRUITER'), async (req, res) => {
  try {
    const { questions } = req.body;
    if (!questions || !Array.isArray(questions)) {
      return res.status(400).json({ message: 'questions array is required' });
    }

    // Delete existing questions first
    await prisma.jobQuestion.deleteMany({ where: { jobId: req.params.id } });

    // Create new questions
    const created = await prisma.jobQuestion.createMany({
      data: questions.map((q) => ({
        jobId: req.params.id,
        question: q.question,
        questionType: q.questionType || 'TEXT',
        isRequired: q.isRequired || false,
      })),
    });

    const saved = await prisma.jobQuestion.findMany({
      where: { jobId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });

    res.status(201).json(saved);
  } catch (err) {
    console.error('Save questions error:', err);
    res.status(500).json({ message: 'Failed to save questions' });
  }
});
module.exports = router;