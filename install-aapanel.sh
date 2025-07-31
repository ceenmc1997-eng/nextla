#!/bin/bash

echo "================================================"
echo "🏋️  NextLevel Fitness - Instalación en aaPanel"
echo "================================================"

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Función para logs
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar que estamos en el directorio correcto
if [ ! -f "package.json" ]; then
    log_error "No se encontró package.json. Asegúrate de estar en el directorio del proyecto."
    exit 1
fi

log_info "Verificando versión de Node.js..."
node_version=$(node -v)
if [ $? -eq 0 ]; then
    log_info "Node.js detectado: $node_version"
else
    log_error "Node.js no está instalado. Instálalo desde aaPanel > App Store > Node.js"
    exit 1
fi

log_info "Verificando versión de npm..."
npm_version=$(npm -v)
if [ $? -eq 0 ]; then
    log_info "npm detectado: $npm_version"
else
    log_error "npm no está disponible."
    exit 1
fi

# Instalar dependencias
log_info "Instalando dependencias del proyecto..."
npm install

if [ $? -eq 0 ]; then
    log_info "✅ Dependencias instaladas correctamente"
else
    log_error "❌ Error al instalar dependencias"
    exit 1
fi

# Construir el proyecto
log_info "Construyendo el proyecto para producción..."
npm run build

if [ $? -eq 0 ]; then
    log_info "✅ Proyecto construido correctamente"
else
    log_error "❌ Error al construir el proyecto"
    exit 1
fi

# Crear directorio de uploads si no existe
log_info "Creando directorios necesarios..."
mkdir -p uploads/exercises/images
mkdir -p uploads/exercises/videos
mkdir -p uploads/progress
mkdir -p uploads/messages
mkdir -p uploads/audio

log_info "✅ Directorios de uploads creados"

# Verificar variables de entorno
log_info "Verificando configuración de variables de entorno..."

if [ -f ".env" ]; then
    log_info "✅ Archivo .env encontrado"
    
    # Verificar variables críticas
    if grep -q "DATABASE_URL" .env; then
        log_info "✅ DATABASE_URL configurada"
    else
        log_warning "⚠️  DATABASE_URL no encontrada en .env"
        echo "DATABASE_URL=postgresql://usuario:password@localhost:5432/nextlevelfitness" >> .env
        log_info "➕ Variable DATABASE_URL añadida al .env (actualiza con tus datos)"
    fi
    
    if grep -q "SESSION_SECRET" .env; then
        log_info "✅ SESSION_SECRET configurada"
    else
        log_warning "⚠️  SESSION_SECRET no encontrada en .env"
        echo "SESSION_SECRET=$(openssl rand -base64 32)" >> .env
        log_info "➕ SESSION_SECRET generada automáticamente"
    fi
    
    if grep -q "PORT" .env; then
        log_info "✅ PORT configurado"
    else
        log_warning "⚠️  PORT no encontrado en .env"
        echo "PORT=5000" >> .env
        log_info "➕ PORT=5000 añadido al .env"
    fi
else
    log_warning "⚠️  No se encontró archivo .env, creando uno básico..."
    cat > .env << EOF
# Configuración de Base de Datos
DATABASE_URL=postgresql://usuario:password@localhost:5432/nextlevelfitness

# Configuración del Servidor
PORT=5000
NODE_ENV=production

# Configuración de Sesiones
SESSION_SECRET=$(openssl rand -base64 32)

# Configuración de Stripe (Actualizar con tus claves)
STRIPE_PUBLISHABLE_KEY=pk_live_tu_clave_publica
STRIPE_SECRET_KEY=sk_live_tu_clave_secreta
EOF
    log_info "✅ Archivo .env creado con configuración básica"
fi

# Información de configuración de aaPanel
echo ""
echo "================================================"
echo "📋 CONFIGURACIÓN PARA aaPanel"
echo "================================================"

echo ""
log_info "1. CONFIGURACIÓN DE SITIO NODE.JS:"
echo "   • Versión Node.js: 18.x o superior"
echo "   • Puerto: 5000"
echo "   • Comando de inicio: npm run start"
echo "   • Directorio del proyecto: $(pwd)"

echo ""
log_info "2. CONFIGURACIÓN DE BASE DE DATOS:"
echo "   • Crear base de datos PostgreSQL en aaPanel"
echo "   • Actualizar DATABASE_URL en .env con:"
echo "     postgresql://usuario:password@localhost:5432/nombre_bd"

echo ""
log_info "3. CONFIGURACIÓN DE PROXY INVERSO:"
echo "   • Configurar proxy desde puerto 80/443 hacia puerto 5000"
echo "   • Habilitar WebSocket si es necesario"

echo ""
log_info "4. PERMISOS DE ARCHIVOS:"
echo "   • Directorio uploads/ debe tener permisos de escritura"
echo "   • Usuario del sitio web debe poder escribir en uploads/"

echo ""
log_info "5. VARIABLES DE ENTORNO IMPORTANTES:"
echo "   • DATABASE_URL: Conexión a PostgreSQL"
echo "   • SESSION_SECRET: Clave para sesiones"
echo "   • STRIPE_SECRET_KEY: Clave secreta de Stripe"
echo "   • NODE_ENV: production"

echo ""
echo "================================================"
echo "🚀 COMANDOS PARA EJECUTAR EN aaPanel"
echo "================================================"

echo ""
log_info "DESPUÉS DE SUBIR LOS ARCHIVOS:"
echo "1. cd /ruta/del/proyecto"
echo "2. chmod +x install-aapanel.sh"
echo "3. ./install-aapanel.sh"
echo "4. npm run start"

echo ""
log_info "PARA ACTUALIZAR LA APLICACIÓN:"
echo "1. npm run build"
echo "2. npm run start"

echo ""
echo "================================================"
echo "✅ INSTALACIÓN COMPLETADA"
echo "================================================"

log_info "El proyecto está listo para ejecutarse en aaPanel"
log_info "Asegúrate de:"
log_info "• Configurar la base de datos PostgreSQL"
log_info "• Actualizar las variables de entorno en .env"
log_info "• Configurar el proxy inverso en aaPanel"
log_info "• Ejecutar 'npm run start' para iniciar la aplicación"

echo ""
log_warning "📝 NOTAS IMPORTANTES:"
echo "• El proyecto utiliza el puerto 5000 por defecto"
echo "• Requiere PostgreSQL configurado y accesible"
echo "• Los archivos subidos se guardan en /uploads/"
echo "• Revisa los logs de aaPanel para cualquier error"

echo ""
log_info "🎉 ¡Listo para producción en aaPanel!"