import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { users } from "./shared/schema.js";
import { eq } from "drizzle-orm";

const scryptAsync = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const buf = await scryptAsync(password, salt, 64);
  return `${buf.toString("hex")}.${salt}`;
}

async function createTrainerAccount() {
  try {
    // Configurar conexión a PostgreSQL
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL no está configurada');
    }

    console.log('Conectando a PostgreSQL...');
    const sql = postgres(connectionString);
    const db = drizzle(sql);

    // Verificar si el entrenador ya existe
    const existingTrainer = await db.select().from(users).where(eq(users.email, "entrenador@nextlevelfitnessjl.com"));
    
    if (existingTrainer.length > 0) {
      console.log('El entrenador ya existe. Actualizando contraseña...');
      
      // Actualizar contraseña existente
      const hashedPassword = await hashPassword("Joseluis2023@");
      await db.update(users)
        .set({ 
          password: hashedPassword,
          nombre: "Jose Luis"
        })
        .where(eq(users.email, "entrenador@nextlevelfitnessjl.com"));
      
      console.log('Contraseña del entrenador actualizada exitosamente');
    } else {
      console.log('Creando nueva cuenta de entrenador...');
      
      // Crear nueva cuenta de entrenador
      const hashedPassword = await hashPassword("Joseluis2023@");
      
      const newTrainer = await db.insert(users).values({
        email: "entrenador@nextlevelfitnessjl.com",
        password: hashedPassword,
        nombre: "Jose Luis",
        rol: "entrenador",
        planMembresia: "premium",
        estadoPago: "pagado",
        registroCompleto: true,
        fechaInicioMembresia: new Date(),
        fechaExpiracionMembresia: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 año
      }).returning();
      
      console.log('Cuenta de entrenador creada exitosamente:', {
        id: newTrainer[0].id,
        email: newTrainer[0].email,
        nombre: newTrainer[0].nombre,
        rol: newTrainer[0].rol
      });
    }

    await sql.end();
    console.log('Proceso completado exitosamente');
    
  } catch (error) {
    console.error('Error creando cuenta de entrenador:', error);
    process.exit(1);
  }
}

// Ejecutar el script
createTrainerAccount();