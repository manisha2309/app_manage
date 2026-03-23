const express = require('express');
const prisma = require('../prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/departments
router.get('/', authenticate, async (req, res) => {
  try {
    const departments = await prisma.department.findMany({
      include: { _count: { select: { jobs: true } } },
      orderBy: { name: 'asc' },
    });
    res.json(departments);
  } catch (err) {
    console.error('Get departments error:', err);
    res.status(500).json({ message: 'Failed to fetch departments' });
  }
});

// POST /api/departments - Admin only
router.post('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Only admins can create departments' });
    }
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Department name is required' });
    }
    const existing = await prisma.department.findUnique({ where: { name } });
    if (existing) {
      return res.status(409).json({ message: 'Department already exists' });
    }
    const department = await prisma.department.create({
      data: { name, description: description || null },
    });
    res.status(201).json(department);
  } catch (err) {
    console.error('Create department error:', err);
    res.status(500).json({ message: 'Failed to create department' });
  }
});

// DELETE /api/departments/:id - Admin only
router.delete('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Only admins can delete departments' });
    }
    await prisma.department.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    console.error('Delete department error:', err);
    res.status(500).json({ message: 'Failed to delete department' });
  }
});

module.exports = router;