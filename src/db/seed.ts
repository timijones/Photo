import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

async function seed() {
  console.log('Seeding database...');

  // Create a test user (first user, no invite needed)
  const userId = uuidv4();
  const passwordHash = await bcrypt.hash('password123', 12);
  const now = Date.now();

  // Check if test user already exists
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('test@example.com');

  if (!existingUser) {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, invite_codes_left, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(userId, 'test@example.com', passwordHash, 'Test User', 5, now, now);

    console.log('Created test user: test@example.com / password123');

    // Create an invite code from this user for others to use
    const inviteCode = 'WELCOME1';
    const inviteId = uuidv4();
    db.prepare(`
      INSERT INTO invite_codes (id, code, created_by_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(inviteId, inviteCode, userId, now);

    console.log(`Created invite code: ${inviteCode}`);
  } else {
    console.log('Test user already exists');

    // Check for existing invite code
    const existingInvite = db.prepare('SELECT code FROM invite_codes WHERE code = ?').get('WELCOME1');
    if (!existingInvite) {
      const inviteId = uuidv4();
      db.prepare(`
        INSERT INTO invite_codes (id, code, created_by_id, created_at)
        VALUES (?, ?, ?, ?)
      `).run(inviteId, 'WELCOME1', (existingUser as { id: string }).id, now);
      console.log('Created invite code: WELCOME1');
    } else {
      console.log('Invite code WELCOME1 already exists');
    }
  }

  console.log('\nDatabase seeded successfully!');
  console.log('\nYou can now:');
  console.log('1. Sign in with: test@example.com / password123');
  console.log('2. Or sign up with invite code: WELCOME1');
}

seed().then(() => {
  db.close();
  process.exit(0);
}).catch((error) => {
  console.error('Seed failed:', error);
  db.close();
  process.exit(1);
});
