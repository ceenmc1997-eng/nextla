#!/usr/bin/env node

import pkg from 'pg';
const { Client } = pkg;

const client = new Client({
  connectionString: 'postgresql://neondb_owner:npg_MBh6qejI5EXi@ep-dark-queen-ae1t1v7x.c-2.us-east-2.aws.neon.tech/neondb?sslmode=require'
});

async function checkSchema() {
  try {
    await client.connect();
    console.log('🔌 Conectado a la base de datos de producción');

    // Verificar estructura de tabla rutinas
    const rutinasSchema = await client.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'rutinas' 
      ORDER BY ordinal_position
    `);

    console.log('\n📋 Estructura de la tabla "rutinas":');
    rutinasSchema.rows.forEach(col => {
      console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'})`);
    });

    // Verificar datos existentes
    const counts = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM ejercicios WHERE creado_por = 2) as ejercicios,
        (SELECT COUNT(*) FROM dietas WHERE creado_por = 2) as dietas,
        (SELECT COUNT(*) FROM rutinas WHERE creado_por = 2) as rutinas
    `);

    console.log('\n📊 Datos importados:');
    console.log(`   ✅ Ejercicios: ${counts.rows[0].ejercicios}`);
    console.log(`   ✅ Dietas: ${counts.rows[0].dietas}`);
    console.log(`   ⏳ Rutinas: ${counts.rows[0].rutinas}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await client.end();
  }
}

checkSchema();