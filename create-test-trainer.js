import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import pkg from 'pg';
const { Client } = pkg;

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function createTestTrainer() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Create simple test password "123456"
    const testPassword = "123456";
    const hashedPassword = await hashPassword(testPassword);
    console.log('Generated test password hash for "123456":', hashedPassword);
    
    // Update the existing trainer account with test password
    const result = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
    );
    
    if (result.rowCount > 0) {
      console.log('✅ Trainer password updated successfully');
      console.log('📧 Email: entrenador@nextlevelfitnessjl.com');
      console.log('🔑 Password: 123456');
      console.log('');
      console.log('Try logging in with these credentials');
    } else {
      console.log('❌ Failed to update trainer password');
    }
    
  } catch (error) {
    console.error('Error creating test trainer:', error);
  } finally {
    await client.end();
  }
}

createTestTrainer();