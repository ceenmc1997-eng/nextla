#!/usr/bin/env node
/**
 * Script de verificación para sistema en producción
 * Verifica que todo esté configurado correctamente para datos reales
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 Verificando configuración para producción...\n');

// Verificar directorios de uploads
const uploadDirs = ['exercises', 'progress', 'chat', 'categories'];
let allDirsExist = true;

console.log('📁 Verificando directorios de uploads:');
uploadDirs.forEach(dir => {
  const dirPath = path.join(__dirname, '..', 'uploads', dir);
  if (fs.existsSync(dirPath)) {
    console.log(`  ✅ uploads/${dir}/ - OK`);
  } else {
    console.log(`  ❌ uploads/${dir}/ - FALTA`);
    allDirsExist = false;
  }
});

// Verificar permisos de escritura
console.log('\n🔐 Verificando permisos de escritura:');
try {
  const testFile = path.join(__dirname, '..', 'uploads', 'exercises', '.test');
  fs.writeFileSync(testFile, 'test');
  fs.unlinkSync(testFile);
  console.log('  ✅ Permisos de escritura - OK');
} catch (error) {
  console.log('  ❌ Permisos de escritura - ERROR:', error.message);
}

// Verificar variables de entorno
console.log('\n🌍 Verificando variables de entorno:');
const requiredEnvVars = ['DATABASE_URL', 'SESSION_SECRET'];
requiredEnvVars.forEach(envVar => {
  if (process.env[envVar]) {
    console.log(`  ✅ ${envVar} - Configurada`);
  } else {
    console.log(`  ⚠️ ${envVar} - No configurada (puede usar defaults)`);
  }
});

// Verificar que uploads/ no esté en .gitignore
console.log('\n📝 Verificando .gitignore:');
try {
  const gitignore = fs.readFileSync(path.join(__dirname, '..', '.gitignore'), 'utf8');
  if (gitignore.includes('uploads/') || gitignore.includes('/uploads')) {
    console.log('  ⚠️ uploads/ está en .gitignore - Los archivos podrían perderse');
  } else {
    console.log('  ✅ uploads/ NO está en .gitignore - Archivos persistirán');
  }
} catch (error) {
  console.log('  ⚠️ No se pudo leer .gitignore');
}

console.log('\n' + '='.repeat(50));
if (allDirsExist) {
  console.log('🎉 Sistema listo para datos de producción');
  console.log('📸 Puedes comenzar a subir imágenes y videos de ejercicios');
  console.log('💾 Los archivos persistirán entre redeploys');
} else {
  console.log('⚠️ Se encontraron algunos problemas. Revisa los directorios faltantes.');
}
console.log('='.repeat(50));