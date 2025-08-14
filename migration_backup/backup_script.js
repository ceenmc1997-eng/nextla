#!/usr/bin/env node

/**
 * SCRIPT DE BACKUP COMPLETO - NEXTLEVEL FITNESS
 * Genera backup completo de datos para migración segura
 * Ejecutar con: node backup_script.js
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 INICIANDO BACKUP COMPLETO DE NEXTLEVEL FITNESS');
console.log('='.repeat(60));

// 1. Backup de archivos de configuración críticos
const configFiles = [
  'package.json',
  'package-lock.json', 
  'drizzle.config.ts',
  'tsconfig.json',
  'tailwind.config.ts',
  'vite.config.ts',
  'postcss.config.js',
  'components.json',
  '.env',
  'replit.md',
  'COMPLETE_DATABASE_BACKUP_DOCUMENTATION.md'
];

console.log('📁 Respaldando archivos de configuración...');
configFiles.forEach(file => {
  if (fs.existsSync(file)) {
    try {
      fs.copyFileSync(file, `migration_backup/${file}`);
      console.log(`✅ ${file}`);
    } catch (error) {
      console.log(`❌ Error copiando ${file}: ${error.message}`);
    }
  } else {
    console.log(`⚠️  ${file} no existe`);
  }
});

// 2. Backup de estructura de directorios importantes
const directories = [
  'client/src/components',
  'client/src/pages', 
  'client/src/lib',
  'server',
  'shared',
  'uploads'
];

console.log('\n📂 Respaldando estructura de código...');

function copyDirectory(src, dest) {
  if (!fs.existsSync(src)) {
    console.log(`⚠️  Directorio ${src} no existe`);
    return;
  }
  
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const items = fs.readdirSync(src);
  
  items.forEach(item => {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);
    
    if (fs.statSync(srcPath).isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  });
}

directories.forEach(dir => {
  try {
    copyDirectory(dir, `migration_backup/${dir}`);
    console.log(`✅ ${dir}/`);
  } catch (error) {
    console.log(`❌ Error copiando ${dir}: ${error.message}`);
  }
});

// 3. Crear script de restauración
const restoreScript = `#!/usr/bin/env node

/**
 * SCRIPT DE RESTAURACIÓN - NEXTLEVEL FITNESS
 * Restaura la aplicación desde el backup
 */

const fs = require('fs');
const { execSync } = require('child_process');

console.log('🔄 INICIANDO RESTAURACIÓN DE NEXTLEVEL FITNESS');
console.log('='.repeat(60));

// 1. Restaurar archivos de configuración
const configFiles = ${JSON.stringify(configFiles, null, 2)};

console.log('📁 Restaurando archivos de configuración...');
configFiles.forEach(file => {
  if (fs.existsSync(\`migration_backup/\${file}\`)) {
    try {
      fs.copyFileSync(\`migration_backup/\${file}\`, file);
      console.log(\`✅ \${file}\`);
    } catch (error) {
      console.log(\`❌ Error restaurando \${file}: \${error.message}\`);
    }
  }
});

// 2. Instalar dependencias
console.log('\\n📦 Instalando dependencias...');
try {
  execSync('npm install', { stdio: 'inherit' });
  console.log('✅ Dependencias instaladas');
} catch (error) {
  console.log('❌ Error instalando dependencias:', error.message);
}

// 3. Instrucciones finales
console.log('\\n🎯 PASOS FINALES MANUALES:');
console.log('1. Configurar variables de entorno (.env)');
console.log('2. Restaurar base de datos: psql $DATABASE_URL < backup.sql');
console.log('3. Ejecutar: npm run db:push');
console.log('4. Configurar webhooks de Stripe en nueva URL');
console.log('5. Probar funcionalidades críticas');
console.log('\\n✅ RESTAURACIÓN COMPLETADA');
`;

fs.writeFileSync('migration_backup/restore_script.js', restoreScript);

// 4. Crear checklist de migración
const checklist = `# ✅ CHECKLIST DE MIGRACIÓN - NEXTLEVEL FITNESS

## Pre-migración
- [ ] Backup de base de datos creado
- [ ] Archivos de código respaldados 
- [ ] Variables de entorno documentadas
- [ ] Webhooks de Stripe pausados temporalmente
- [ ] Usuarios notificados del mantenimiento

## Durante la migración
- [ ] Nueva cuenta Replit creada
- [ ] Proyecto importado/clonado
- [ ] Variables de entorno configuradas
- [ ] Base de datos PostgreSQL creada
- [ ] Backup de DB restaurado
- [ ] Archivos uploads restaurados

## Post-migración  
- [ ] npm install ejecutado
- [ ] npm run db:push ejecutado
- [ ] Aplicación iniciando correctamente
- [ ] Login de usuarios funcionando
- [ ] Ejercicios con multimedia cargando
- [ ] Sistema de chat operativo
- [ ] Pagos Stripe funcionando
- [ ] Webhooks de Stripe configurados
- [ ] URLs actualizadas en Stripe dashboard

## Validación final
- [ ] Entrenador puede crear ejercicios
- [ ] Usuarios pueden ver rutinas asignadas
- [ ] Chat en tiempo real funciona
- [ ] Pagos de prueba exitosos
- [ ] Notificaciones funcionando
- [ ] Mobile responsive

## Datos críticos verificados
- [ ] Usuario: entrenador@nextlevelfitnessjl.com (Jose Luis)
- [ ] Usuario: valeria.martinq@gmail.com (Valeria - membresía pagada)
- [ ] Usuario: marcelahg29@gmail.com (Marcela - pendiente)
- [ ] 34 ejercicios activos cargados
- [ ] Rutina M1 con 23 ejercicios disponible
- [ ] Archivos multimedia funcionando
`;

fs.writeFileSync('migration_backup/MIGRATION_CHECKLIST.md', checklist);

// 5. Crear archivo de variables de entorno template
const envTemplate = `# VARIABLES DE ENTORNO - NEXTLEVEL FITNESS
# Configurar estas variables en la nueva instalación

# Base de datos PostgreSQL
DATABASE_URL=postgresql://usuario:password@host:puerto/database

# Stripe (usar claves de producción)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Seguridad
SESSION_SECRET=tu_session_secret_aqui

# Entorno
NODE_ENV=production

# Puerto (Replit lo asigna automáticamente)
PORT=5000
`;

fs.writeFileSync('migration_backup/.env.template', envTemplate);

console.log('\n🎯 BACKUP COMPLETADO EXITOSAMENTE');
console.log('='.repeat(60));
console.log('Archivos generados en migration_backup/:');
console.log('- Archivos de configuración');
console.log('- Código fuente completo');
console.log('- restore_script.js (script de restauración)');
console.log('- MIGRATION_CHECKLIST.md (checklist paso a paso)');
console.log('- .env.template (template de variables de entorno)');
console.log('\n⚠️  IMPORTANTE: También ejecutar backup de base de datos:');
console.log('pg_dump $DATABASE_URL > migration_backup/database_backup.sql');