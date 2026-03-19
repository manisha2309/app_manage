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
router.post('/applicant/register', async (req, res) => {
  try {
    const { fullName, email, password, phone, linkedinUrl } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    let candidate = await prisma.candidate.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!candidate) {
      candidate = await prisma.candidate.create({
        data: {
          fullName,
          email: email.toLowerCase(),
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

    const account = await prisma.candidateAccount.findUnique({
      where: { email: email.toLowerCase() },
      include: { candidate: true },
    });

    if (!account) {
      return res.status(401).json({ message: 'Invalid credentials' });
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

module.exports = router;