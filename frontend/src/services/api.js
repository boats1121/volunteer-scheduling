import { useAuthStore } from '../stores/auth';

const API_BASE = '/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
};

export const api = {
  // Auth
  async login(email, password) {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(response);
  },

  async getMe() {
    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Events
  async getEvents() {
    const response = await fetch(`${API_BASE}/events`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async getEvent(eventId) {
    const response = await fetch(`${API_BASE}/events/${eventId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async createEvent(eventData) {
    const response = await fetch(`${API_BASE}/events`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(eventData)
    });
    return handleResponse(response);
  },

  // Availability
  async getMyAvailability() {
    const response = await fetch(`${API_BASE}/availability/me`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async getUserAvailability(userId) {
    const response = await fetch(`${API_BASE}/availability/${userId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async createAvailability(availabilityData) {
    const response = await fetch(`${API_BASE}/availability`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(availabilityData)
    });
    return handleResponse(response);
  },

  // Assignments
  async assignVolunteer(assignmentData) {
    const response = await fetch(`${API_BASE}/assign`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(assignmentData)
    });
    return handleResponse(response);
  },

  async getEventAssignments(eventId) {
    const response = await fetch(`${API_BASE}/events/${eventId}/assignments`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Schedule
  async getScheduleOverview() {
    const response = await fetch(`${API_BASE}/schedule/overview`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Users
  async getVolunteers() {
    const response = await fetch(`${API_BASE}/users/volunteers`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  async getAvailableVolunteers(eventId) {
    const response = await fetch(`${API_BASE}/users/volunteers/available/${eventId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse(response);
  },

  // Event updates
  async updateEvent(eventId, eventData) {
    const response = await fetch(`${API_BASE}/events/${eventId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(eventData)
    });
    return handleResponse(response);
  }
};

