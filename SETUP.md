# 🏋️ Gym Trainer App - Setup Instructions

Este proyecto es una aplicación completa de entrenamiento personal que incluye gestión de rutinas, dietas, clientes y pagos.

## 🚀 Inicio Rápido (Sin Base de Datos)

**¡La aplicación funciona sin base de datos!** Usa almacenamiento en memoria para desarrollo:

1. **Fork/Remix este proyecto en Replit**

2. **Configurar único secreto requerido:**
   En la pestaña "Secrets" de Replit, agrega:
   ```bash
   SESSION_SECRET=tu_clave_secreta_muy_larga_y_segura_aqui
   ```
   (Genera una cadena aleatoria de al menos 32 caracteres)

3. **Iniciar aplicación:**
   ```bash
   npm run dev
   ```

¡Listo! La aplicación funcionará con datos demo en memoria.

---

## 📊 Configuración con Base de Datos (Opcional)

Si quieres datos persistentes, puedes agregar PostgreSQL:

### Opciones de Base de Datos:

#### Opción A: Base de datos nueva de Replit ⭐
1. En tu proyecto de Replit, ve a la pestaña "Database"
2. Clic en "Create Database" 
3. Se creará automáticamente una base PostgreSQL nueva

#### Opción B: Base de datos externa
Usa cualquier proveedor PostgreSQL **NUEVO** (nunca reutilices una base de producción):
- **Neon** (https://neon.tech) - Gratis hasta 3GB
- **Supabase** (https://supabase.com) - Gratis hasta 500MB  
- **Railway** (https://railway.app) - $5/mes

### ⚠️ IMPORTANTE: Evitar Errores de Deployment

**NUNCA uses una base de datos existente/producción**. Siempre crea una base de datos completamente nueva para evitar errores como:
- "production database already exists"
- "Cannot push development database objects"

### Configurar Base de Datos:

1. **Agregar variable de entorno:**
   ```bash
   DATABASE_URL=postgresql://usuario:password@host:puerto/database_nueva
   ```

2. **Aplicar schema (solo si agregaste DATABASE_URL):**
   ```bash
   npm run db:push
   ```
   Si da error, forzar:
   ```bash
   npm run db:push --force
   ```

## 🔐 Variables de Entorno Completas

### Obligatorio:
```bash
# Seguridad de sesiones (genera una cadena aleatoria segura)
SESSION_SECRET=tu_clave_secreta_muy_larga_y_segura_aqui
```

### Opcional (Base de datos persistente):
```bash
# Solo agregar si quieres persistencia (de lo contrario usa almacenamiento en memoria)
DATABASE_URL=postgresql://usuario:password@host:puerto/database
```

### Opcional (Pagos con Stripe):
```bash
# Stripe para pagos (obtener en https://stripe.com)
STRIPE_SECRET_KEY=sk_test_... # Para desarrollo
STRIPE_PUBLISHABLE_KEY=pk_test_... # Para desarrollo  
STRIPE_WEBHOOK_SECRET=whsec_... # Para webhooks de Stripe

# Para producción, usar claves reales:
# STRIPE_SECRET_KEY=sk_live_...
# STRIPE_PUBLISHABLE_KEY=pk_live_...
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

### Comandos Útiles (Solo si usas base de datos):
```bash
# Aplicar cambios al schema
npm run db:push

# Forzar cambios (si hay conflictos)
npm run db:push --force
```

## 🌐 Deployment

### En Replit:
1. Asegurar que la variable `SESSION_SECRET` esté configurada
2. **Solo si configuraste base de datos:** Ejecutar `npm run db:push` para sincronizar schema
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
3. **Base de datos:** Si habilitas DB, el schema se aplica con `npm run db:push`
4. **Sin base de datos:** La app funciona perfectamente solo con SESSION_SECRET
5. **CORS:** Configurado para desarrollo, ajustar para producción si necesario

## 🐛 Solución de Problemas

### Error: "DATABASE_URL must be set" (Solo si configuraste base de datos)
- Verifica que la variable `DATABASE_URL` esté configurada en Secrets
- Si usas base de datos de Replit, asegúrate de haberla creado
- Si no quieres usar base de datos, simplemente NO configures DATABASE_URL

### Error: "Cannot push development database objects" (Solo si usas base de datos)
- Ejecuta `npm run db:push --force` para forzar cambios
- O elimina y recrea la base de datos si es desarrollo
- IMPORTANTE: Siempre usa una base de datos nueva para remix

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

## ✅ Verificación de Primer Arranque

Para confirmar que el remix funciona correctamente:

1. **Inicio rápido (sin DB):**
   - Solo configura `SESSION_SECRET`
   - Ejecuta `npm run dev`
   - Navega a la aplicación
   - Login con: `trainer@demo.com` / `password123`
   - Verifica que el dashboard carga correctamente
   
2. **Con base de datos (opcional):**
   - Configura `DATABASE_URL` apuntando a una DB nueva
   - Ejecuta `npm run db:push`
   - Repite verificación anterior

¡Listo para entrenar! 💪