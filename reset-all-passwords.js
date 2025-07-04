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

async function resetAllPasswords() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Hash password "nueva123" for both accounts
    const hashedPassword = await hashPassword("nueva123");
    console.log('Generated password hash for "nueva123":', hashedPassword);
    
    // Update user account
    const userResult = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'cmojarro.enrique@icloud.com']
    );
    console.log('User password updated, rows affected:', userResult.rowCount);
    
    // Update trainer account  
    const trainerResult = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
    );
    console.log('Trainer password updated, rows affected:', trainerResult.rowCount);
    
    // Verify both accounts
    const accounts = await client.query(
      'SELECT email, nombre, rol FROM users WHERE email IN ($1, $2)',
      ['cmojarro.enrique@icloud.com', 'entrenador@nextlevelfitnessjl.com']
    );
    
    console.log('\nAccounts updated:');
    accounts.rows.forEach(user => {
      console.log(`- ${user.email} (${user.nombre}) - Role: ${user.rol}`);
    });
    
    console.log('\nBoth accounts now use password: nueva123');
    
  } catch (error) {
    console.error('Error resetting passwords:', error);
  } finally {
    await client.end();
  }
}

resetAllPasswords();