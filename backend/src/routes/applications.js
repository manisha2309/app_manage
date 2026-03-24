const { scoreAnswers } = require('../services/ai');
const express = require('express');
const prisma = require('../prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const STATUS_MAP = {
  'SUBMITTED': 'APPLIED',
  'UNDER_REVIEW': 'UNDER_REVIEW',
  'INTERVIEW_SCHEDULED': 'INTERVIEW_SCHEDULED',
  'INTERVIEWED': 'INTERVIEW_COMPLETED',
  'ACCEPTED': 'OFFERED',
  'REJECTED': 'REJECTED',
  'ONBOARDING': 'HIRED',
  'APPLIED': 'APPLIED',
  'SHORTLISTED': 'SHORTLISTED',
  'INTERVIEW_COMPLETED': 'INTERVIEW_COMPLETED',
  'OFFERED': 'OFFERED',
  'HIRED': 'HIRED',
};

const STATUS_MAP_REVERSE = {
  'APPLIED': 'SUBMITTED',
  'UNDER_REVIEW': 'UNDER_REVIEW',
  'SHORTLISTED': 'UNDER_REVIEW',
  'INTERVIEW_SCHEDULED': 'INTERVIEW_SCHEDULED',
  'INTERVIEW_COMPLETED': 'INTERVIEWED',
  'OFFERED': 'ACCEPTED',
  'HIRED': 'ONBOARDING',
  'REJECTED': 'REJECTED',
};

// GET /api/applications
router.get('/', authenticate, async (req, res) => {
  try {
    const whereClause =
      req.user.role === 'CANDIDATE'
        ? { candidateId: req.user.id, deletedAt: null }
        : { deletedAt: null };

    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        candidate: true,
        job: {
          include: {
            department: true,
            skills: { include: { skill: true } },
            questions: true,
          },
        },
        interviews: true,
        answers: { include: { question: true, }, },
      },
      orderBy: { appliedAt: 'desc' },
    });

    res.json(applications.map(formatApplication));
  } catch (err) {
    console.error('Get applications error:', err);
    res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

// GET /api/applications/job/:jobId
router.get('/job/:jobId', authenticate, async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: { jobId: req.params.jobId, deletedAt: null },
      include: {
        candidate: true,
        job: {
          include: {
            department: true,
            skills: { include: { skill: true } },
          },
        },
        interviews: true,
      },
      orderBy: { appliedAt: 'desc' },
    });

    res.json(applications.map(formatApplication));
  } catch (err) {
    console.error('Get applications by job error:', err);
    res.status(500).json({ message: 'Failed to fetch applications' });
  }
});

// GET /api/applications/:id
// GET /api/applications/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const application = await prisma.application.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        candidate: true,
        job: {
          include: {
            department: true,
            skills: { include: { skill: true } },
          },
        },
        interviews: true,
        answers: { include: { question: true } },
      },
    });

    if (!application) return res.status(404).json({ message: 'Application not found' });
    res.json(formatApplication(application));
  } catch (err) {
    console.error('Get application error:', err);
    res.status(500).json({ message: 'Failed to fetch application' });
  }
});
// router.get('/:id', authenticate, async (req, res) => {
//   try {
// const application = await prisma.application.findFirst({
//   where: { id: req.params.id },
//   include: {
//     job: {
//       include: {
//         questions: true,
//       }
//     },
//   },
// });

// console.log('📋 Application found:', application?.id);
// console.log('📋 Job found:', application?.job?.title);
// console.log('📋 Questions to score:', questionsAndAnswers.length);
//     if (!application) return res.status(404).json({ message: 'Application not found' });

//     res.json(formatApplication(application));
//   } catch (err) {
//     console.error('Get application error:', err);
//     res.status(500).json({ message: 'Failed to fetch application' });
//   }
// });

// POST /api/applications
router.post('/', async (req, res) => {
  try {
    const {
      jobId, applicantName, applicantEmail,
      phone, resumeUrl, linkedinUrl,
      llmAnalysis, score, status, flag, warningMessage,
    } = req.body;

    if (!jobId || !applicantName || !applicantEmail || !resumeUrl) {
      return res.status(400).json({ message: 'jobId, applicantName, applicantEmail, resumeUrl are required' });
    }

    const job = await prisma.job.findFirst({ where: { id: jobId, deletedAt: null } });
    if (!job) return res.status(404).json({ message: 'Job not found' });

    let candidate = await prisma.candidate.findUnique({
      where: { email: applicantEmail.toLowerCase() },
    });

    if (!candidate) {
      candidate = await prisma.candidate.create({
        data: {
          fullName: applicantName,
          email: applicantEmail.toLowerCase(),
          phone: phone || null,
          linkedinUrl: linkedinUrl || null,
        },
      });
    } else {
      candidate = await prisma.candidate.update({
        where: { id: candidate.id },
        data: {
          fullName: applicantName,
          phone: phone || candidate.phone,
          linkedinUrl: linkedinUrl || candidate.linkedinUrl,
        },
      });
    }

    const existingApp = await prisma.application.findFirst({
      where: { candidateId: candidate.id, jobId, deletedAt: null },
    });
    if (existingApp) {
      return res.status(409).json({ message: 'Already applied to this job' });
    }

    const analysisData = { ...(llmAnalysis || {}), flag: flag || 'PENDING' };
    const dbStatus = STATUS_MAP[status] || 'APPLIED';

    const application = await prisma.application.create({
      data: {
        candidateId: candidate.id,
        jobId,
        resumeUrl,
        status: dbStatus,
        score: score ? parseInt(score) : null,
        warningMessage: warningMessage || null,
        llmAnalysis: analysisData,
      },
      include: {
        candidate: true,
        job: {
          include: {
            department: true,
            skills: { include: { skill: true } },
          },
        },
        interviews: true,
      },
    });

    res.status(201).json(formatApplication(application));
  } catch (err) {
    console.error('Create application error:', err);
    res.status(500).json({ message: 'Failed to create application' });
  }
});

// PATCH /api/applications/:id
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const application = await prisma.application.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!application) return res.status(404).json({ message: 'Application not found' });

    const { status, llmAnalysis, score, warningMessage } = req.body;
    const dbStatus = status ? (STATUS_MAP[status] || status) : undefined;

    const updated = await prisma.application.update({
      where: { id: req.params.id },
      data: {
        ...(dbStatus && { status: dbStatus }),
        ...(llmAnalysis !== undefined && {
          llmAnalysis: { ...(application.llmAnalysis || {}), ...llmAnalysis },
        }),
        ...(score !== undefined && { score: parseInt(score) }),
        ...(warningMessage !== undefined && { warningMessage }),
      },
      include: {
        candidate: true,
        job: {
          include: {
            department: true,
            skills: { include: { skill: true } },
          },
        },
        interviews: true,
      },
    });

    res.json(formatApplication(updated));
  } catch (err) {
    console.error('Update application error:', err);
    res.status(500).json({ message: 'Failed to update application' });
  }
});

// DELETE /api/applications/:id
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const application = await prisma.application.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!application) return res.status(404).json({ message: 'Application not found' });

    if (req.user.role === 'CANDIDATE' && application.candidateId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await prisma.application.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), status: 'REJECTED' },
    });

    res.status(204).send();
  } catch (err) {
    console.error('Delete application error:', err);
    res.status(500).json({ message: 'Failed to delete application' });
  }
});

function formatApplication(app) {
  const llmData = app.llmAnalysis || {};

  return {
    id: app.id,
    jobId: app.jobId,
    applicantId: app.candidateId,
    status: STATUS_MAP_REVERSE[app.status] || app.status,
    llmAnalysis: llmData,
    score: app.score || null,
    flag: llmData.flag || 'PENDING',
    warningMessage: app.warningMessage || null,
    submittedAt: app.appliedAt,
    updatedAt: app.updatedAt,
    applicant: app.candidate ? {
      id: app.candidate.id,
      name: app.candidate.fullName,
      email: app.candidate.email,
      phone: app.candidate.phone || '',
      linkedinUrl: app.candidate.linkedinUrl || null,
      photoUrl: app.candidate.profilePhotoUrl || null,
      resumeUrl: app.resumeUrl,
      createdAt: app.candidate.createdAt,
      updatedAt: app.candidate.updatedAt,
    } : null,
    job: app.job ? {
      id: app.job.id,
      title: app.job.title,
      department: app.job.department?.name || '',
      location: app.job.location,
      type: app.job.jobType,
      shortDescription: app.job.shortDescription,
      fullDescription: app.job.fullDescription,
      requirements: {
        skills: app.job.skills?.map((s) => s.skill?.name) || [],
        experience: '',
        education: '',
      },
      ctcRange: app.job.salaryRange || null,
      isActive: app.job.status !== 'CLOSED',
      createdAt: app.job.createdAt,
      updatedAt: app.job.updatedAt,
    } : null,
    interviews: app.interviews || [],
    answers: app.answers || [],
  };
}
// DELETE /api/applications/candidate/:candidateId (soft delete)
router.delete('/candidate/:candidateId', authenticate, async (req, res) => {
  try {
    await prisma.candidate.update({
      where: { id: req.params.candidateId },
      data: { deletedAt: new Date() },
    });
    res.status(204).send();
  } catch (err) {
    console.error('Soft delete candidate error:', err);
    res.status(500).json({ message: 'Failed to delete candidate' });
  }
});
// POST /api/applications/:id/answers
// router.post('/:id/answers', async (req, res) => {
//   try {
//     const { answers } = req.body;
//     if (!answers || !Array.isArray(answers)) {
//       return res.status(400).json({ message: 'answers array is required' });
//     }

//     // Delete existing answers for this application
//     await prisma.applicationAnswer.deleteMany({
//       where: { applicationId: req.params.id },
//     });

//     // Save new answers
//     await prisma.applicationAnswer.createMany({
//       data: answers.map((a) => ({
//         applicationId: req.params.id,
//         questionId: a.questionId,
//         answerText: a.answerText || '',
//       })),
//     });

//     res.status(201).json({ message: 'Answers saved successfully' });
//   } catch (err) {
//     console.error('Save answers error:', err);
//     res.status(500).json({ message: 'Failed to save answers' });
//   }
// });
// POST /api/applications/:id/answers
router.post('/:id/answers', async (req, res) => {
  try {
    const { answers } = req.body;
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ message: 'answers array is required' });
    }

    // Delete existing answers
    await prisma.applicationAnswer.deleteMany({
      where: { applicationId: req.params.id },
    });

    // Save new answers
    await prisma.applicationAnswer.createMany({
      data: answers.map(a => ({
        applicationId: req.params.id,
        questionId: a.questionId,
        answerText: a.answerText || '',
      })),
    });

    // Get application with job details for scoring
    const application = await prisma.application.findFirst({
      where: { id: req.params.id },
      include: {
        job: true,
      },
    });

    if (application) {
      // Get questions for scoring
      const questions = await prisma.jobQuestion.findMany({
        where: { jobId: application.jobId },
      });

      // Build questions and answers array for AI
      const questionsAndAnswers = answers.map(a => {
        const question = questions.find(q => q.id === a.questionId);
        return {
          question: question?.question || '',
          answer: a.answerText || '',
        };
      }).filter(qa => qa.question);

      if (questionsAndAnswers.length > 0) {
        // Score answers using AI
        const aiResult = await scoreAnswers(
          application.job?.title || '',
          application.job?.fullDescription || '',
          questionsAndAnswers
        );

        // Save score to application
        await prisma.application.update({
          where: { id: req.params.id },
          data: {
            score: Math.round(aiResult.overallScore * 10), // Store as 0-100
            llmAnalysis: {
              ...(application.llmAnalysis || {}),
              answerScores: aiResult.scores,
              answerSummary: aiResult.summary,
              overallAnswerScore: aiResult.overallScore,
            },
          },
        });

        console.log(`✅ AI scored answers for application ${req.params.id}: ${aiResult.overallScore}/10`);
      }
    }

    res.status(201).json({ message: 'Answers saved and scored successfully' });
  } catch (err) {
    console.error('Save answers error:', err);
    res.status(500).json({ message: 'Failed to save answers' });
  }
});
module.exports = router;