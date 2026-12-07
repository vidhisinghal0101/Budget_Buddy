import express from 'express';
import { prisma } from '../prisma/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/category — list custom categories for user
router.get('/', authenticateToken, async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'asc' }
    });
    res.json(categories);
  } catch (error) {
    console.error('Fetch categories error:', error);
    res.status(500).json({ error: 'Failed to fetch custom categories' });
  }
});

// POST /api/category — create a custom category
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, color, type } = req.body;
    const trimmedName = typeof name === 'string' ? name.trim() : '';

    if (!trimmedName) {
      return res.status(400).json({ error: 'Category name is required' });
    }

    const existing = await prisma.category.findFirst({
      where: {
        userId: req.user.userId,
        name: { equals: trimmedName, mode: 'insensitive' }
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    const category = await prisma.category.create({
      data: {
        userId: req.user.userId,
        name: trimmedName,
        color: color || '#8b5cf6',
        type: type || 'expense'
      }
    });

    res.status(201).json(category);
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// DELETE /api/category/:id — delete custom category
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const existing = await prisma.category.findFirst({
      where: { id: req.params.id, userId: req.user.userId }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Category not found' });
    }

    await prisma.category.delete({ where: { id: existing.id } });
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

export default router;
