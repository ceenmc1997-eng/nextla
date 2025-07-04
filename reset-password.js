import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import pkg from 'pg';
const { Client } = pkg;

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(32);
  const keyBuffer = await scryptAsync(password, salt, 64);
  return `${keyBuffer.toString('hex')}.${salt.toString('hex')}`;
}

async function resetUserPassword() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    console.log('Connected to database');

    // Hash the password "cesar123"
    const hashedPassword = await hashPassword("cesar123");
    console.log('New password hash:', hashedPassword);

    // Update the user password
    const result = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'cmojarro.enrique@icloud.com']
    );

    if (result.rowCount > 0) {
      console.log('✅ Password updated successfully for cmojarro.enrique@icloud.com');
      console.log('New password: cesar123');
    } else {
      console.log('❌ User not found');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

resetUserPassword();