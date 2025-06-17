
const sqlite3 = require('sqlite3').verbose();

// Conectar a la base de datos
const db = new sqlite3.Database('./database.db');

// Ejercicio de prueba completo
const testExercise = {
  nombre: 'Press de Banca con Mancuernas',
  descripcion: 'Ejercicio fundamental para el desarrollo del pecho, ideal para principiantes e intermedios',
  categoria: 'pecho',
  tipoEjercicio: 'fuerza',
  equipoNecesario: JSON.stringify(['mancuernas', 'banco']),
  instrucciones: `1. Acuéstate en un banco plano con una mancuerna en cada mano
2. Mantén los pies firmemente plantados en el suelo
3. Posiciona las mancuernas a la altura del pecho con los brazos extendidos
4. Baja las mancuernas de forma controlada hasta que sientas un estiramiento en el pecho
5. Empuja las mancuernas hacia arriba hasta la posición inicial
6. Mantén los codos ligeramente flexionados durante todo el movimiento
7. Exhala al subir e inhala al bajar`,
  musculosPrimarios: JSON.stringify(['pectoral mayor', 'pectoral menor']),
  musculosSecundarios: JSON.stringify(['deltoides anterior', 'tríceps']),
  nivelDificultad: 'intermedio',
  videoUrl: null,
  imagenUrl: null,
  creadoPor: 999, // ID del entrenador
  activo: true
};

// Insertar el ejercicio
db.run(`
  INSERT INTO ejercicios (
    nombre, descripcion, categoria, tipoEjercicio, equipoNecesario,
    instrucciones, musculosPrimarios, musculosSecundarios, nivelDificultad,
    videoUrl, imagenUrl, creadoPor, activo, createdAt
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
`, [
  testExercise.nombre,
  testExercise.descripcion,
  testExercise.categoria,
  testExercise.tipoEjercicio,
  testExercise.equipoNecesario,
  testExercise.instrucciones,
  testExercise.musculosPrimarios,
  testExercise.musculosSecundarios,
  testExercise.nivelDificultad,
  testExercise.videoUrl,
  testExercise.imagenUrl,
  testExercise.creadoPor,
  testExercise.activo
], function(err) {
  if (err) {
    console.error('Error al crear ejercicio de prueba:', err);
  } else {
    console.log('✅ Ejercicio de prueba creado exitosamente con ID:', this.lastID);
    
    // Crear algunos ejercicios adicionales para tener más variedad
    const additionalExercises = [
      {
        nombre: 'Sentadillas con Peso Corporal',
        descripcion: 'Ejercicio básico para fortalecer piernas y glúteos',
        categoria: 'cuadriceps',
        tipoEjercicio: 'fuerza',
        nivelDificultad: 'principiante',
        instrucciones: 'Colócate de pie con los pies separados al ancho de los hombros. Baja como si fueras a sentarte en una silla invisible, manteniendo la espalda recta. Regresa a la posición inicial.'
      },
      {
        nombre: 'Plancha Abdominal',
        descripcion: 'Ejercicio isométrico para fortalecer el core',
        categoria: 'core',
        tipoEjercicio: 'fuerza',
        nivelDificultad: 'principiante',
        instrucciones: 'Mantén la posición de flexión con los antebrazos apoyados en el suelo. Mantén el cuerpo en línea recta desde la cabeza hasta los talones.'
      },
      {
        nombre: 'Burpees',
        descripcion: 'Ejercicio cardiovascular de alta intensidad',
        categoria: 'cardio',
        tipoEjercicio: 'cardio',
        nivelDificultad: 'avanzado',
        instrucciones: 'Desde posición de pie, baja a cuclillas, salta hacia atrás a posición de plancha, haz una flexión, salta hacia adelante y salta hacia arriba con los brazos extendidos.'
      }
    ];
    
    // Insertar ejercicios adicionales
    additionalExercises.forEach((exercise, index) => {
      setTimeout(() => {
        db.run(`
          INSERT INTO ejercicios (
            nombre, descripcion, categoria, tipoEjercicio, equipoNecesario,
            instrucciones, musculosPrimarios, musculosSecundarios, nivelDificultad,
            videoUrl, imagenUrl, creadoPor, activo, createdAt
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `, [
          exercise.nombre,
          exercise.descripcion,
          exercise.categoria,
          exercise.tipoEjercicio,
          JSON.stringify([]),
          exercise.instrucciones,
          JSON.stringify([]),
          JSON.stringify([]),
          exercise.nivelDificultad,
          null,
          null,
          999,
          true
        ], function(err) {
          if (err) {
            console.error(`Error al crear ejercicio ${exercise.nombre}:`, err);
          } else {
            console.log(`✅ Ejercicio "${exercise.nombre}" creado con ID:`, this.lastID);
          }
          
          // Cerrar la base de datos después del último ejercicio
          if (index === additionalExercises.length - 1) {
            db.close((err) => {
              if (err) {
                console.error('Error al cerrar la base de datos:', err);
              } else {
                console.log('📦 Base de datos cerrada correctamente');
                console.log('🎯 Ejercicios de prueba creados. Ahora puedes probar el diseño con más contenido.');
              }
            });
          }
        });
      }, index * 100); // Pequeño delay entre inserciones
    });
  }
});
