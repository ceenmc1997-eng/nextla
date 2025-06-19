import { Pool, neonConfig } from '@neondatabase/serverless';
import bcrypt from 'bcrypt';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

async function createCesarUser() {
  const client = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    console.log('🔧 Creando usuario César...');
    
    // Hash password
    const hashedPassword = await bcrypt.hash('Admin123', 10);
    
    // Create César user
    await client.query(`
      INSERT INTO users (
        email, password, nombre, rol, plan_membresia, telefono, edad, peso, altura,
        nivel_actividad, objetivo, experiencia, entrenamientos_por_semana, lesiones, registro_completo
      )
      VALUES (
        'cesar@example.com', $1, 'César García', 'usuario', 'premium', '+34612345678',
        28, '75.5', 178, 'activo', 'ganar_musculo', 'intermedio', 4, 'Ninguna', true
      )
      ON CONFLICT (email) DO UPDATE SET
        password = EXCLUDED.password,
        nombre = EXCLUDED.nombre,
        registro_completo = EXCLUDED.registro_completo
    `, [hashedPassword]);
    
    console.log('✅ Usuario César creado/actualizado exitosamente');
    console.log('📧 Email: cesar@example.com');
    console.log('🔑 Contraseña: Admin123');
    
  } catch (error) {
    console.error('❌ Error creando usuario César:', error);
    throw error;
  } finally {
    await client.end();
  }
}

createCesarUser();