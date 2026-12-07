import express from 'express';
import { prisma } from '../prisma/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

function advanceDate(date, frequency) {
  const next = new Date(date);
  if (frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (frequency === 'yearly') {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next;
}

const lastProcessedAt = new Map();
const RECURRING_CHECK_TTL_MS = 60 * 1000; // 60s cooldown per user

// Process any due recurring transactions for a user
export async function processDueRecurring(userId, force = false) {
  const nowMs = Date.now();
  const prev = lastProcessedAt.get(userId) || 0;
  if (!force && nowMs - prev < RECURRING_CHECK_TTL_MS) {
    return;
  }
  lastProcessedAt.set(userId, nowMs);

  const now = new Date();
  const dueItems = await prisma.recurringTransaction.findMany({
    where: {
      userId,
      active: true,
      nextRunDate: { lte: now }
    }
  });

  for (const item of dueItems) {
    let runDate = new Date(item.nextRunDate);
    let iterations = 0;

    // Catch up missed cycles safely (cap at 12 per request)
    while (runDate <= now && iterations < 12) {
      await prisma.transaction.create({
        data: {
          userId,
          name: item.name,
          amount: item.amount,
          type: item.type,
          category: item.category,
          description: item.description ? `${item.description} (Recurring)` : `Recurring ${item.frequency}`,
          date: new Date(runDate)
        }
      });

      runDate = advanceDate(runDate, item.frequency);
      iterations++;
    }

    await prisma.recurringTransaction.update({
      where: { id: item.id },
      data: {
        lastRunAt: now,
        nextRunDate: runDate
      }
    });
  }
}

// GET /api/recurring — process due rules & list all recurring transactions
router.get('/', authenticateToken, async (req, res) => {
  try {
    await processDueRecurring(req.user.userId);
    const items = await prisma.recurringTransaction.findMany({
      where: { userId: req.user.userId },
      orderBy: { nextRunDate: 'asc' }
    });
    res.json(items);
  } catch (error) {
    console.error('Fetch recurring error:', error);
    res.status(500).json({ error: 'Failed to fetch recurring transactions' });
  }
});

// POST /api/recurring — create a recurring rule
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, amount, type, category, description, frequency, nextRunDate } = req.body;

    if (!name || !amount || !type || !category) {
      return res.status(400).json({ error: 'Name, amount, type, and category are required' });
    }

    const parsedAmount = parseFloat(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: 'Amount must be a positive number' });
    }

    const start = nextRunDate ? new Date(nextRunDate) : new Date();
    const freq = ['weekly', 'monthly', 'yearly'].includes(frequency) ? frequency : 'monthly';

    const item = await prisma.recurringTransaction.create({
      data: {
        userId: req.user.userId,
        name: name.trim(),
        amount: parsedAmount,
        type,
        category,
        description: description || null,
        frequency: freq,
        nextRunDate: start
      }
    });

    // If start date is today or in the past, generate the initial transaction now
    await processDueRecurring(req.user.userId, true);

    const updated = await prisma.recurringTransaction.findUnique({ where: { id: item.id } });
    res.status(201).json(updated || item);
  } catch (error) {
    console.error('Create recurring error:', error);
    res.status(500).json({ error: 'Failed to create recurring transaction' });
  }
});

// PUT /api/recurring/:id — pause/resume or update recurring rule
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const existing = await prisma.recurringTransaction.findFirst({
      where: { id: req.params.id, userId: req.user.userId }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Recurring transaction not found' });
    }

    const { name, amount, type, category, description, frequency, nextRunDate, active } = req.body;

    const updated = await prisma.recurringTransaction.update({
      where: { id: existing.id },
      data: {
        name: name !== undefined ? name.trim() : existing.name,
        amount: amount !== undefined ? parseFloat(amount) : existing.amount,
        type: type !== undefined ? type : existing.type,
        category: category !== undefined ? category : existing.category,
        description: description !== undefined ? description : existing.description,
        frequency: frequency !== undefined ? frequency : existing.frequency,
        nextRunDate: nextRunDate !== undefined ? new Date(nextRunDate) : existing.nextRunDate,
        active: active !== undefined ? Boolean(active) : existing.active
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update recurring error:', error);
    res.status(500).json({ error: 'Failed to update recurring transaction' });
  }
});

// DELETE /api/recurring/:id
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const existing = await prisma.recurringTransaction.findFirst({
      where: { id: req.params.id, userId: req.user.userId }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Recurring transaction not found' });
    }

    await prisma.recurringTransaction.delete({ where: { id: existing.id } });
    res.json({ message: 'Recurring transaction deleted' });
  } catch (error) {
    console.error('Delete recurring error:', error);
    res.status(500).json({ error: 'Failed to delete recurring transaction' });
  }
});

export default router;
