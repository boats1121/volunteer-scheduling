import express from 'express';
import { dbHelpers } from '../db/init.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { eventWithinAvailability, getDayOfWeek } from '../utils/timeUtils.js';

const router = express.Router();
const { all, get } = dbHelpers;

// GET /api/users/volunteers
router.get('/volunteers', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const volunteers = await all(
      `SELECT id, name, email, role, created_at FROM users WHERE role = 'volunteer' ORDER BY name`
    );
    res.json({ volunteers });
  } catch (error) {
    console.error('Get volunteers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/users/volunteers/available/:eventId
router.get('/volunteers/available/:eventId', authenticate, requireRole('coordinator'), async (req, res) => {
  try {
    const eventId = parseInt(req.params.eventId);
    
    // Get event details
    const event = await get('SELECT * FROM events WHERE id = ?', [eventId]);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const eventStart = new Date(event.start_time);
    const eventEnd = new Date(event.end_time);
    const eventDayOfWeek = getDayOfWeek(eventStart);

    // Get all volunteers
    const allVolunteers = await all(
      `SELECT id, name, email FROM users WHERE role = 'volunteer' ORDER BY name`
    );

    // Get already assigned volunteers for this event
    const assignedVolunteers = await all(
      `SELECT user_id FROM assignments WHERE event_id = ?`,
      [eventId]
    );
    const assignedIds = new Set(assignedVolunteers.map(a => a.user_id));

    // Check each volunteer's availability
    const availableVolunteers = [];
    for (const volunteer of allVolunteers) {
      // Skip if already assigned
      if (assignedIds.has(volunteer.id)) {
        continue;
      }

      // Get volunteer's availability for this day
      const availability = await all(
        `SELECT * FROM availability 
         WHERE user_id = ? AND day_of_week = ?`,
        [volunteer.id, eventDayOfWeek]
      );

      // Check if event fits within any availability window
      let isAvailable = false;
      for (const avail of availability) {
        if (eventWithinAvailability(eventStart, eventEnd, eventDayOfWeek, avail.start_time, avail.end_time)) {
          isAvailable = true;
          break;
        }
      }

      // Check for double-booking (overlapping events)
      if (isAvailable) {
        const assignments = await all(
          `SELECT e.* FROM assignments a
           JOIN events e ON a.event_id = e.id
           WHERE a.user_id = ? AND e.id != ?`,
          [volunteer.id, eventId]
        );

        for (const assignedEvent of assignments) {
          const assignedStart = new Date(assignedEvent.start_time);
          const assignedEnd = new Date(assignedEvent.end_time);
          
          // Check if times overlap
          if (eventStart < assignedEnd && assignedStart < eventEnd) {
            isAvailable = false;
            break;
          }
        }
      }

      if (isAvailable) {
        availableVolunteers.push(volunteer);
      }
    }

    res.json({ volunteers: availableVolunteers });
  } catch (error) {
    console.error('Get available volunteers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

