import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { checkScheduleConflicts } from '../services/validationService.js';

const router = express.Router();
const { all } = dbHelpers;

// GET /api/schedule/overview
router.get('/overview', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    // Get all upcoming events
    const events = await all(`
      SELECT 
        e.*,
        u.name as created_by_name
      FROM events e
      LEFT JOIN users u ON e.created_by = u.id
      WHERE e.start_time > datetime('now')
      ORDER BY e.start_time ASC
    `);

    // Get assignments for each event
    const eventsWithAssignments = await Promise.all(
      events.map(async (event) => {
        const assignments = await all(`
          SELECT 
            a.*,
            u.name as user_name,
            u.email as user_email
          FROM assignments a
          JOIN users u ON a.user_id = u.id
          WHERE a.event_id = ?
        `, [event.id]);

        return {
          ...event,
          assignments,
          assignment_count: assignments.length
        };
      })
    );

    // Check for conflicts
    const conflicts = await checkScheduleConflicts();

    // Flag events with problems
    const eventsWithFlags = eventsWithAssignments.map((event) => {
      const flags = [];
      
      // Check if event is unfilled (no assignments)
      if (event.assignments.length === 0) {
        flags.push({ type: 'unfilled', message: 'No volunteers assigned' });
      }

      // Check for conflicts related to this event
      const eventConflicts = conflicts.filter(
        (conflict) =>
          (conflict.type === 'double_booking' &&
            (conflict.event1_id === event.id || conflict.event2_id === event.id)) ||
          (conflict.type === 'outside_availability' && conflict.event_id === event.id)
      );

      if (eventConflicts.length > 0) {
        eventConflicts.forEach((conflict) => {
          if (conflict.type === 'double_booking') {
            flags.push({
              type: 'conflict',
              message: `${conflict.user_name} is double-booked`,
              conflict
            });
          } else if (conflict.type === 'outside_availability') {
            flags.push({
              type: 'outside_availability',
              message: `${conflict.user_name} assigned outside availability`,
              conflict
            });
          }
        });
      }

      return {
        ...event,
        flags
      };
    });

    res.json({
      events: eventsWithFlags,
      conflicts,
      summary: {
        total_events: eventsWithFlags.length,
        events_with_assignments: eventsWithFlags.filter((e) => e.assignments.length > 0).length,
        events_unfilled: eventsWithFlags.filter((e) => e.flags.some((f) => f.type === 'unfilled')).length,
        total_conflicts: conflicts.length
      }
    });
  } catch (error) {
    console.error('Get schedule overview error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

