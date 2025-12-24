import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const { all, get } = dbHelpers;

// GET /api/events/:eventId/assignments
router.get('/events/:eventId/assignments', authenticate, async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId);

    // Check if user has permission (coordinator or volunteer assigned to this event)
    if (req.user.role === 'volunteer') {
      // Volunteers can only see assignments for events they're assigned to
      const userAssignment = await get(
        'SELECT * FROM assignments WHERE user_id = ? AND event_id = ?',
        [req.user.id, eventId]
      );
      if (!userAssignment) {
        return res.status(403).json({ error: 'You can only view assignments for events you are assigned to' });
      }
    }

    const assignments = await all(`
      SELECT 
        a.*,
        u.name as user_name,
        u.email as user_email,
        e.name as event_name,
        e.start_time as event_start_time,
        e.end_time as event_end_time
      FROM assignments a
      JOIN users u ON a.user_id = u.id
      JOIN events e ON a.event_id = e.id
      WHERE a.event_id = ?
    `, [eventId]);

    res.json({ assignments });
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

