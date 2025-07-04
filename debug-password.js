import { scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import pkg from 'pg';
const { Client } = pkg;

const scryptAsync = promisify(scrypt);

async function debugPassword() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    
    // Get the stored hash for trainer
    const result = await client.query(
      'SELECT password FROM users WHERE email = $1',
      ['entrenador@nextlevelfitnessjl.com']
    );
    
    if (result.rows.length === 0) {
      console.log('No user found');
      return;
    }
    
    const storedHash = result.rows[0].password;
    const suppliedPassword = "NextlevelFit2024";
    
    console.log('🔍 DEBUGGING PASSWORD COMPARISON');
    console.log('Stored hash:', storedHash);
    console.log('Supplied password:', suppliedPassword);
    console.log('');
    
    // Split the hash
    const parts = storedHash.split(".");
    const [hashed, salt] = parts;
    
    console.log('Hash part:', hashed);
    console.log('Salt part:', salt);
    console.log('Hash length:', hashed.length);
    console.log('Salt length:', salt.length);
    console.log('');
    
    // Convert to buffers
    const hashedBuf = Buffer.from(hashed, "hex");
    const saltBuf = Buffer.from(salt, "hex");
    console.log('Hash buffer:', hashedBuf);
    console.log('Salt buffer:', saltBuf);
    console.log('');
    
    // Generate new hash with supplied password and stored salt
    const suppliedBuf = await scryptAsync(suppliedPassword, saltBuf, 64);
    
    console.log('Supplied buffer:', suppliedBuf);
    console.log('');
    
    // Compare
    console.log('Hash buffer length:', hashedBuf.length);
    console.log('Supplied buffer length:', suppliedBuf.length);
    console.log('Buffers match:', timingSafeEqual(hashedBuf, suppliedBuf));
    
    // Let's also generate a completely new hash to see if our generation works
    console.log('');
    console.log('🧪 TESTING FRESH HASH GENERATION');
    
    // First generate with our current script method
    const { scrypt: scryptFunc, randomBytes } = await import("crypto");
    const scryptAsync2 = promisify(scryptFunc);
    
    const newSalt = randomBytes(16).toString("hex");
    const newBuf = await scryptAsync2(suppliedPassword, newSalt, 64);
    const newHash = `${newBuf.toString("hex")}.${newSalt}`;
    
    console.log('New generated hash:', newHash);
    
    // Now test if this new hash works with our comparison
    const [newHashed, newSaltStr] = newHash.split(".");
    const newHashedBuf = Buffer.from(newHashed, "hex");
    const newSaltBuf = Buffer.from(newSaltStr, "hex");
    const newSuppliedBuf = await scryptAsync(suppliedPassword, newSaltBuf, 64);
    
    console.log('New hash comparison result:', timingSafeEqual(newHashedBuf, newSuppliedBuf));
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.end();
  }
}

debugPassword();