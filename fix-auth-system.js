import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { Pool } from '@neondatabase/serverless';

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(32);
  const derivedKey = await scryptAsync(password, salt, 64);
  return salt.toString('hex') + ':' + derivedKey.toString('hex');
}

async function fixAuthSystem() {
  try {
    console.log('🔧 Fixing authentication system...');
    
    // Initialize pool
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    // Generate proper password hash for "NextlevelFit2024"
    const password = 'NextlevelFit2024';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated new hash for "NextlevelFit2024":', hashedPassword);
    
    // Update the trainer password with correct format
    const client = await pool.connect();
    
    try {
      const result = await client.query(
        'UPDATE users SET password = $1 WHERE email = $2 RETURNING email, nombre',
        [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
      );
      
      console.log('✅ Trainer password updated successfully');
      console.log('Updated user:', result.rows[0]);
      
      // Also check other users
      const users = await client.query(
        'SELECT email, nombre, rol FROM users WHERE rol = $1',
        ['entrenador']
      );
      
      console.log('All trainers in system:', users.rows);
      
    } finally {
      client.release();
    }
    
    console.log('\n📧 Login credentials:');
    console.log('Email: entrenador@nextlevelfitnessjl.com');
    console.log('Password: NextlevelFit2024');
    
  } catch (error) {
    console.error('❌ Error fixing auth system:', error);
  }
}

fixAuthSystem();