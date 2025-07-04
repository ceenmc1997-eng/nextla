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

async function updatePasswords() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Hash password "NextlevelFit2024"
    const newPassword = "NextlevelFit2024";
    const hashedPassword = await hashPassword(newPassword);
    console.log('Generated password hash for "NextlevelFit2024":', hashedPassword);
    
    // Update user account
    const userResult = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'cmojarro.enrique@icloud.com']
    );
    console.log('✅ User password updated, rows affected:', userResult.rowCount);
    
    // Update trainer account  
    const trainerResult = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
    );
    console.log('✅ Trainer password updated, rows affected:', trainerResult.rowCount);
    
    console.log('\n🎯 CREDENCIALES ACTUALIZADAS:');
    console.log('📧 Usuario: cmojarro.enrique@icloud.com');
    console.log('📧 Entrenador: entrenador@nextlevelfitnessjl.com');
    console.log('🔑 Contraseña para ambas: NextlevelFit2024');
    
  } catch (error) {
    console.error('Error updating passwords:', error);
  } finally {
    await client.end();
  }
}

updatePasswords();