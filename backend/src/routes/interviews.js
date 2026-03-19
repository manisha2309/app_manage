const express = require('express');
const prisma = require('../prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/interviews
router.get('/', authenticate, async (req, res) => {
  try {
    let whereClause = {};
    if (req.user.role === 'CANDIDATE') {
      whereClause = { application: { candidateId: req.user.id } };
    }

    const interviews = await prisma.interview.findMany({
      where: whereClause,
      include: {
        application: {
          include: { candidate: true, job: true },
        },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    res.json(interviews.map(formatInterview));
  } catch (err) {
    console.error('Get interviews error:', err);
    res.status(500).json({ message: 'Failed to fetch interviews' });
  }
});

// GET /api/interviews/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
      include: {
        application: {
          include: { candidate: true, job: true },
        },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    });

    if (!interview) return res.status(404).json({ message: 'Interview not found' });

    res.json(formatInterview(interview));
  } catch (err) {
    console.error('Get interview error:', err);
    res.status(500).json({ message: 'Failed to fetch interview' });
  }
});

// POST /api/interviews
router.post('/', authenticate, async (req, res) => {
  try {
    // const {
    //   applicationId, scheduledAt, meetingLink,
    //   interviewerId, status, durationMinutes, interviewType,
    // } = req.body;
    const {
  applicationId, scheduledAt, meetingLink,
  interviewerId, status, durationMinutes, interviewType, suggestedQuestions,
} = req.body;

    if (!applicationId) {
      return res.status(400).json({ message: 'applicationId is required' });
    }

    const application = await prisma.application.findFirst({
      where: { id: applicationId, deletedAt: null },
    });
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const interview = await prisma.interview.create({
      data: {
        applicationId,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        meetingLink: meetingLink || null,
        status: status || 'SCHEDULED',
        durationMinutes: durationMinutes || 60,
        interviewType: interviewType || 'TECHNICAL',
        // suggestedQuestions: suggestedQuestions || null, 
        feedback: suggestedQuestions?.interviewer ? `Interviewer: ${suggestedQuestions.interviewer}` : null,
      },
      include: {
        application: { include: { candidate: true, job: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    });

    // Add interviewer as participant
    const resolvedInterviewerId = interviewerId || req.user.id;
    const interviewerExists = await prisma.user.findUnique({
      where: { id: resolvedInterviewerId },
    });

    if (interviewerExists) {
      await prisma.interviewParticipant.create({
        data: {
          interviewId: interview.id,
          userId: resolvedInterviewerId,
          role: 'INTERVIEWER',
        },
      }).catch(() => {});
    }

    // Update application status
    await prisma.application.update({
      where: { id: applicationId },
      data: { status: 'INTERVIEW_SCHEDULED' },
    });

    const final = await prisma.interview.findUnique({
      where: { id: interview.id },
      include: {
        application: { include: { candidate: true, job: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    });

    res.status(201).json(formatInterview(final));
  } catch (err) {
    console.error('Create interview error:', err);
    res.status(500).json({ message: 'Failed to create interview' });
  }
});

// PATCH /api/interviews/:id
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
    });
    if (!interview) return res.status(404).json({ message: 'Interview not found' });

    const { scheduledAt, meetingLink, status, feedback } = req.body;

    const updated = await prisma.interview.update({
      where: { id: req.params.id },
      data: {
        ...(scheduledAt && { scheduledAt: new Date(scheduledAt) }),
        ...(meetingLink !== undefined && { meetingLink }),
        ...(status && { status }),
        ...(feedback !== undefined && { feedback }),
      },
      include: {
        application: { include: { candidate: true, job: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
    });

    if (status === 'COMPLETED') {
      await prisma.application.update({
        where: { id: interview.applicationId },
        data: { status: 'INTERVIEW_COMPLETED' },
      }).catch(() => {});
    }

    res.json(formatInterview(updated));
  } catch (err) {
    console.error('Update interview error:', err);
    res.status(500).json({ message: 'Failed to update interview' });
  }
});

// DELETE /api/interviews/:id
router.delete('/:id', authenticate, requireRole('ADMIN', 'RECRUITER'), async (req, res) => {
  try {
    const interview = await prisma.interview.findUnique({
      where: { id: req.params.id },
    });
    if (!interview) return res.status(404).json({ message: 'Interview not found' });

    await prisma.interview.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });

    await prisma.application.update({
      where: { id: interview.applicationId },
      data: { status: 'UNDER_REVIEW' },
    }).catch(() => {});

    res.status(204).send();
  } catch (err) {
    console.error('Delete interview error:', err);
    res.status(500).json({ message: 'Failed to delete interview' });
  }
});

function formatInterview(interview) {
  const primaryInterviewer = interview.participants?.[0]?.user || null;

  return {
    id: interview.id,
    applicationId: interview.applicationId,
    scheduledAt: interview.scheduledAt,
    meetingLink: interview.meetingLink || null,
    interviewerId: primaryInterviewer?.id || null,
    status: interview.status,
    // suggestedQuestions: null,
    // suggestedQuestions: interview.suggestedQuestions || null,
   // suggestedQuestions: interview.feedback ? { interviewer: interview.feedback.replace('Interviewer: ', '') } : null,
   suggestedQuestions: interview.feedback ? { interviewer: interview.feedback.replace('Interviewer: ', '') } : null,
   transcriptUrl: null,
    createdAt: interview.createdAt,
    updatedAt: interview.createdAt,
    application: interview.application ? {
      id: interview.application.id,
      jobId: interview.application.jobId,
      applicantId: interview.application.candidateId,
      status: interview.application.status,
      applicant: interview.application.candidate ? {
        id: interview.application.candidate.id,
        name: interview.application.candidate.fullName,
        email: interview.application.candidate.email,
      } : null,
      job: interview.application.job ? {
        id: interview.application.job.id,
        title: interview.application.job.title,
      } : null,
    } : null,
    interviewer: primaryInterviewer ? {
      id: primaryInterviewer.id,
      name: primaryInterviewer.fullName,
      email: primaryInterviewer.email,
    } : null,
  };
}

module.exports = router;