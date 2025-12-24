<template>
  <div class="dashboard">
    <div class="dashboard-section">
      <h2>Create Event</h2>
      <form @submit.prevent="handleCreateEvent">
        <div v-if="eventError" class="alert error">{{ eventError }}</div>
        <div v-if="eventSuccess" class="alert success">{{ eventSuccess }}</div>
        
        <div class="form-group">
          <label for="event_name">Event Name</label>
          <input
            id="event_name"
            v-model="newEvent.name"
            type="text"
            required
            placeholder="Sunday Morning Service"
          />
        </div>
        
        <div class="form-group">
          <label for="start_time">Start Time</label>
          <input
            id="start_time"
            v-model="newEvent.start_time"
            type="datetime-local"
            required
          />
        </div>
        
        <div class="form-group">
          <label for="end_time">End Time</label>
          <input
            id="end_time"
            v-model="newEvent.end_time"
            type="datetime-local"
            required
          />
        </div>
        
        <button type="submit" :disabled="creatingEvent">
          {{ creatingEvent ? 'Creating...' : 'Create Event' }}
        </button>
      </form>
    </div>

    <div class="dashboard-section">
      <h2>Assign Volunteer to Event</h2>
      <form @submit.prevent="handleAssign">
        <div v-if="assignError" class="alert error">{{ assignError }}</div>
        <div v-if="assignSuccess" class="alert success">{{ assignSuccess }}</div>
        
        <div class="form-group">
          <label for="assign_event">Event</label>
          <select 
            id="assign_event" 
            v-model="assignment.event_id" 
            required
            @change="loadAvailableVolunteers"
          >
            <option value="">Select an event</option>
            <option v-for="event in events" :key="event.id" :value="event.id">
              {{ event.name }} - {{ formatDateTime(event.start_time) }}
            </option>
          </select>
        </div>
        
        <div class="form-group">
          <label for="assign_user">Available Volunteer</label>
          <select 
            id="assign_user" 
            v-model="assignment.user_id" 
            required
            :disabled="!assignment.event_id || loadingAvailableVolunteers"
          >
            <option value="">
              {{ loadingAvailableVolunteers ? 'Loading...' : (availableVolunteers.length === 0 && assignment.event_id ? 'No available volunteers' : 'Select a volunteer') }}
            </option>
            <option v-for="volunteer in availableVolunteers" :key="volunteer.id" :value="volunteer.id">
              {{ volunteer.name }} ({{ volunteer.email }})
            </option>
          </select>
          <small v-if="assignment.event_id && availableVolunteers.length === 0 && !loadingAvailableVolunteers" style="color: #666; display: block; margin-top: 0.25rem;">
            No volunteers are available for this event time.
          </small>
        </div>
        
        <div class="form-group">
          <label for="assign_role">Role</label>
          <input
            id="assign_role"
            v-model="assignment.assignment_role"
            type="text"
            required
            placeholder="usher, tech, childcare, etc."
          />
        </div>
        
        <button type="submit" :disabled="assigning || !assignment.event_id || availableVolunteers.length === 0">
          {{ assigning ? 'Assigning...' : 'Assign Volunteer' }}
        </button>
      </form>
    </div>

    <div class="dashboard-section" style="grid-column: 1 / -1;">
      <h2>Events</h2>
      <div v-if="loadingEvents" class="loading">Loading events...</div>
      <div v-else-if="events.length === 0" class="alert info">No events found.</div>
      <div v-else>
        <div v-for="event in events" :key="event.id" class="card event-card">
          <div class="event-header">
            <div>
              <h3 v-if="!editingEvents[event.id]">{{ event.name }}</h3>
              <div v-else style="display: flex; flex-direction: column; gap: 0.5rem;">
                <input 
                  v-model="editForms[event.id].name" 
                  type="text" 
                  style="padding: 0.5rem; font-size: 1.1rem; font-weight: 600;"
                />
                <input 
                  v-model="editForms[event.id].start_time" 
                  type="datetime-local" 
                  style="padding: 0.5rem;"
                />
                <input 
                  v-model="editForms[event.id].end_time" 
                  type="datetime-local" 
                  style="padding: 0.5rem;"
                />
                <div style="display: flex; gap: 0.5rem;">
                  <button @click="saveEventEdit(event.id)" :disabled="savingEvent === event.id" style="flex: 1;">
                    {{ savingEvent === event.id ? 'Saving...' : 'Save' }}
                  </button>
                  <button @click="cancelEventEdit(event.id)" class="secondary" style="flex: 1;">
                    Cancel
                  </button>
                </div>
                <div v-if="editErrors[event.id]" class="alert error" style="margin-top: 0.5rem;">
                  {{ editErrors[event.id] }}
                </div>
              </div>
              <div v-if="!editingEvents[event.id]" class="event-time">
                {{ formatDateTime(event.start_time) }} - {{ formatTime(event.end_time) }}
              </div>
            </div>
            <div v-if="!editingEvents[event.id]" style="display: flex; gap: 0.5rem;">
              <button @click="startEventEdit(event)" class="secondary" style="font-size: 0.9rem; padding: 0.5rem 1rem;">
                Edit
              </button>
            </div>
          </div>
          <div v-if="!editingEvents[event.id]" class="assignments">
            <p><strong>Assignments:</strong> {{ event.assignment_count || 0 }}</p>
            <button @click="loadEventAssignments(event.id)" style="margin-top: 0.5rem;">
              View Assignments
            </button>
            <div v-if="eventAssignments[event.id]" style="margin-top: 1rem;">
              <div
                v-for="assignment in eventAssignments[event.id]"
                :key="assignment.id"
                class="assignment-item"
              >
                <span>{{ assignment.user_name }} - {{ assignment.assignment_role }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="dashboard-section" style="grid-column: 1 / -1;">
      <h2>Schedule Overview</h2>
      <button @click="loadScheduleOverview" :disabled="loadingSchedule" style="margin-bottom: 1rem;">
        {{ loadingSchedule ? 'Loading...' : 'Refresh Overview' }}
      </button>
      
      <div v-if="scheduleSummary" class="alert info" style="margin-bottom: 1rem;">
        <p><strong>Summary:</strong></p>
        <p>Total Events: {{ scheduleSummary.total_events }}</p>
        <p>Events with Assignments: {{ scheduleSummary.events_with_assignments }}</p>
        <p>Unfilled Events: {{ scheduleSummary.events_unfilled }}</p>
        <p>Total Conflicts: {{ scheduleSummary.total_conflicts }}</p>
      </div>

      <div v-if="scheduleEvents && scheduleEvents.length > 0">
        <div v-for="event in scheduleEvents" :key="event.id" class="card event-card">
          <div class="event-header">
            <h3>{{ event.name }}</h3>
            <div>
              <span class="event-time">
                {{ formatDateTime(event.start_time) }} - {{ formatTime(event.end_time) }}
              </span>
              <span
                v-for="flag in event.flags"
                :key="flag.type"
                :class="['flag', flag.type]"
              >
                {{ flag.message }}
              </span>
            </div>
          </div>
          <div class="assignments">
            <p><strong>Assigned Volunteers:</strong></p>
            <div v-if="event.assignments.length === 0" class="alert warning">
              No volunteers assigned
            </div>
            <div v-else>
              <div
                v-for="assignment in event.assignments"
                :key="assignment.id"
                class="assignment-item"
              >
                <span>{{ assignment.user_name }} - {{ assignment.assignment_role }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../services/api';

const loadingEvents = ref(false);
const loadingSchedule = ref(false);
const loadingAvailableVolunteers = ref(false);
const events = ref([]);
const volunteers = ref([]);
const availableVolunteers = ref([]);
const scheduleEvents = ref([]);
const scheduleSummary = ref(null);
const eventAssignments = ref({});
const editingEvents = ref({});
const editForms = ref({});
const editErrors = ref({});
const savingEvent = ref(null);

const newEvent = ref({
  name: '',
  start_time: '',
  end_time: ''
});

const assignment = ref({
  event_id: '',
  user_id: '',
  assignment_role: ''
});

const eventError = ref('');
const eventSuccess = ref('');
const assignError = ref('');
const assignSuccess = ref('');
const creatingEvent = ref(false);
const assigning = ref(false);

const loadEvents = async () => {
  loadingEvents.value = true;
  try {
    const response = await api.getEvents();
    events.value = response.events;
  } catch (error) {
    console.error('Failed to load events:', error);
  } finally {
    loadingEvents.value = false;
  }
};

const loadVolunteers = async () => {
  try {
    const response = await api.getVolunteers();
    volunteers.value = response.volunteers;
  } catch (error) {
    console.error('Failed to load volunteers:', error);
  }
};

const loadAvailableVolunteers = async () => {
  if (!assignment.value.event_id) {
    availableVolunteers.value = [];
    return;
  }

  loadingAvailableVolunteers.value = true;
  availableVolunteers.value = [];
  assignment.value.user_id = '';

  try {
    const response = await api.getAvailableVolunteers(parseInt(assignment.value.event_id));
    availableVolunteers.value = response.volunteers;
  } catch (error) {
    console.error('Failed to load available volunteers:', error);
    assignError.value = 'Failed to load available volunteers';
  } finally {
    loadingAvailableVolunteers.value = false;
  }
};

const handleCreateEvent = async () => {
  eventError.value = '';
  eventSuccess.value = '';
  creatingEvent.value = true;

  try {
    // Convert local datetime to ISO string
    const startTime = new Date(newEvent.value.start_time).toISOString();
    const endTime = new Date(newEvent.value.end_time).toISOString();
    
    await api.createEvent({
      name: newEvent.value.name,
      start_time: startTime,
      end_time: endTime
    });
    
    eventSuccess.value = 'Event created successfully!';
    newEvent.value = { name: '', start_time: '', end_time: '' };
    await loadEvents();
  } catch (error) {
    eventError.value = error.message || 'Failed to create event';
  } finally {
    creatingEvent.value = false;
  }
};

const startEventEdit = (event) => {
  editingEvents.value[event.id] = true;
  editForms.value[event.id] = {
    name: event.name,
    start_time: formatDateTimeLocal(event.start_time),
    end_time: formatDateTimeLocal(event.end_time)
  };
  editErrors.value[event.id] = '';
};

const cancelEventEdit = (eventId) => {
  editingEvents.value[eventId] = false;
  delete editForms.value[eventId];
  delete editErrors.value[eventId];
};

const saveEventEdit = async (eventId) => {
  savingEvent.value = eventId;
  editErrors.value[eventId] = '';

  try {
    const form = editForms.value[eventId];
    const startTime = new Date(form.start_time).toISOString();
    const endTime = new Date(form.end_time).toISOString();

    await api.updateEvent(eventId, {
      name: form.name,
      start_time: startTime,
      end_time: endTime
    });

    editingEvents.value[eventId] = false;
    delete editForms.value[eventId];
    delete editErrors.value[eventId];
    
    await loadEvents();
    // Reload available volunteers if this event is selected
    if (String(assignment.value.event_id) === String(eventId)) {
      await loadAvailableVolunteers();
    }
  } catch (error) {
    editErrors.value[eventId] = error.message || 'Failed to update event';
  } finally {
    savingEvent.value = null;
  }
};

const formatDateTimeLocal = (dateStr) => {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const handleAssign = async () => {
  assignError.value = '';
  assignSuccess.value = '';
  assigning.value = true;

  try {
    await api.assignVolunteer({
      user_id: parseInt(assignment.value.user_id),
      event_id: parseInt(assignment.value.event_id),
      assignment_role: assignment.value.assignment_role
    });
    
    assignSuccess.value = 'Volunteer assigned successfully!';
    assignment.value = { event_id: '', user_id: '', assignment_role: '' };
    availableVolunteers.value = [];
    await loadEvents();
    await loadScheduleOverview();
  } catch (error) {
    assignError.value = error.message || 'Failed to assign volunteer';
  } finally {
    assigning.value = false;
  }
};

const loadEventAssignments = async (eventId) => {
  try {
    const response = await api.getEventAssignments(eventId);
    eventAssignments.value[eventId] = response.assignments;
  } catch (error) {
    console.error('Failed to load assignments:', error);
  }
};

const loadScheduleOverview = async () => {
  loadingSchedule.value = true;
  try {
    const response = await api.getScheduleOverview();
    scheduleEvents.value = response.events;
    scheduleSummary.value = response.summary;
  } catch (error) {
    console.error('Failed to load schedule overview:', error);
  } finally {
    loadingSchedule.value = false;
  }
};

const formatDateTime = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatTime = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

onMounted(() => {
  loadEvents();
  loadVolunteers();
  loadScheduleOverview();
});
</script>
