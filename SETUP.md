# 🏋️ Gym Trainer App - Setup Instructions

Este proyecto es una aplicación completa de entrenamiento personal que incluye gestión de rutinas, dietas, clientes y pagos.

## 📋 Requisitos Previos

### 1. Base de Datos PostgreSQL
Necesitas una base de datos PostgreSQL. Opciones recomendadas:

#### Opción A: Base de datos interna de Replit (Recomendada para desarrollo)
1. En tu proyecto de Replit, ve a la pestaña "Database"
2. Clic en "Create Database" 
3. Se creará automáticamente una base PostgreSQL y la variable `DATABASE_URL`

#### Opción B: Base de datos externa
Puedes usar cualquier proveedor de PostgreSQL:
- **Neon** (https://neon.tech) - Gratis hasta 3GB
- **Supabase** (https://supabase.com) - Gratis hasta 500MB
- **Railway** (https://railway.app) - $5/mes
- **AWS RDS**, **Google Cloud SQL**, etc.

### 2. Variables de Entorno Requeridas

Configura estos secretos en la pestaña "Secrets" de Replit:

#### Obligatorios:
```bash
# Base de datos PostgreSQL
DATABASE_URL=postgresql://usuario:password@host:puerto/database

# Seguridad de sesiones (genera una cadena aleatoria segura)
SESSION_SECRET=tu_clave_secreta_muy_larga_y_segura_aqui
```

#### Opcionales (para funcionalidad completa):
```bash
# Stripe para pagos (obtener en https://stripe.com)
STRIPE_SECRET_KEY=sk_test_... # Para desarrollo
STRIPE_PUBLISHABLE_KEY=pk_test_... # Para desarrollo

# Para producción, usar claves reales:
# STRIPE_SECRET_KEY=sk_live_...
# STRIPE_PUBLISHABLE_KEY=pk_live_...
```

## 🚀 Instalación

1. **Fork/Remix este proyecto en Replit**

2. **Configurar base de datos:**
   ```bash
   npm run db:push
   ```
   
3. **Iniciar aplicación:**
   ```bash
   npm run dev
   ```

## 👥 Usuarios de Prueba

El sistema crea automáticamente usuarios demo:

### Entrenador Demo:
- **Email:** `trainer@demo.com`
- **Password:** `password123`
- **Acceso:** Gestión completa de clientes, rutinas y dietas

### Cliente Demo:
- **Email:** `client@demo.com`  
- **Password:** `password123`
- **Acceso:** Ver rutinas y dietas asignadas

## 🏗️ Estructura del Proyecto

```
├── client/src/          # Frontend React + Vite
├── server/             # Backend Express + API
├── shared/             # Schemas y tipos compartidos
├── package.json        # Dependencias del proyecto
└── drizzle.config.ts   # Configuración de base de datos
```

## 🔧 Configuración de Pagos (Opcional)

Si quieres habilitar pagos con Stripe:

1. Crear cuenta en [Stripe](https://stripe.com)
2. Obtener claves API desde el dashboard
3. Agregar las variables `STRIPE_SECRET_KEY` y `STRIPE_PUBLISHABLE_KEY`
4. Para desarrollo usar claves de test (`sk_test_...` y `pk_test_...`)

## 📊 Base de Datos

### Schema Principal:
- **users** - Usuarios (entrenadores y clientes)
- **routines** - Rutinas de ejercicio
- **exercises** - Ejercicios individuales
- **dietas** - Planes nutricionales 
- **progressRecords** - Seguimiento de progreso
- **payments** - Registro de pagos
- **mensajes** - Sistema de chat
- **notifications** - Notificaciones

### Comandos Útiles:
```bash
# Aplicar cambios al schema
npm run db:push

# Forzar cambios (si hay conflictos)
npm run db:push --force

# Ver studio de base de datos
npm run db:studio
```

## 🌐 Deployment

### En Replit:
1. Asegurar que todas las variables de entorno estén configuradas
2. Ejecutar `npm run db:push` para sincronizar schema
3. Usar el botón "Deploy" en Replit para publicar

### Deploy Externo:
El proyecto es compatible con:
- **Vercel** (recomendado para frontend)
- **Railway** (full-stack)
- **Heroku**
- **DigitalOcean App Platform**

## ⚠️ Notas Importantes

1. **Seguridad:** Cambia `SESSION_SECRET` por una clave única y segura
2. **Stripe:** Usa claves de test en desarrollo, claves reales en producción  
3. **Base de datos:** El schema se aplica automáticamente en primer inicio
4. **CORS:** Configurado para desarrollo, ajustar para producción si necesario

## 🐛 Solución de Problemas

### Error: "DATABASE_URL must be set"
- Verifica que la variable `DATABASE_URL` esté configurada en Secrets
- Si usas base de datos de Replit, asegúrate de haberla creado

### Error: "Cannot push development database objects"
- Ejecuta `npm run db:push --force` para forzar cambios
- O elimina y recrea la base de datos si es desarrollo

### Error de conexión a Stripe:
- Verifica que las claves de Stripe sean correctas
- Para desarrollo, usar claves que empiecen con `sk_test_` y `pk_test_`

## 📞 Funcionalidades Principales

✅ **Sistema de autenticación** completo
✅ **Gestión de rutinas** de ejercicio personalizadas  
✅ **Planes nutricionales** con calendario semanal
✅ **Seguimiento de progreso** con fotos y medidas
✅ **Sistema de chat** entre entrenador y cliente
✅ **Gestión de pagos** con Stripe
✅ **Notificaciones** en tiempo real
✅ **Dashboard responsive** para móvil y desktop

¡Listo para entrenar! 💪