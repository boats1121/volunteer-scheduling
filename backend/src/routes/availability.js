import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import {
  validateTimeFormat,
  validateTimeOrder,
  checkAvailabilityOverlap
} from '../services/validationService.js';

const router = express.Router();
const { all, get, run } = dbHelpers;

// POST /api/availability
router.post('/', authenticate, requireRole('volunteer'), async (req, res) => {
  try {
    const { day_of_week, start_time, end_time } = req.body;

    if (day_of_week === undefined || !start_time || !end_time) {
      return res.status(400).json({ error: 'day_of_week, start_time, and end_time are required' });
    }

    const dayOfWeek = parseInt(day_of_week);
    if (dayOfWeek < 0 || dayOfWeek > 6) {
      return res.status(400).json({ error: 'day_of_week must be between 0 (Sunday) and 6 (Saturday)' });
    }

    if (!validateTimeFormat(start_time) || !validateTimeFormat(end_time)) {
      return res.status(400).json({ error: 'Time must be in HH:MM format' });
    }

    if (!validateTimeOrder(start_time, end_time)) {
      return res.status(400).json({ error: 'Start time must be before end time' });
    }

    // Check for overlapping availability
    const overlapCheck = await checkAvailabilityOverlap(
      req.user.id,
      dayOfWeek,
      start_time,
      end_time
    );

    if (overlapCheck.overlaps) {
      return res.status(409).json({
        error: 'This availability block overlaps with an existing block for the same day',
        conflictingBlock: overlapCheck.conflictingBlock
      });
    }

    const result = await run(
      `INSERT INTO availability (user_id, day_of_week, start_time, end_time) 
       VALUES (?, ?, ?, ?)`,
      [req.user.id, dayOfWeek, start_time, end_time]
    );

    const availability = await get('SELECT * FROM availability WHERE id = ?', [result.lastID]);
    res.status(201).json({ availability });
  } catch (error) {
    console.error('Create availability error:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'This availability block already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/availability/me
router.get('/me', authenticate, requireRole('volunteer'), async (req, res) => {
  try {
    const availability = await all(
      `SELECT * FROM availability 
       WHERE user_id = ? 
       ORDER BY day_of_week, start_time`,
      [req.user.id]
    );
    res.json({ availability });
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/availability/:userId
router.get('/:userId', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const availability = await all(
      `SELECT * FROM availability 
       WHERE user_id = ? 
       ORDER BY day_of_week, start_time`,
      [userId]
    );
    res.json({ availability, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

