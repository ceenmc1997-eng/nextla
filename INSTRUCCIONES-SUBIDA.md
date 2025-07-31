# 🚀 Cómo Subir NextLevel Fitness a aaPanel

## PASO 1: Preparar archivos en tu computadora

### 1.1 Descargar todos los archivos del proyecto
- Descarga todo el proyecto como ZIP desde Replit
- O clona el repositorio si tienes Git

### 1.2 Comprimir para subir
En tu computadora, crea un ZIP excluyendo archivos innecesarios:
```bash
# Si tienes terminal/comando:
zip -r nextlevel-fitness.zip . -x "node_modules/*" ".git/*" "*.log"

# O manualmente:
- Selecciona todos los archivos EXCEPTO node_modules y .git
- Crea un ZIP llamado "nextlevel-fitness.zip"
```

## PASO 2: Configurar aaPanel

### 2.1 Instalar Node.js
1. Ve a **aaPanel → App Store**
2. Busca **"Node.js"**
3. Instala la versión **18.x o superior**

### 2.2 Instalar PostgreSQL  
1. Ve a **aaPanel → App Store**
2. Busca **"PostgreSQL"**
3. Instálalo y configuralo

### 2.3 Crear Base de Datos
1. Ve a **aaPanel → Base de Datos → PostgreSQL**
2. Clic en **"Agregar Base de Datos"**
3. Configurar:
   - **Nombre**: nextlevelfitness
   - **Usuario**: nextlevel_user  
   - **Contraseña**: (elige una segura)

## PASO 3: Crear Sitio Web

### 3.1 Crear sitio Node.js
1. Ve a **aaPanel → Sitios Web → Node.js**
2. Clic en **"Agregar Sitio"**
3. Configurar:
   - **Dominio**: tu-dominio.com (o IP si no tienes dominio)
   - **Versión Node.js**: 18.x
   - **Puerto**: 5000
   - **Comando de inicio**: npm run start
   - **Directorio**: /www/wwwroot/tu-dominio.com

## PASO 4: Subir Archivos

### 4.1 Subir ZIP
1. Ve a **aaPanel → Archivos**
2. Navega a `/www/wwwroot/tu-dominio.com`
3. Sube el archivo `nextlevel-fitness.zip`
4. **Clic derecho → Descomprimir**

## PASO 5: Ejecutar Instalación

### 5.1 Abrir Terminal
1. En aaPanel, ve a **Terminal** o conecta por SSH
2. Navegar al directorio:
```bash
cd /www/wwwroot/tu-dominio.com
```

### 5.2 Ejecutar script de instalación
```bash
# Dar permisos al script
chmod +x install-aapanel.sh

# Ejecutar instalación automática
./install-aapanel.sh
```

## PASO 6: Configurar Variables de Entorno

### 6.1 Editar archivo .env
```bash
# Editar con nano o vi
nano .env
```

### 6.2 Configurar variables importantes:
```env
# Base de datos (usar tus datos reales)
DATABASE_URL=postgresql://nextlevel_user:tu_contraseña@localhost:5432/nextlevelfitness

# Servidor
PORT=5000
NODE_ENV=production

# Sesiones (generar clave única)
SESSION_SECRET=tu_clave_secreta_muy_larga_y_segura

# Stripe (mantener las claves actuales)
STRIPE_PUBLISHABLE_KEY=pk_live_51RgwoCG4BmjaL48xzplA5hvL6DWu8HDYA083WTrZMJ9vE2sQbILxMawyVYfgpAE4o70DXpOoMCfBOCR54NuOgB0u00R61ZsOw2
STRIPE_SECRET_KEY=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
```

## PASO 7: Iniciar la Aplicación

### 7.1 Comando de inicio
```bash
npm run start
```

### 7.2 Verificar en aaPanel
1. Ve a **aaPanel → Node.js → tu-sitio**
2. Verifica que el estado sea **"Ejecutándose"**
3. Revisa los logs si hay errores

## PASO 8: Configurar Proxy (Opcional)

### 8.1 Si quieres usar puerto 80/443
1. Ve a **aaPanel → Sitios Web → tu-dominio**
2. **Configuración → Proxy Inverso**
3. Configurar:
   - **URL objetivo**: http://127.0.0.1:5000
   - **Habilitar WebSocket**: SÍ

## PASO 9: Verificar Funcionamiento

### 9.1 Acceder a la aplicación
- Abre navegador: `http://tu-dominio.com:5000`
- O con proxy: `http://tu-dominio.com`

### 9.2 Probar funciones básicas:
- ✅ Página de inicio carga
- ✅ Login funciona
- ✅ Registro de usuarios
- ✅ Dashboard accesible

## ❗ RESOLUCIÓN DE PROBLEMAS COMUNES

### Error: Puerto ocupado
```bash
# Ver qué usa el puerto 5000
lsof -i :5000
# Terminar proceso si es necesario
kill -9 PID_DEL_PROCESO
```

### Error: Base de datos no conecta
- Verificar que PostgreSQL esté ejecutándose
- Confirmar DATABASE_URL en .env
- Verificar credenciales de la base de datos

### Error: Archivos no se suben
```bash
# Arreglar permisos
chown -R www:www /www/wwwroot/tu-dominio.com/uploads
chmod -R 755 /www/wwwroot/tu-dominio.com/uploads
```

### Error: Módulos no encontrados
```bash
# Reinstalar dependencias
rm -rf node_modules
npm install
npm run build
npm run start
```

## 🎯 USUARIO PREDETERMINADO

Una vez funcionando, puedes acceder con:
- **Email**: entrenador@nextlevelfitnessjl.com
- **Contraseña**: (la que esté configurada)

## 📞 ¿NECESITAS AYUDA?

Si tienes problemas en cualquier paso:
1. Revisa los logs en aaPanel
2. Verifica que Node.js y PostgreSQL estén funcionando  
3. Confirma que las variables de entorno estén correctas
4. Asegúrate de que los permisos de archivos sean correctos

¡Tu aplicación NextLevel Fitness estará funcionando en aaPanel! 🎉