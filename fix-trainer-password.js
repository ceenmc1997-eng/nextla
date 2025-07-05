import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import { Pool } from '@neondatabase/serverless';

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16);
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt.toString("hex")}`;
}

async function fixTrainerPassword() {
  try {
    console.log('🔧 Fixing trainer password format...');
    
    // Generate proper password hash for "NextlevelFit2024" with correct format
    const password = 'NextlevelFit2024';
    const hashedPassword = await hashPassword(password);
    
    console.log('Generated new hash for "NextlevelFit2024":', hashedPassword);
    console.log('Hash format check - contains dot separator:', hashedPassword.includes('.'));
    
    // Update the trainer password using SQL directly
    console.log('\n✅ Use this SQL command to update:');
    console.log(`UPDATE users SET password = '${hashedPassword}' WHERE email = 'entrenador@nextlevelfitnessjl.com';`);
    
    console.log('\n📧 Login credentials:');
    console.log('Email: entrenador@nextlevelfitnessjl.com');
    console.log('Password: NextlevelFit2024');
    
  } catch (error) {
    console.error('❌ Error fixing auth system:', error);
  }
}

fixTrainerPassword();