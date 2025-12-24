import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();
const { all, get, run } = dbHelpers;

// GET /api/events
router.get('/', authenticate, async (req, res) => {
  try {
    const events = await all(`
      SELECT 
        e.*,
        u.name as created_by_name,
        COUNT(DISTINCT a.id) as assignment_count
      FROM events e
      LEFT JOIN users u ON e.created_by = u.id
      LEFT JOIN assignments a ON e.id = a.event_id
      GROUP BY e.id
      ORDER BY e.start_time ASC
    `);
    res.json({ events });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/events/:eventId
router.get('/:eventId', authenticate, async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId);
    const event = await get(`
      SELECT 
        e.*,
        u.name as created_by_name
      FROM events e
      LEFT JOIN users u ON e.created_by = u.id
      WHERE e.id = ?
    `, [eventId]);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Get assignments for this event
    const assignments = await all(`
      SELECT 
        a.*,
        u.name as user_name,
        u.email as user_email
      FROM assignments a
      JOIN users u ON a.user_id = u.id
      WHERE a.event_id = ?
    `, [eventId]);

    res.json({ event, assignments });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/events
router.post('/', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const { name, start_time, end_time } = req.body;

    if (!name || !start_time || !end_time) {
      return res.status(400).json({ error: 'Name, start_time, and end_time are required' });
    }

    const startDate = new Date(start_time);
    const endDate = new Date(end_time);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    if (startDate >= endDate) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const result = await run(
      `INSERT INTO events (name, start_time, end_time, created_by) 
       VALUES (?, ?, ?, ?)`,
      [name, startDate.toISOString(), endDate.toISOString(), req.user.id]
    );

    const event = await get('SELECT * FROM events WHERE id = ?', [result.lastID]);
    res.status(201).json({ event });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/events/:eventId
router.put('/:eventId', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId);
    const { name, start_time, end_time } = req.body;

    // Check if event exists
    const existingEvent = await get('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!existingEvent) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Validate input
    if (!name || !start_time || !end_time) {
      return res.status(400).json({ error: 'Name, start_time, and end_time are required' });
    }

    const startDate = new Date(start_time);
    const endDate = new Date(end_time);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    if (startDate >= endDate) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    // Update event
    await run(
      `UPDATE events SET name = ?, start_time = ?, end_time = ? WHERE id = ?`,
      [name, startDate.toISOString(), endDate.toISOString(), eventId]
    );

    const event = await get('SELECT * FROM events WHERE id = ?', [eventId]);
    res.json({ event });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

