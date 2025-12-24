# Volunteer Scheduling & Availability System

A full-stack application for managing volunteer scheduling and availability for a nonprofit church organization.

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: Vue 3 (Composition API) + Vite
- **Database**: SQLite (for local development)
- **Authentication**: JWT with role-based access control

## Project Structure

```
volunteer-scheduling/
├── backend/
│   ├── src/
│   │   ├── db/           # Database initialization and seed scripts
│   │   ├── middleware/   # Auth middleware
│   │   ├── routes/       # API route handlers
│   │   ├── services/     # Business logic (validation, conflict detection)
│   │   ├── utils/        # Utility functions (time handling)
│   │   └── index.js      # Express server entry point
│   ├── data/             # SQLite database (created on first run)
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── views/        # Vue page components
│   │   ├── services/     # API client
│   │   ├── stores/       # State management (auth)
│   │   ├── router/       # Vue Router configuration
│   │   ├── App.vue
│   │   └── main.js
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v18 or higher)
- npm

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

4. Initialize the database:
   ```bash
   npm run init-db
   ```

5. Seed the database with sample data:
   ```bash
   npm run seed
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

The frontend will run on `http://localhost:5173`

## Seed Data

The seed script creates:

- **1 Coordinator**: 
  - Email: `coordinator@example.com`
  - Password: `Password123!`

- **3 Volunteers**:
  - `john@example.com` / `password123`
  - `jane@example.com` / `password123`
  - `bob@example.com` / `password123`

- **5 Sample Events** across different days/times

- **Sample Availability Blocks** for each volunteer

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with email/password
- `GET /api/auth/me` - Get current user profile (requires auth)

### Events
- `GET /api/events` - List all events (requires auth)
- `GET /api/events/:eventId` - Get event details (requires auth)
- `POST /api/events` - Create event (coordinator only)

### Availability
- `POST /api/availability` - Create availability block (volunteer only)
- `GET /api/availability/me` - Get own availability (volunteer only)
- `GET /api/availability/:userId` - Get user's availability (coordinator only)

### Assignments
- `POST /api/assign` - Assign volunteer to event (coordinator only)
- `GET /api/events/:eventId/assignments` - Get event assignments (coordinator + assigned volunteers)

### Schedule
- `GET /api/schedule/overview` - Get schedule overview with conflicts (coordinator only)

### Users
- `GET /api/users/volunteers` - List all volunteers (coordinator only)

## Business Logic: Time Overlap & Conflict Detection

### Time Overlap Detection

The system uses the standard overlap formula:
```
(startA < endB) AND (startB < endA)
```

This ensures accurate detection of overlapping time ranges for both:
- Event assignments (preventing double-booking)
- Availability blocks (preventing overlapping availability windows)

### Availability Validation

When assigning a volunteer to an event, the system validates:

1. **Event exists** - The event must be in the database
2. **Volunteer exists** - The user must exist and have role "volunteer"
3. **No duplicate assignment** - Volunteer cannot be assigned twice to the same event
4. **Within availability window** - The event time must fall within the volunteer's availability for that day of week
5. **No double-booking** - Volunteer cannot have overlapping event assignments

### Conflict Flagging

The schedule overview endpoint flags:
- **Unfilled events** - Events with no assigned volunteers
- **Double-bookings** - Volunteers assigned to overlapping events
- **Outside availability** - Assignments that fall outside volunteer availability windows

Even though the system prevents conflicts during assignment, the flagging logic provides safety checks and future-proofing.

### Timezone Handling

The system uses **local server time** for all datetime operations. Events are stored as ISO 8601 strings in the database. When displaying times, the frontend converts to the user's local timezone.

**Assumption**: All events and availability are in the same timezone (the server's local timezone). For production, consider:
- Storing timezone information with events
- Using UTC for storage and converting on display
- Allowing users to set their timezone preference

## Key Files to Review

### Backend

1. **`backend/src/services/validationService.js`** - Core business logic for assignment validation and conflict detection
2. **`backend/src/utils/timeUtils.js`** - Time overlap and availability checking utilities
3. **`backend/src/routes/assign.js`** - Assignment endpoint with validation
4. **`backend/src/routes/schedule.js`** - Schedule overview with conflict flagging
5. **`backend/src/db/seed.js`** - Seed data generation

### Frontend

1. **`frontend/src/views/CoordinatorDashboard.vue`** - Coordinator interface for events and assignments
2. **`frontend/src/views/VolunteerDashboard.vue`** - Volunteer interface for availability and events
3. **`frontend/src/services/api.js`** - API client with authentication
4. **`frontend/src/router/index.js`** - Route guards and role-based navigation

## Version 2 Enhancements (Future)

1. **Auto-suggest volunteers** - Suggest available volunteers when creating assignments
2. **CSV Export** - Export schedule overview to CSV format
3. **Email Notifications** - Send email notifications when assignments are created
4. **Admin Override** - Allow coordinators to force assignments with warning flags
5. **Recurring Events** - Support for weekly/monthly recurring events
6. **Availability Templates** - Save and reuse availability patterns
7. **Volunteer Preferences** - Allow volunteers to set preferred roles or events
8. **Time Zone Support** - Proper timezone handling for multi-location churches
9. **Mobile App** - Native mobile app for volunteers
10. **Calendar Integration** - Sync with Google Calendar or Outlook
11. **Reminder System** - Automated reminders before events
12. **Reporting** - Analytics and reporting dashboard

## Development Notes

- The database is SQLite for simplicity. For production, consider PostgreSQL.
- JWT tokens expire after 7 days. Adjust in `backend/src/routes/auth.js`.
- CORS is enabled for all origins in development. Restrict in production.
- Password hashing uses bcryptjs with 10 rounds.

## Troubleshooting

**Database not found**: Run `npm run init-db` in the backend directory.

**Port already in use**: Change the PORT in `.env` or kill the process using the port.

**CORS errors**: Ensure the backend is running and the frontend proxy is configured correctly in `vite.config.js`.

**Authentication errors**: Clear localStorage and login again. Check that JWT_SECRET is set in `.env`.

## License

ISC

