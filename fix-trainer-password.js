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

async function fixTrainerPassword() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Hash the password "nueva123"
    const hashedPassword = await hashPassword("nueva123");
    console.log('New password hash:', hashedPassword);
    
    // Update the trainer password
    const result = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
    );
    
    console.log('Password updated, rows affected:', result.rowCount);
    
    // Verify the update
    const verification = await client.query(
      'SELECT email, nombre, rol, password FROM users WHERE email = $1',
      ['entrenador@nextlevelfitnessjl.com']
    );
    
    if (verification.rows.length > 0) {
      const user = verification.rows[0];
      console.log('Trainer account verified:');
      console.log('Email:', user.email);
      console.log('Name:', user.nombre);
      console.log('Role:', user.rol);
      console.log('Password hash length:', user.password.length);
    }
    
  } catch (error) {
    console.error('Error fixing trainer password:', error);
  } finally {
    await client.end();
  }
}

fixTrainerPassword();