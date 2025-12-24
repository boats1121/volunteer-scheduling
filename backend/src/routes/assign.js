import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateAssignment } from '../services/validationService.js';

const router = express.Router();
const { run, get } = dbHelpers;

// POST /api/assign
router.post('/', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const { user_id, event_id, assignment_role } = req.body;

    if (!user_id || !event_id || !assignment_role) {
      return res.status(400).json({ error: 'user_id, event_id, and assignment_role are required' });
    }

    const userId = parseInt(user_id);
    const eventId = parseInt(event_id);

    // Validate assignment
    const validation = await validateAssignment(userId, eventId, assignment_role);
    if (!validation.valid) {
      return res.status(409).json({ error: validation.error });
    }

    // Create assignment
    const result = await run(
      `INSERT INTO assignments (user_id, event_id, assignment_role) 
       VALUES (?, ?, ?)`,
      [userId, eventId, assignment_role]
    );

    const assignment = await get(`
      SELECT 
        a.*,
        u.name as user_name,
        u.email as user_email,
        e.name as event_name
      FROM assignments a
      JOIN users u ON a.user_id = u.id
      JOIN events e ON a.event_id = e.id
      WHERE a.id = ?
    `, [result.lastID]);

    res.status(201).json({ assignment });
  } catch (error) {
    console.error('Create assignment error:', error);
    if (error.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'Volunteer is already assigned to this event' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

