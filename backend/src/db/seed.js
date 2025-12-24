import bcrypt from 'bcryptjs';
import db, { dbHelpers } from './init.js';

const { run, all, get } = dbHelpers;

const seed = async () => {
  try {
    console.log('Starting seed...');

    // Check if users already exist
    const existingUsers = await all('SELECT email FROM users');
    if (existingUsers.length > 0) {
      console.log(`Found ${existingUsers.length} existing users. Clearing database...`);
      await run('DELETE FROM assignments');
      await run('DELETE FROM availability');
      await run('DELETE FROM events');
      await run('DELETE FROM users');
    }

    // Hash password for coordinator
    const coordinatorPassword = await bcrypt.hash('Password123!', 10);
    const volunteerPassword = await bcrypt.hash('password123', 10);

    // Create coordinator
    const coordinatorResult = await run(
      `INSERT INTO users (name, email, password_hash, role) 
       VALUES (?, ?, ?, ?)`,
      ['Coordinator User', 'coordinator@example.com', coordinatorPassword, 'coordinator']
    );
    const coordinatorId = coordinatorResult.lastID;
    console.log('Created coordinator:', coordinatorId);

    // Create volunteers
    const volunteers = [
      { name: 'John Volunteer', email: 'john@example.com' },
      { name: 'Jane Volunteer', email: 'jane@example.com' },
      { name: 'Bob Volunteer', email: 'bob@example.com' }
    ];

    const volunteerIds = [];
    for (const volunteer of volunteers) {
      const result = await run(
        `INSERT INTO users (name, email, password_hash, role) 
         VALUES (?, ?, ?, ?)`,
        [volunteer.name, volunteer.email, volunteerPassword, 'volunteer']
      );
      volunteerIds.push(result.lastID);
      console.log(`Created volunteer: ${volunteer.name} (${result.lastID})`);
    }

    // Create events (5 events across different days/times)
    const now = new Date();
    const events = [
      {
        name: 'Sunday Morning Service',
        start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay()), 9, 0),
        end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay()), 11, 0)
      },
      {
        name: 'Wednesday Bible Study',
        start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (3 - now.getDay() + 7), 19, 0),
        end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (3 - now.getDay() + 7), 20, 30)
      },
      {
        name: 'Friday Youth Group',
        start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (5 - now.getDay() + 7), 18, 0),
        end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (5 - now.getDay() + 7), 20, 0)
      },
      {
        name: 'Saturday Community Outreach',
        start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay() + 7), 10, 0),
        end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (6 - now.getDay() + 7), 14, 0)
      },
      {
        name: 'Sunday Evening Service',
        start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay() + 7), 17, 0),
        end_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay() + 7), 19, 0)
      }
    ];

    const eventIds = [];
    for (const event of events) {
      const result = await run(
        `INSERT INTO events (name, start_time, end_time, created_by) 
         VALUES (?, ?, ?, ?)`,
        [event.name, event.start_time.toISOString(), event.end_time.toISOString(), coordinatorId]
      );
      eventIds.push(result.lastID);
      console.log(`Created event: ${event.name} (${result.lastID})`);
    }

    // Create availability blocks for volunteers
    const availabilityBlocks = [
      // John: Available Sunday 8:00-12:00, Wednesday 18:00-21:00
      { user_id: volunteerIds[0], day_of_week: 0, start_time: '08:00', end_time: '12:00' },
      { user_id: volunteerIds[0], day_of_week: 3, start_time: '18:00', end_time: '21:00' },
      
      // Jane: Available Sunday 8:00-13:00, Friday 17:00-21:00, Saturday 9:00-15:00
      { user_id: volunteerIds[1], day_of_week: 0, start_time: '08:00', end_time: '13:00' },
      { user_id: volunteerIds[1], day_of_week: 5, start_time: '17:00', end_time: '21:00' },
      { user_id: volunteerIds[1], day_of_week: 6, start_time: '09:00', end_time: '15:00' },
      
      // Bob: Available Sunday 16:00-20:00, Wednesday 18:00-21:00
      { user_id: volunteerIds[2], day_of_week: 0, start_time: '16:00', end_time: '20:00' },
      { user_id: volunteerIds[2], day_of_week: 3, start_time: '18:00', end_time: '21:00' }
    ];

    for (const block of availabilityBlocks) {
      await run(
        `INSERT INTO availability (user_id, day_of_week, start_time, end_time) 
         VALUES (?, ?, ?, ?)`,
        [block.user_id, block.day_of_week, block.start_time, block.end_time]
      );
      console.log(`Created availability for user ${block.user_id}: ${block.day_of_week} ${block.start_time}-${block.end_time}`);
    }

    console.log('\nSeed completed successfully!');
    console.log('\nLogin credentials:');
    console.log('Coordinator: coordinator@example.com / Password123!');
    console.log('Volunteers: john@example.com, jane@example.com, bob@example.com / password123');
    
  } catch (error) {
    console.error('Seed error:', error);
    throw error;
  }
};

// Run seed if executed directly
seed()
  .then(() => {
    console.log('\n✓ Seeding complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Seeding failed:', error);
    process.exit(1);
  });

export default seed;

