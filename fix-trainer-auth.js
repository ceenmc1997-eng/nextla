import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { db } from './server/storage.js';

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(32);
  const derivedKey = await scryptAsync(password, salt, 64);
  return salt.toString('hex') + ':' + derivedKey.toString('hex');
}

async function fixTrainerAuth() {
  try {
    console.log('🔧 Fixing trainer authentication...');
    
    // Hash the password properly
    const password = 'nueva123';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated hash:', hashedPassword);
    
    // Update the trainer password
    const result = await db.execute(
      `UPDATE users SET password = ? WHERE email = ?`,
      [hashedPassword, 'entrenador@nextlevelfitnessjl.com']
    );
    
    console.log('✅ Trainer password updated successfully');
    console.log('📧 Email: entrenador@nextlevelfitnessjl.com');
    console.log('🔑 Password: nueva123');
    
    // Verify the update
    const user = await db.prepare(
      `SELECT email, name FROM users WHERE email = ?`
    ).get('entrenador@nextlevelfitnessjl.com');
    
    if (user) {
      console.log('✅ User found:', user);
    } else {
      console.log('❌ User not found after update');
    }
    
  } catch (error) {
    console.error('❌ Error fixing trainer auth:', error);
  }
}

fixTrainerAuth();