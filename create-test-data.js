import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import bcrypt from 'bcrypt';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function hashPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

async function createTestData() {
  const client = await pool.connect();
  
  try {
    console.log('🔧 Iniciando creación de datos de prueba...');
    
    // 1. Actualizar contraseña de César
    console.log('🔑 Actualizando contraseña de César...');
    const hashedPassword = await hashPassword('Admin123');
    
    await client.query(`
      UPDATE users 
      SET password = $1 
      WHERE email = 'cesar@example.com'
    `, [hashedPassword]);
    
    console.log('✅ Contraseña de César actualizada: Admin123');
    
    // 2. Crear ejercicios
    console.log('💪 Creando ejercicios...');
    
    const ejercicios = [
      // Pecho
      { nombre: 'Press de Banca', descripcion: 'Ejercicio básico para pecho', categoria: 'pecho', tipo: 'fuerza', equipo: ['barra', 'banco'], dificultad: 'intermedio' },
      { nombre: 'Flexiones', descripcion: 'Ejercicio de peso corporal para pecho', categoria: 'pecho', tipo: 'fuerza', equipo: [], dificultad: 'principiante' },
      { nombre: 'Press Inclinado', descripcion: 'Press de banca en banco inclinado', categoria: 'pecho', tipo: 'fuerza', equipo: ['mancuernas', 'banco'], dificultad: 'intermedio' },
      
      // Espalda
      { nombre: 'Dominadas', descripcion: 'Ejercicio de tracción vertical', categoria: 'espalda', tipo: 'fuerza', equipo: ['barra'], dificultad: 'avanzado' },
      { nombre: 'Remo con Barra', descripcion: 'Ejercicio de tracción horizontal', categoria: 'espalda', tipo: 'fuerza', equipo: ['barra'], dificultad: 'intermedio' },
      { nombre: 'Jalones', descripcion: 'Ejercicio en polea alta', categoria: 'espalda', tipo: 'fuerza', equipo: ['maquina'], dificultad: 'principiante' },
      
      // Piernas
      { nombre: 'Sentadillas', descripcion: 'Ejercicio fundamental para piernas', categoria: 'piernas', tipo: 'fuerza', equipo: ['barra'], dificultad: 'intermedio' },
      { nombre: 'Peso Muerto', descripcion: 'Ejercicio compuesto para tren inferior', categoria: 'piernas', tipo: 'fuerza', equipo: ['barra'], dificultad: 'avanzado' },
      { nombre: 'Zancadas', descripcion: 'Ejercicio unilateral para piernas', categoria: 'piernas', tipo: 'fuerza', equipo: ['mancuernas'], dificultad: 'principiante' },
      
      // Hombros (brazos según schema)
      { nombre: 'Press Militar', descripcion: 'Press de hombros de pie', categoria: 'brazos', tipo: 'fuerza', equipo: ['barra'], dificultad: 'intermedio' },
      { nombre: 'Elevaciones Laterales', descripcion: 'Aislamiento de deltoides medios', categoria: 'brazos', tipo: 'fuerza', equipo: ['mancuernas'], dificultad: 'principiante' },
      { nombre: 'Elevaciones Posteriores', descripcion: 'Ejercicio para deltoides posteriores', categoria: 'brazos', tipo: 'fuerza', equipo: ['mancuernas'], dificultad: 'principiante' },
      
      // Brazos
      { nombre: 'Curl de Bíceps', descripcion: 'Ejercicio de aislamiento para bíceps', categoria: 'brazos', tipo: 'fuerza', equipo: ['mancuernas'], dificultad: 'principiante' },
      { nombre: 'Extensiones de Tríceps', descripcion: 'Ejercicio para tríceps', categoria: 'brazos', tipo: 'fuerza', equipo: ['mancuernas'], dificultad: 'principiante' },
      { nombre: 'Fondos', descripcion: 'Ejercicio de peso corporal para tríceps', categoria: 'brazos', tipo: 'fuerza', equipo: [], dificultad: 'intermedio' }
    ];
    
    for (const ejercicio of ejercicios) {
      try {
        await client.query(`
          INSERT INTO ejercicios (nombre, descripcion, categoria, tipo_ejercicio, equipo_necesario, nivel_dificultad, creado_por)
          VALUES ($1, $2, $3, $4, $5, $6, 999)
        `, [ejercicio.nombre, ejercicio.descripcion, ejercicio.categoria, ejercicio.tipo, JSON.stringify(ejercicio.equipo), ejercicio.dificultad]);
      } catch (err) {
        if (err.code !== '23505') { // Ignore unique constraint errors
          throw err;
        }
      }
    }
    
    console.log(`✅ ${ejercicios.length} ejercicios creados`);
    
    // 3. Crear rutina de prueba
    console.log('📋 Creando rutina de prueba...');
    
    let rutinaResult;
    try {
      rutinaResult = await client.query(`
        INSERT INTO rutinas (
          nombre, descripcion, nivel_dificultad, duracion_dias, dias_por_semana, 
          tiempo_estimado, objetivo, creado_por
        )
        VALUES (
          'Rutina Completa de Fuerza', 
          'Rutina diseñada para desarrollar fuerza general y masa muscular en todo el cuerpo',
          'intermedio', 
          15, 
          4, 
          60, 
          'fuerza', 
          999
        )
        RETURNING id
      `);
    } catch (err) {
      if (err.code === '23505') {
        rutinaResult = await client.query(`
          SELECT id FROM rutinas WHERE nombre = 'Rutina Completa de Fuerza'
        `);
      } else {
        throw err;
      }
    }
    
    const rutinaId = rutinaResult.rows[0].id;
    console.log(`✅ Rutina creada con ID: ${rutinaId}`);
    
    // 4. Obtener IDs de ejercicios y agregar a la rutina
    console.log('🔗 Agregando ejercicios a la rutina...');
    
    const ejerciciosResult = await client.query(`
      SELECT id, nombre FROM ejercicios 
      WHERE nombre IN ('Press de Banca', 'Sentadillas', 'Dominadas', 'Press Militar', 'Peso Muerto', 'Remo con Barra', 'Curl de Bíceps')
    `);
    
    const ejerciciosRutina = [
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Press de Banca')?.id, series: 4, repeticiones: '8-10', peso: '60-80', descanso: 120, orden: 1, dia: 1 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Sentadillas')?.id, series: 4, repeticiones: '10-12', peso: '70-90', descanso: 180, orden: 2, dia: 1 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Dominadas')?.id, series: 3, repeticiones: '6-8', peso: 'corporal', descanso: 120, orden: 1, dia: 2 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Press Militar')?.id, series: 3, repeticiones: '8-10', peso: '40-50', descanso: 90, orden: 2, dia: 2 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Peso Muerto')?.id, series: 3, repeticiones: '6-8', peso: '80-100', descanso: 180, orden: 1, dia: 3 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Remo con Barra')?.id, series: 4, repeticiones: '8-10', peso: '50-70', descanso: 120, orden: 2, dia: 3 },
      { ejercicioId: ejerciciosResult.rows.find(e => e.nombre === 'Curl de Bíceps')?.id, series: 3, repeticiones: '10-12', peso: '15-20', descanso: 60, orden: 3, dia: 3 }
    ];
    
    for (const ej of ejerciciosRutina) {
      if (ej.ejercicioId) {
        try {
          await client.query(`
            INSERT INTO rutina_ejercicios (
              rutina_id, ejercicio_id, series, repeticiones, peso, 
              descanso, orden, dia, notas
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          `, [rutinaId, ej.ejercicioId, ej.series, ej.repeticiones, ej.peso, ej.descanso, ej.orden, ej.dia, 'Mantén buena forma']);
        } catch (err) {
          if (err.code !== '23505') throw err;
        }
      }
    }
    
    console.log('✅ Ejercicios agregados a la rutina');
    
    // 5. Crear dieta de prueba
    console.log('🍎 Creando dieta de prueba...');
    
    const comidasArray = [
      { tipo: 'desayuno', nombre: 'Avena con frutas y huevos', calorias: 650, proteinas: 25, carbohidratos: 80, grasas: 15, ingredientes: ['avena', 'plátano', 'huevos', 'tostadas integrales'], instrucciones: 'Preparar avena con frutas y acompañar con huevos revueltos', dia: 1 },
      { tipo: 'almuerzo', nombre: 'Pechuga con arroz y verduras', calorias: 850, proteinas: 45, carbohidratos: 90, grasas: 20, ingredientes: ['pechuga de pollo', 'arroz integral', 'verduras mixtas'], instrucciones: 'Cocinar pechuga a la plancha con arroz y verduras salteadas', dia: 1 },
      { tipo: 'merienda', nombre: 'Batido de proteína', calorias: 300, proteinas: 30, carbohidratos: 20, grasas: 5, ingredientes: ['proteína whey', 'plátano', 'leche'], instrucciones: 'Mezclar todos los ingredientes en batidora', dia: 1 },
      { tipo: 'cena', nombre: 'Salmón con quinoa', calorias: 600, proteinas: 35, carbohidratos: 45, grasas: 25, ingredientes: ['salmón', 'quinoa', 'ensalada'], instrucciones: 'Salmón a la plancha con quinoa y ensalada fresca', dia: 1 }
    ];
    
    let dietaResult;
    try {
      dietaResult = await client.query(`
        INSERT INTO dietas (
          nombre, descripcion, objetivo_calorias_diarias, duracion_dias, 
          creado_por, comidas
        )
        VALUES (
          'Dieta de Volumen Limpio',
          'Plan nutricional diseñado para ganar masa muscular de forma saludable',
          2800,
          15,
          999,
          $1
        )
        RETURNING id
      `, [JSON.stringify(comidasArray)]);
    } catch (err) {
      if (err.code === '23505') {
        dietaResult = await client.query(`
          SELECT id FROM dietas WHERE nombre = 'Dieta de Volumen Limpio'
        `);
      } else {
        throw err;
      }
    }
    
    const dietaId = dietaResult.rows[0].id;
    console.log(`✅ Dieta creada con ID: ${dietaId}`);
    
    console.log('✅ Dieta incluye comidas en formato JSON');
    
    // 7. Obtener ID de César
    const cesarResult = await client.query(`
      SELECT id FROM users WHERE email = 'cesar@example.com'
    `);
    
    if (cesarResult.rows.length === 0) {
      console.log('❌ Usuario César no encontrado');
      return;
    }
    
    const cesarId = cesarResult.rows[0].id;
    console.log(`👤 Usuario César encontrado con ID: ${cesarId}`);
    
    // 8. Asignar rutina a César (duración 15 días)
    console.log('📅 Asignando rutina a César...');
    
    const fechaInicio = new Date();
    const fechaFin = new Date();
    fechaFin.setDate(fechaInicio.getDate() + 15);
    
    try {
      await client.query(`
        INSERT INTO rutina_asignada (
          rutina_id, usuario_id, entrenador_id, fecha_inicio, fecha_fin, activa
        )
        VALUES ($1, $2, 999, $3, $4, true)
      `, [rutinaId, cesarId, fechaInicio, fechaFin]);
    } catch (err) {
      if (err.code !== '23505') throw err;
    }
    
    console.log('✅ Rutina asignada a César por 15 días');
    
    // 9. Asignar dieta a César (duración 15 días)
    console.log('🥗 Asignando dieta a César...');
    
    try {
      await client.query(`
        INSERT INTO dieta_asignada (
          dieta_id, usuario_id, entrenador_id, fecha_inicio, fecha_fin, activa
        )
        VALUES ($1, $2, 999, $3, $4, true)
      `, [dietaId, cesarId, fechaInicio, fechaFin]);
    } catch (err) {
      if (err.code !== '23505') throw err;
    }
    
    console.log('✅ Dieta asignada a César por 15 días');
    
    // 10. Crear historial de progreso (4 entradas cada 15 días)
    console.log('📊 Creando historial de progreso...');
    
    const progressDates = [];
    for (let i = 3; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - (i * 15));
      progressDates.push(date);
    }
    
    const progressData = [
      { peso: '75.5', porcentajeGrasa: '18.0', masaMuscular: '58.2', notas: 'Inicio del programa. Buena motivación.' },
      { peso: '76.2', porcentajeGrasa: '17.5', masaMuscular: '59.1', notas: 'Primeras dos semanas. Notando mejoras en fuerza.' },
      { peso: '77.0', porcentajeGrasa: '17.0', masaMuscular: '60.5', notas: 'Un mes de entrenamiento. Ganando masa muscular consistentemente.' },
      { peso: '77.8', porcentajeGrasa: '16.5', masaMuscular: '61.8', notas: 'Excelente progreso. Aumentando cargas en todos los ejercicios.' }
    ];
    
    for (let i = 0; i < progressDates.length; i++) {
      const progress = progressData[i];
      const medidas = {
        pecho: (98 + i * 0.5).toString(),
        cintura: (82 - i * 0.3).toString(),
        cadera: (95 + i * 0.2).toString(),
        brazo: (35 + i * 0.3).toString(),
        muslo: (55 + i * 0.4).toString()
      };
      
      try {
        await client.query(`
          INSERT INTO progreso (
            usuario_id, fecha, peso, porcentaje_grasa, masa_muscular, 
            medidas, notas, fotos
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          cesarId, 
          progressDates[i], 
          progress.peso, 
          progress.porcentajeGrasa, 
          progress.masaMuscular,
          JSON.stringify(medidas),
          progress.notas,
          JSON.stringify([])
        ]);
      } catch (err) {
        if (err.code !== '23505') throw err;
      }
    }
    
    console.log(`✅ ${progressData.length} entradas de progreso creadas`);
    
    console.log('\n🎉 ¡Datos de prueba creados exitosamente!');
    console.log('\n📋 Resumen:');
    console.log(`- Contraseña de César actualizada: Admin123`);
    console.log(`- ${ejercicios.length} ejercicios creados`);
    console.log(`- 1 rutina completa con ${ejerciciosRutina.length} ejercicios`);
    console.log(`- 1 dieta con comidas en formato JSON`);
    console.log(`- Rutina y dieta asignadas a César por 15 días`);
    console.log(`- ${progressData.length} entradas de historial de progreso`);
    
  } catch (error) {
    console.error('❌ Error creando datos de prueba:', error);
    throw error;
  } finally {
    client.release();
  }
}

createTestData().catch(console.error);