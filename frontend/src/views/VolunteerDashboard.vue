<template>
  <div class="dashboard">
    <div class="dashboard-section">
      <h2>My Upcoming Events</h2>
      <div v-if="loadingEvents" class="loading">Loading events...</div>
      <div v-else-if="myEvents.length === 0" class="alert info">
        You have no upcoming assigned events.
      </div>
      <div v-else>
        <div v-for="event in myEvents" :key="event.id" class="card event-card">
          <div class="event-header">
            <h3>{{ event.name }}</h3>
            <div class="event-time">
              {{ formatDateTime(event.start_time) }} - {{ formatTime(event.end_time) }}
            </div>
          </div>
          <div v-if="event.assignments && event.assignments.length > 0" class="assignments">
            <p><strong>My Role:</strong> {{ getMyAssignment(event.assignments)?.assignment_role }}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="dashboard-section">
      <h2>My Weekly Availability</h2>
      <div v-if="loadingAvailability" class="loading">Loading availability...</div>
      
      <form @submit.prevent="handleAddAvailability" style="margin-bottom: 1.5rem;">
        <h3 style="margin-bottom: 1rem;">Add Availability</h3>
        <div v-if="availabilityError" class="alert error">{{ availabilityError }}</div>
        <div v-if="availabilitySuccess" class="alert success">{{ availabilitySuccess }}</div>
        
        <div class="form-group">
          <label for="day">Day of Week</label>
          <select id="day" v-model="newAvailability.day_of_week" required>
            <option value="0">Sunday</option>
            <option value="1">Monday</option>
            <option value="2">Tuesday</option>
            <option value="3">Wednesday</option>
            <option value="4">Thursday</option>
            <option value="5">Friday</option>
            <option value="6">Saturday</option>
          </select>
        </div>
        
        <div class="form-group">
          <label for="start_time">Start Time (HH:MM)</label>
          <input
            id="start_time"
            v-model="newAvailability.start_time"
            type="text"
            pattern="^([0-1][0-9]|2[0-3]):[0-5][0-9]$"
            placeholder="09:00"
            required
          />
        </div>
        
        <div class="form-group">
          <label for="end_time">End Time (HH:MM)</label>
          <input
            id="end_time"
            v-model="newAvailability.end_time"
            type="text"
            pattern="^([0-1][0-9]|2[0-3]):[0-5][0-9]$"
            placeholder="17:00"
            required
          />
        </div>
        
        <button type="submit" :disabled="addingAvailability">
          {{ addingAvailability ? 'Adding...' : 'Add Availability' }}
        </button>
      </form>

      <div v-if="availability.length === 0" class="alert info">
        No availability set. Add your weekly availability above.
      </div>
      <div v-else class="availability-list">
        <div
          v-for="block in availability"
          :key="block.id"
          class="availability-item"
        >
          <div class="day">{{ getDayName(block.day_of_week) }}</div>
          <div class="time">{{ block.start_time }} - {{ block.end_time }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/api';

const loadingEvents = ref(false);
const loadingAvailability = ref(false);
const myEvents = ref([]);
const availability = ref([]);
const availabilityError = ref('');
const availabilitySuccess = ref('');
const addingAvailability = ref(false);

const newAvailability = ref({
  day_of_week: 0,
  start_time: '',
  end_time: ''
});

const loadEvents = async () => {
  loadingEvents.value = true;
  try {
    const response = await api.getEvents();
    const now = new Date();
    // Filter to only events where user is assigned and in the future
    const allEvents = await Promise.all(
      response.events
        .filter(e => new Date(e.start_time) > now)
        .map(async (event) => {
          try {
            const eventDetail = await api.getEvent(event.id);
            return eventDetail;
          } catch {
            return null;
          }
        })
    );
    
    // Filter to events where user is assigned
    myEvents.value = allEvents
      .filter(e => e && e.assignments && e.assignments.some(a => a.user_id === parseInt(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : -1)))
      .map(e => e.event ? { ...e.event, assignments: e.assignments } : e);
  } catch (error) {
    console.error('Failed to load events:', error);
  } finally {
    loadingEvents.value = false;
  }
};

const loadAvailability = async () => {
  loadingAvailability.value = true;
  try {
    const response = await api.getMyAvailability();
    availability.value = response.availability;
  } catch (error) {
    console.error('Failed to load availability:', error);
  } finally {
    loadingAvailability.value = false;
  }
};

const handleAddAvailability = async () => {
  availabilityError.value = '';
  availabilitySuccess.value = '';
  addingAvailability.value = true;

  try {
    await api.createAvailability(newAvailability.value);
    availabilitySuccess.value = 'Availability added successfully!';
    newAvailability.value = { day_of_week: 0, start_time: '', end_time: '' };
    await loadAvailability();
  } catch (error) {
    availabilityError.value = error.message || 'Failed to add availability';
  } finally {
    addingAvailability.value = false;
  }
};

const getDayName = (dayOfWeek) => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayOfWeek];
};

const formatDateTime = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatTime = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getMyAssignment = (assignments) => {
  const userId = JSON.parse(localStorage.getItem('user'))?.id;
  return assignments.find(a => a.user_id === userId);
};

onMounted(() => {
  loadEvents();
  loadAvailability();
});
</script>

