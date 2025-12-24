import { dbHelpers } from '../db/init.js';
import { timeRangesOverlap, eventWithinAvailability, getDayOfWeek } from '../utils/timeUtils.js';

const { get, all } = dbHelpers;

/**
 * Validate time format (HH:MM)
 */
export const validateTimeFormat = (timeStr) => {
  const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(timeStr);
};

/**
 * Validate that start time is before end time
 */
export const validateTimeOrder = (startTime, endTime) => {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;
  return startMinutes < endMinutes;
};

/**
 * Check if availability block overlaps with existing blocks for same user/day
 */
export const checkAvailabilityOverlap = async (userId, dayOfWeek, startTime, endTime, excludeId = null) => {
  const existing = await all(
    `SELECT start_time, end_time FROM availability 
     WHERE user_id = ? AND day_of_week = ? AND id != COALESCE(?, -1)`,
    [userId, dayOfWeek, excludeId]
  );

  for (const block of existing) {
    const [startH, startM] = startTime.split(':').map(Number);
    const [endH, endM] = endTime.split(':').map(Number);
    const [existingStartH, existingStartM] = block.start_time.split(':').map(Number);
    const [existingEndH, existingEndM] = block.end_time.split(':').map(Number);

    const startMin = startH * 60 + startM;
    const endMin = endH * 60 + endM;
    const existingStartMin = existingStartH * 60 + existingStartM;
    const existingEndMin = existingEndH * 60 + existingEndM;

    // Check overlap
    if (startMin < existingEndMin && existingStartMin < endMin) {
      return {
        overlaps: true,
        conflictingBlock: block
      };
    }
  }

  return { overlaps: false };
};

/**
 * Validate assignment: check event exists, volunteer exists, availability, and no double-booking
 */
export const validateAssignment = async (userId, eventId, assignmentRole) => {
  // 1. Check event exists
  const event = await get('SELECT * FROM events WHERE id = ?', [eventId]);
  if (!event) {
    return { valid: false, error: 'Event not found' };
  }

  // 2. Check volunteer exists and is a volunteer
  const user = await get('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) {
    return { valid: false, error: 'User not found' };
  }
  if (user.role !== 'volunteer') {
    return { valid: false, error: 'User is not a volunteer' };
  }

  // 3. Check for duplicate assignment
  const existingAssignment = await get(
    'SELECT * FROM assignments WHERE user_id = ? AND event_id = ?',
    [userId, eventId]
  );
  if (existingAssignment) {
    return { valid: false, error: 'Volunteer is already assigned to this event' };
  }

  // 4. Check availability
  const eventStart = new Date(event.start_time);
  const eventEnd = new Date(event.end_time);
  const eventDayOfWeek = getDayOfWeek(eventStart);

  const availability = await all(
    `SELECT * FROM availability 
     WHERE user_id = ? AND day_of_week = ?`,
    [userId, eventDayOfWeek]
  );

  // Format event times for display
  const eventStartTime = `${String(eventStart.getHours()).padStart(2, '0')}:${String(eventStart.getMinutes()).padStart(2, '0')}`;
  const eventEndTime = `${String(eventEnd.getHours()).padStart(2, '0')}:${String(eventEnd.getMinutes()).padStart(2, '0')}`;

  let isAvailable = false;
  let matchingAvailability = null;
  for (const avail of availability) {
    if (eventWithinAvailability(eventStart, eventEnd, eventDayOfWeek, avail.start_time, avail.end_time)) {
      isAvailable = true;
      matchingAvailability = avail;
      break;
    }
  }

  if (!isAvailable) {
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][eventDayOfWeek];
    if (availability.length === 0) {
      return {
        valid: false,
        error: `Volunteer has no availability set for ${dayName}. Event time: ${eventStartTime}-${eventEndTime}`
      };
    } else {
      const availWindows = availability.map(a => `${a.start_time}-${a.end_time}`).join(', ');
      return {
        valid: false,
        error: `Volunteer is not available on ${dayName} at ${eventStartTime}-${eventEndTime}. Available windows: ${availWindows}`
      };
    }
  }

  // 5. Check for double-booking (overlapping events)
  const assignments = await all(
    `SELECT e.* FROM assignments a
     JOIN events e ON a.event_id = e.id
     WHERE a.user_id = ? AND e.id != ?`,
    [userId, eventId]
  );

  for (const assignedEvent of assignments) {
    const assignedStart = new Date(assignedEvent.start_time);
    const assignedEnd = new Date(assignedEvent.end_time);
    
    if (timeRangesOverlap(eventStart, eventEnd, assignedStart, assignedEnd)) {
      return {
        valid: false,
        error: `Volunteer is already assigned to "${assignedEvent.name}" which overlaps with this event`
      };
    }
  }

  return { valid: true };
};

/**
 * Check for conflicts in schedule (for overview endpoint)
 */
export const checkScheduleConflicts = async () => {
  const assignments = await all(`
    SELECT 
      a.*,
      e.name as event_name,
      e.start_time,
      e.end_time,
      u.name as user_name,
      u.id as user_id
    FROM assignments a
    JOIN events e ON a.event_id = e.id
    JOIN users u ON a.user_id = u.id
    WHERE e.start_time > datetime('now')
    ORDER BY e.start_time
  `);

  const conflicts = [];

  // Check for double-bookings
  const userEvents = {};
  for (const assignment of assignments) {
    if (!userEvents[assignment.user_id]) {
      userEvents[assignment.user_id] = [];
    }
    userEvents[assignment.user_id].push(assignment);
  }

  for (const userId in userEvents) {
    const events = userEvents[userId];
    for (let i = 0; i < events.length; i++) {
      for (let j = i + 1; j < events.length; j++) {
        const event1 = events[i];
        const event2 = events[j];
        const start1 = new Date(event1.start_time);
        const end1 = new Date(event1.end_time);
        const start2 = new Date(event2.start_time);
        const end2 = new Date(event2.end_time);

        if (timeRangesOverlap(start1, end1, start2, end2)) {
          conflicts.push({
            type: 'double_booking',
            user_id: parseInt(userId),
            user_name: event1.user_name,
            event1_id: event1.event_id,
            event1_name: event1.event_name,
            event2_id: event2.event_id,
            event2_name: event2.event_name
          });
        }
      }
    }
  }

  // Check for assignments outside availability
  for (const assignment of assignments) {
    const eventStart = new Date(assignment.start_time);
    const eventEnd = new Date(assignment.end_time);
    const eventDayOfWeek = getDayOfWeek(eventStart);

    const availability = await all(
      `SELECT * FROM availability 
       WHERE user_id = ? AND day_of_week = ?`,
      [assignment.user_id, eventDayOfWeek]
    );

    let isWithinAvailability = false;
    for (const avail of availability) {
      if (eventWithinAvailability(eventStart, eventEnd, eventDayOfWeek, avail.start_time, avail.end_time)) {
        isWithinAvailability = true;
        break;
      }
    }

    if (!isWithinAvailability) {
      conflicts.push({
        type: 'outside_availability',
        user_id: assignment.user_id,
        user_name: assignment.user_name,
        event_id: assignment.event_id,
        event_name: assignment.event_name
      });
    }
  }

  return conflicts;
};

