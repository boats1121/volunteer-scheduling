/**
 * Time utility functions for handling availability and event scheduling
 */

/**
 * Check if two time ranges overlap
 * @param {Date} startA - Start of range A
 * @param {Date} endA - End of range A
 * @param {Date} startB - Start of range B
 * @param {Date} endB - End of range B
 * @returns {boolean} True if ranges overlap
 */
export const timeRangesOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

/**
 * Parse time string (HH:MM) to minutes since midnight
 * @param {string} timeStr - Time in HH:MM format
 * @returns {number} Minutes since midnight
 */
export const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Check if a time range (in minutes) overlaps with another
 * @param {number} startA - Start minutes
 * @param {number} endA - End minutes
 * @param {number} startB - Start minutes
 * @param {number} endB - End minutes
 * @returns {boolean} True if ranges overlap
 */
export const timeMinutesOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

/**
 * Check if an event time falls within an availability window
 * @param {Date} eventStart - Event start time
 * @param {Date} eventEnd - Event end time
 * @param {number} dayOfWeek - Day of week (0-6, 0=Sunday)
 * @param {string} availStart - Availability start time (HH:MM)
 * @param {string} availEnd - Availability end time (HH:MM)
 * @returns {boolean} True if event is fully within availability window
 */
export const eventWithinAvailability = (eventStart, eventEnd, dayOfWeek, availStart, availEnd) => {
  // Check if event is on the correct day
  if (eventStart.getDay() !== dayOfWeek) {
    return false;
  }

  // Get event time in HH:MM format (local time)
  const eventStartTime = `${String(eventStart.getHours()).padStart(2, '0')}:${String(eventStart.getMinutes()).padStart(2, '0')}`;
  const eventEndTime = `${String(eventEnd.getHours()).padStart(2, '0')}:${String(eventEnd.getMinutes()).padStart(2, '0')}`;

  // Convert to minutes for comparison
  const eventStartMin = timeToMinutes(eventStartTime);
  const eventEndMin = timeToMinutes(eventEndTime);
  const availStartMin = timeToMinutes(availStart);
  const availEndMin = timeToMinutes(availEnd);

  // Event must be fully within availability window
  return eventStartMin >= availStartMin && eventEndMin <= availEndMin;
};

/**
 * Get day of week from date (0=Sunday, 6=Saturday)
 * @param {Date} date - Date object
 * @returns {number} Day of week
 */
export const getDayOfWeek = (date) => {
  return date.getDay();
};

