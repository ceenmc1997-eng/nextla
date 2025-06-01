
const { scrypt, randomBytes } = require("crypto");
const { promisify } = require("util");
const Database = require("better-sqlite3");
const path = require("path");

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function resetTrainerPassword() {
  try {
    const dbPath = path.join(process.cwd(), "database.db");
    const db = new Database(dbPath);
    
    const newPassword = "admin123";
    const hashedPassword = await hashPassword(newPassword);
    
    console.log('New hashed password:', hashedPassword);
    
    // Actualizar la contraseña en la base de datos
    const stmt = db.prepare("UPDATE users SET password = ? WHERE email = ?");
    const result = stmt.run(hashedPassword, "entrenador@nextlevelfitness.com");
    
    if (result.changes > 0) {
      console.log('Trainer password updated successfully');
    } else {
      console.log('Trainer not found or not updated');
    }
    
    db.close();
  } catch (error) {
    console.error('Error resetting password:', error);
  }
}

resetTrainerPassword();
