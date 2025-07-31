#!/bin/bash

echo "🏋️  Preparando NextLevel Fitness para aaPanel..."

# Crear directorios si no existen
mkdir -p uploads/exercises/images
mkdir -p uploads/exercises/videos  
mkdir -p uploads/progress
mkdir -p uploads/messages
mkdir -p uploads/audio

# Asegurar que el build está actualizado
echo "Construyendo proyecto..."
npm run build

# Crear el ZIP para subir (excluyendo archivos innecesarios)
echo "Creando archivo ZIP para aaPanel..."
zip -r nextlevel-fitness-aapanel.zip . \
  -x "node_modules/*" \
  -x ".git/*" \
  -x "*.log" \
  -x ".replit*" \
  -x "vite.config.ts.timestamp*"

echo "✅ Archivo nextlevel-fitness-aapanel.zip creado"
echo ""
echo "📋 SIGUIENTE PASO:"
echo "1. Descarga el archivo 'nextlevel-fitness-aapanel.zip'"
echo "2. Sigue las instrucciones en INSTRUCCIONES-SUBIDA.md"
echo "3. Sube el ZIP a tu servidor aaPanel"
echo ""
echo "🎉 ¡Tu proyecto está listo para aaPanel!"