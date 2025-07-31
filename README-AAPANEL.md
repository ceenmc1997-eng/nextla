# 🏋️ NextLevel Fitness - Guía de Instalación en aaPanel

## 📋 Requisitos Previos

- **aaPanel** instalado en tu servidor
- **Node.js 18.x o superior** (instalar desde App Store de aaPanel)
- **PostgreSQL** (instalar desde App Store de aaPanel)
- **Acceso SSH** al servidor

## 🚀 Instalación Paso a Paso

### 1. Preparación del Servidor

1. **Instalar Node.js en aaPanel:**
   - Ve a **App Store** → **Node.js**
   - Instala la versión 18.x o superior

2. **Instalar PostgreSQL:**
   - Ve a **App Store** → **PostgreSQL**
   - Configura una nueva base de datos para el proyecto

### 2. Subir Archivos del Proyecto

1. **Comprimir el proyecto:**
   ```bash
   # En tu máquina local
   zip -r nextlevel-fitness.zip . -x "node_modules/*" ".git/*"
   ```

2. **Subir a aaPanel:**
   - Ve a **Archivos** en aaPanel
   - Sube el archivo zip a tu directorio web
   - Extrae los archivos

### 3. Configuración de Sitio Web

1. **Crear sitio Node.js:**
   - Ve a **Sitios Web** → **Node.js**
   - Clic en **Agregar sitio**
   - Configurar:
     - **Dominio:** tu-dominio.com
     - **Versión Node.js:** 18.x
     - **Puerto:** 5000
     - **Directorio:** /www/wwwroot/tu-dominio.com
     - **Comando de inicio:** `npm run start`

### 4. Configuración de Base de Datos

1. **Crear base de datos PostgreSQL:**
   ```sql
   CREATE DATABASE nextlevelfitness;
   CREATE USER nextlevel_user WITH PASSWORD 'tu_password_seguro';
   GRANT ALL PRIVILEGES ON DATABASE nextlevelfitness TO nextlevel_user;
   ```

2. **Configurar variables de entorno:**
   - Edita el archivo `.env` en el directorio del proyecto:
   ```env
   DATABASE_URL=postgresql://nextlevel_user:tu_password_seguro@localhost:5432/nextlevelfitness
   NODE_ENV=production
   PORT=5000
   SESSION_SECRET=tu_session_secret_muy_seguro
   STRIPE_PUBLISHABLE_KEY=pk_live_tu_clave_publica
   STRIPE_SECRET_KEY=sk_live_tu_clave_secreta
   ```

### 5. Ejecutar Script de Instalación

```bash
# Conectar por SSH al servidor
ssh root@tu-servidor

# Navegar al directorio del proyecto
cd /www/wwwroot/tu-dominio.com

# Hacer ejecutable el script
chmod +x install-aapanel.sh

# Ejecutar instalación
./install-aapanel.sh
```

### 6. Configuración de Proxy Inverso

1. **En aaPanel, ir a Sitios Web → tu-dominio.com → Configuración**
2. **Habilitar Proxy Inverso:**
   - Proxy URL: `http://127.0.0.1:5000`
   - Habilitar WebSocket: SÍ

### 7. Configuración de SSL (Opcional pero Recomendado)

1. **En aaPanel, ir a SSL**
2. **Configurar Let's Encrypt o subir certificado propio**

## 🔧 Configuración de Permisos

```bash
# Asegurar permisos correctos para uploads
chown -R www:www /www/wwwroot/tu-dominio.com/uploads
chmod -R 755 /www/wwwroot/tu-dominio.com/uploads
```

## 📂 Estructura de Archivos Importantes

```
proyecto/
├── dist/                  # Archivos compilados
├── uploads/              # Archivos subidos por usuarios
│   ├── exercises/
│   ├── progress/
│   └── messages/
├── .env                  # Variables de entorno
├── package.json          # Dependencias
└── install-aapanel.sh    # Script de instalación
```

## 🎯 Comandos Útiles

### Iniciar la aplicación:
```bash
npm run start
```

### Reconstruir después de cambios:
```bash
npm run build
npm run start
```

### Ver logs en tiempo real:
```bash
# En aaPanel, ir a Node.js → tu-sitio → Logs
```

### Reiniciar la aplicación:
```bash
# En aaPanel, ir a Node.js → tu-sitio → Reiniciar
```

## 🔍 Solución de Problemas

### Error: Puerto ya en uso
```bash
# Verificar qué procesos usan el puerto 5000
lsof -i :5000
# Terminar proceso si es necesario
kill -9 PID
```

### Error: Base de datos no conecta
- Verificar que PostgreSQL esté ejecutándose
- Confirmar credenciales en `.env`
- Verificar que la base de datos existe

### Error: Archivos no se suben
```bash
# Verificar permisos del directorio uploads
ls -la uploads/
# Corregir permisos si es necesario
chown -R www:www uploads/
chmod -R 755 uploads/
```

### Error: Módulos no encontrados
```bash
# Reinstalar dependencias
rm -rf node_modules/
npm install
npm run build
```

## 🌟 Funcionalidades Principales

- **Sistema de autenticación** con roles (entrenador/usuario)
- **Gestión de ejercicios** con multimedia
- **Creación de rutinas** personalizadas
- **Planes de nutrición** detallados
- **Chat en tiempo real** entre entrenador y cliente
- **Seguimiento de progreso** con fotos y métricas
- **Integración con Stripe** para pagos

## 📞 Soporte

Si encuentras problemas durante la instalación:

1. Verifica los logs en aaPanel
2. Confirma que todas las dependencias estén instaladas
3. Revisa la configuración de variables de entorno
4. Asegúrate de que PostgreSQL esté funcionando

## 🔐 Seguridad

- **Cambia todas las contraseñas por defecto**
- **Usa HTTPS en producción**
- **Mantén las dependencias actualizadas**
- **Configura firewall apropiadamente**
- **Realiza backups regulares de la base de datos**

---

¡Tu aplicación NextLevel Fitness estará lista para usar en aaPanel! 🎉