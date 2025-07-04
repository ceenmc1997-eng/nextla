import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import pkg from 'pg';
const { Pool } = pkg;

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function resetCesarPassword() {
  try {
    // Usar PostgreSQL
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL
    });

    // Verificar si Cesar existe
    const result = await pool.query("SELECT * FROM users WHERE email = $1", ["cmojarro.enrique@icloud.com"]);
    
    if (result.rows.length === 0) {
      console.log('Usuario Cesar no encontrado');
      return;
    }

    console.log('Usuario Cesar encontrado:', result.rows[0].nombre);
    
    // Resetear contraseña a "cesar123"
    const newPassword = "cesar123";
    const hashedPassword = await hashPassword(newPassword);
    
    await pool.query(
      "UPDATE users SET password = $1 WHERE email = $2",
      [hashedPassword, "cmojarro.enrique@icloud.com"]
    );
    
    console.log('✅ Contraseña de Cesar reseteada exitosamente a: cesar123');
    
    await pool.end();
    
  } catch (error) {
    console.error('Error reseteando contraseña:', error);
  }
}

resetCesarPassword();