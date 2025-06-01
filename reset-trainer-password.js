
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
    console.log('Database path:', dbPath);
    
    const db = new Database(dbPath);
    
    // Verificar si el entrenador existe
    const trainer = db.prepare("SELECT * FROM users WHERE email = ?").get("entrenador@nextlevelfitness.com");
    console.log('Trainer found:', trainer ? 'Yes' : 'No');
    
    if (!trainer) {
      console.log('Creating trainer user...');
      // Crear el usuario entrenador si no existe
      const newPassword = "admin123";
      const hashedPassword = await hashPassword(newPassword);
      
      const stmt = db.prepare(`
        INSERT INTO users (email, password, nombre, apellido, rol, registroCompleto) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      
      const result = stmt.run(
        "entrenador@nextlevelfitness.com",
        hashedPassword,
        "Entrenador",
        "Principal",
        "entrenador",
        true
      );
      
      console.log('Trainer user created successfully');
      console.log('New password hash:', hashedPassword);
    } else {
      console.log('Updating existing trainer password...');
      const newPassword = "admin123";
      const hashedPassword = await hashPassword(newPassword);
      
      console.log('Old password hash:', trainer.password);
      console.log('New password hash:', hashedPassword);
      
      // Actualizar la contraseña
      const stmt = db.prepare("UPDATE users SET password = ? WHERE email = ?");
      const result = stmt.run(hashedPassword, "entrenador@nextlevelfitness.com");
      
      if (result.changes > 0) {
        console.log('Trainer password updated successfully');
        
        // Verificar que se actualizó correctamente
        const updatedTrainer = db.prepare("SELECT password FROM users WHERE email = ?").get("entrenador@nextlevelfitness.com");
        console.log('Updated password hash:', updatedTrainer.password);
      } else {
        console.log('No changes made to trainer password');
      }
    }
    
    db.close();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error resetting password:', error);
  }
}

resetTrainerPassword();
