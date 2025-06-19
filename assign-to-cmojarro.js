import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';

neonConfig.webSocketConstructor = ws;

async function assignToCmojarro() {
  const client = new Pool({ connectionString: process.env.DATABASE_URL });
  
  try {
    console.log('🔄 Reasignando datos a cmojarro...');
    
    // Get cmojarro user ID
    const userResult = await client.query(`
      SELECT id FROM users WHERE email = 'cmojarro.enrique@icloud.com'
    `);
    
    if (userResult.rows.length === 0) {
      console.error('❌ Usuario cmojarro no encontrado');
      return;
    }
    
    const cmojarroId = userResult.rows[0].id;
    console.log(`✅ Usuario cmojarro encontrado con ID: ${cmojarroId}`);
    
    // Get latest routine and diet IDs
    const rutinaResult = await client.query(`
      SELECT id FROM rutinas ORDER BY id DESC LIMIT 1
    `);
    
    const dietaResult = await client.query(`
      SELECT id FROM dietas ORDER BY id DESC LIMIT 1
    `);
    
    if (rutinaResult.rows.length === 0 || dietaResult.rows.length === 0) {
      console.error('❌ No se encontraron rutinas o dietas');
      return;
    }
    
    const rutinaId = rutinaResult.rows[0].id;
    const dietaId = dietaResult.rows[0].id;
    
    console.log(`📋 Rutina ID: ${rutinaId}, Dieta ID: ${dietaId}`);
    
    // Delete existing assignments
    await client.query('DELETE FROM rutina_asignada WHERE usuario_id = $1', [cmojarroId]);
    await client.query('DELETE FROM dieta_asignada WHERE usuario_id = $1', [cmojarroId]);
    await client.query('DELETE FROM progreso WHERE usuario_id = $1', [cmojarroId]);
    
    // Assign routine
    const fechaInicio = new Date();
    const fechaFin = new Date();
    fechaFin.setDate(fechaInicio.getDate() + 15);
    
    await client.query(`
      INSERT INTO rutina_asignada (
        rutina_id, usuario_id, entrenador_id, fecha_inicio, fecha_fin, activa
      )
      VALUES ($1, $2, 999, $3, $4, true)
    `, [rutinaId, cmojarroId, fechaInicio, fechaFin]);
    
    console.log('✅ Rutina asignada a cmojarro');
    
    // Assign diet
    await client.query(`
      INSERT INTO dieta_asignada (
        dieta_id, usuario_id, entrenador_id, fecha_inicio, fecha_fin, activa
      )
      VALUES ($1, $2, 999, $3, $4, true)
    `, [dietaId, cmojarroId, fechaInicio, fechaFin]);
    
    console.log('✅ Dieta asignada a cmojarro');
    
    // Create progress history (4 entries with 15-day intervals)
    const progressData = [
      { peso: '76.5', porcentajeGrasa: '12.8', masaMuscular: '64.2', notas: 'Inicio del programa de entrenamiento' },
      { peso: '77.2', porcentajeGrasa: '12.3', masaMuscular: '65.1', notas: 'Progreso visible en fuerza' },
      { peso: '78.0', porcentajeGrasa: '11.9', masaMuscular: '66.3', notas: 'Excelente adherencia al plan' },
      { peso: '78.8', porcentajeGrasa: '11.4', masaMuscular: '67.8', notas: 'Objetivos alcanzados exitosamente' }
    ];
    
    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() - 45); // Start 45 days ago
    
    for (let i = 0; i < progressData.length; i++) {
      const progress = progressData[i];
      const progressDate = new Date(baseDate);
      progressDate.setDate(baseDate.getDate() + (i * 15));
      
      const medidas = {
        pecho: (105 + i * 0.8).toString(),
        cintura: (82 - i * 0.5).toString(),
        cadera: (98 + i * 0.3).toString(),
        brazo: (36 + i * 0.4).toString(),
        muslo: (58 + i * 0.5).toString()
      };
      
      await client.query(`
        INSERT INTO progreso (
          usuario_id, fecha, peso, porcentaje_grasa, masa_muscular, 
          medidas, notas, fotos
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        cmojarroId, 
        progressDate, 
        progress.peso, 
        progress.porcentajeGrasa, 
        progress.masaMuscular,
        JSON.stringify(medidas),
        progress.notas,
        JSON.stringify([])
      ]);
    }
    
    console.log('✅ Historial de progreso creado para cmojarro');
    
    console.log('\n🎉 Datos reasignados exitosamente a cmojarro!');
    
  } catch (error) {
    console.error('❌ Error reasignando datos:', error);
    throw error;
  } finally {
    await client.end();
  }
}

assignToCmojarro();