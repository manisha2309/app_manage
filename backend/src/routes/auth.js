const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const signToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// Admin login
router.post('/login', async (req, res) => {
  try {
    const { username, password, email } = req.body;
    const identifier = email || username;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const user = await prisma.user.findUnique({
      where: { email: identifier.toLowerCase() },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Applicant register
// router.post('/applicant/register', async (req, res) => {
//   try {
//     const { fullName, email, password, phone, linkedinUrl } = req.body;

//     if (!fullName || !email || !password) {
//       return res.status(400).json({ message: 'Name, email and password are required' });
//     }

//     let candidate = await prisma.candidate.findUnique({
//       where: { email: email.toLowerCase() },
//     });

//     if (!candidate) {
//       candidate = await prisma.candidate.create({
//         data: {
//           fullName,
//           email: email.toLowerCase(),
//           phone: phone || null,
//           linkedinUrl: linkedinUrl || null,
//         },
//       });
//     }

//     const passwordHash = await bcrypt.hash(password, 12);
//     await prisma.candidateAccount.create({
//       data: {
//         candidateId: candidate.id,
//         email: candidate.email,
//         passwordHash,
//       },
//     });

//     const token = signToken({
//       id: candidate.id,
//       email: candidate.email,
//       role: 'CANDIDATE',
//       fullName: candidate.fullName,
//     });

//     res.status(201).json({
//       token,
//       user: {
//         id: candidate.id,
//         email: candidate.email,
//         fullName: candidate.fullName,
//         role: 'CANDIDATE',
//       },
//     });
//   } catch (err) {
//     console.error('Register error:', err);
//     res.status(500).json({ message: 'Server error' });
//   }
// });
// Applicant register
router.post('/applicant/register', async (req, res) => {
  try {
    const { fullName, email, password, phone, linkedinUrl } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const normalizedEmail = email.toLowerCase();

    let candidate = await prisma.candidate.findUnique({
      where: { email: normalizedEmail },
      include: { account: true },
    });

    if (candidate && !candidate.deletedAt) {
      // Active candidate already exists — email is taken
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    if (candidate && candidate.deletedAt) {
      // Previously deleted — clean up old account, restore candidate
      if (candidate.account) {
        await prisma.candidateAccount.delete({
          where: { candidateId: candidate.id },
        });
      }
      // Restore the candidate row
      candidate = await prisma.candidate.update({
        where: { id: candidate.id },
        data: {
          fullName,
          phone: phone || null,
          linkedinUrl: linkedinUrl || null,
          deletedAt: null,  // un-soft-delete
        },
      });
    } else {
      // Brand new candidate
      candidate = await prisma.candidate.create({
        data: {
          fullName,
          email: normalizedEmail,
          phone: phone || null,
          linkedinUrl: linkedinUrl || null,
        },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.candidateAccount.create({
      data: {
        candidateId: candidate.id,
        email: candidate.email,
        passwordHash,
      },
    });

    const token = signToken({
      id: candidate.id,
      email: candidate.email,
      role: 'CANDIDATE',
      fullName: candidate.fullName,
    });

    res.status(201).json({
      token,
      user: {
        id: candidate.id,
        email: candidate.email,
        fullName: candidate.fullName,
        role: 'CANDIDATE',
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Applicant login
router.post('/applicant/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }

    // const account = await prisma.candidateAccount.findUnique({
    //   where: { email: email.toLowerCase() },
    //   include: { candidate: true },
    // });

    // if (!account) {
    //   return res.status(401).json({ message: 'Invalid credentials' });
    // }
    const account = await prisma.candidateAccount.findUnique({
      where: { email: email.toLowerCase() },
      include: { candidate: true },
    });

    if (!account) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if account is soft deleted
    if (account.candidate?.deletedAt) {
      return res.status(401).json({ message: 'This account has been deleted' });
    }

    const isValid = await bcrypt.compare(password, account.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken({
      id: account.candidate.id,
      email: account.candidate.email,
      role: 'CANDIDATE',
      fullName: account.candidate.fullName,
    });

    res.json({
      token,
      user: {
        id: account.candidate.id,
        email: account.candidate.email,
        fullName: account.candidate.fullName,
        role: 'CANDIDATE',
      },
    });
  } catch (err) {
    console.error('Applicant login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'CANDIDATE') {
      const candidate = await prisma.candidate.findUnique({
        where: { id: req.user.id },
      });
      return res.json({ ...candidate, role: 'CANDIDATE' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, fullName: true, email: true, role: true, isActive: true },
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});
// Update candidate profile
// router.patch('/candidate/profile', authenticate, async (req, res) => {
//   try {
//     const { fullName, phone, linkedinUrl } = req.body;

//     if (req.user.role !== 'CANDIDATE') {
//       return res.status(403).json({ message: 'Only candidates can update profile' });
//     }

//     const updated = await prisma.candidate.update({
//       where: { id: req.user.id },
//       data: {
//         ...(fullName && { fullName }),
//         ...(phone !== undefined && { phone }),
//         ...(linkedinUrl !== undefined && { linkedinUrl }),
//       },
//     });

//     res.json({
//       id: updated.id,
//       fullName: updated.fullName,
//       email: updated.email,
//       phone: updated.phone,
//       linkedinUrl: updated.linkedinUrl,
//     });
//   } catch (err) {
//     console.error('Update profile error:', err);
//     res.status(500).json({ message: 'Failed to update profile' });
//   }
// });
// Update candidate profile + skills
router.patch('/candidate/profile', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'CANDIDATE') {
      return res.status(403).json({ message: 'Only candidates can update profile' });
    }

    const { fullName, phone, linkedinUrl, skills } = req.body;

    // Update candidate basic info
    const updated = await prisma.candidate.update({
      where: { id: req.user.id },
      data: {
        ...(fullName && { fullName }),
        ...(phone !== undefined && { phone }),
        ...(linkedinUrl !== undefined && { linkedinUrl }),
      },
    });

    // Save skills if provided
    if (skills && Array.isArray(skills)) {
      // Delete existing skills for this candidate
      await prisma.candidateSkill.deleteMany({
        where: { candidateId: req.user.id },
      });

      // Add new skills
      for (const skillName of skills) {
        if (!skillName.trim()) continue;

        // Find or create skill
        let skill = await prisma.skill.findUnique({
          where: { name: skillName.trim() },
        });

        if (!skill) {
          skill = await prisma.skill.create({
            data: { name: skillName.trim() },
          });
        }

        // Link skill to candidate
        await prisma.candidateSkill.create({
          data: {
            candidateId: req.user.id,
            skillId: skill.id,
          },
        });
      }
    }

    res.json({
      id: updated.id,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      linkedinUrl: updated.linkedinUrl,
      skillsSaved: skills?.length || 0,
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});
router.delete('/candidate/account', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'CANDIDATE') {
      return res.status(403).json({ message: 'Only candidates can delete their own account' });
    }

    // Get all applications for this candidate
    const applications = await prisma.application.findMany({
      where: { candidateId: req.user.id, deletedAt: null },
      include: { interviews: true },
    });

    // Cancel all interviews
    for (const app of applications) {
      for (const interview of app.interviews) {
        await prisma.interview.update({
          where: { id: interview.id },
          data: { status: 'CANCELLED' },
        }).catch(() => {});
      }

      // Soft delete each application
      await prisma.application.update({
        where: { id: app.id },
        data: { 
          deletedAt: new Date(),
          status: 'REJECTED',
        },
      }).catch(() => {});
    }

    // Soft delete the candidate
    await prisma.candidate.update({
      where: { id: req.user.id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Account and all data deleted successfully' });
  } catch (err) {
    console.error('Self delete error:', err);
    res.status(500).json({ message: 'Failed to delete account' });
  }
});
// Admin: Create recruiter account
router.post('/recruiter/create', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Only admins can create recruiter accounts' });
    }

    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      return res.status(409).json({ message: 'Email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const recruiter = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        passwordHash,
        role: 'RECRUITER',
        isActive: true,
      },
    });

    res.status(201).json({
      id: recruiter.id,
      fullName: recruiter.fullName,
      email: recruiter.email,
      role: recruiter.role,
    });
  } catch (err) {
    console.error('Create recruiter error:', err);
    res.status(500).json({ message: 'Failed to create recruiter' });
  }
});

// Admin: Get all recruiters
router.get('/recruiters', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Only admins can view recruiters' });
    }

    const recruiters = await prisma.user.findMany({
      where: { role: 'RECRUITER' },
      select: { id: true, fullName: true, email: true, role: true, isActive: true, createdAt: true },
    });

    res.json(recruiters);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch recruiters' });
  }
});

// Admin: Deactivate recruiter
router.patch('/recruiter/:id/deactivate', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Only admins can deactivate recruiters' });
    }

    await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    res.json({ message: 'Recruiter deactivated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to deactivate recruiter' });
  }
});
// Admin: Activate recruiter
router.patch('/recruiter/:id/activate', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Only admins can activate recruiters' });
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: true } });
    res.json({ message: 'Recruiter activated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to activate recruiter' });
  }
});

// Admin: Delete recruiter permanently
router.delete('/recruiter/:id/delete', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: 'Only admins can delete recruiters' });
    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ message: 'Recruiter deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete recruiter' });
  }
});
// Admin: Delete candidate (soft delete + clean up account)
router.delete('/candidate/:id/delete', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'RECRUITER') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const candidateId = req.params.id;

    const candidate = await prisma.candidate.findUnique({
      where: { id: candidateId },
      include: { account: true },
    });

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    // Cancel all interviews for this candidate's applications
    const applications = await prisma.application.findMany({
      where: { candidateId, deletedAt: null },
      include: { interviews: true },
    });

    for (const app of applications) {
      for (const interview of app.interviews) {
        await prisma.interview.update({
          where: { id: interview.id },
          data: { status: 'CANCELLED' },
        }).catch(() => {});
      }

      await prisma.application.update({
        where: { id: app.id },
        data: { deletedAt: new Date(), status: 'REJECTED' },
      }).catch(() => {});
    }

    // Delete the CandidateAccount so email is freed up for re-registration
    if (candidate.account) {
      await prisma.candidateAccount.delete({
        where: { candidateId },
      }).catch(() => {});
    }

    // Soft delete the candidate
    await prisma.candidate.update({
      where: { id: candidateId },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Candidate deleted successfully' });
  } catch (err) {
    console.error('Admin delete candidate error:', err);
    res.status(500).json({ message: 'Failed to delete candidate' });
  }
});
module.exports = router;