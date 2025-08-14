# 📊 DOCUMENTACIÓN COMPLETA DE BASE DE DATOS Y DESARROLLO - NEXTLEVEL FITNESS

**Fecha de generación:** 14 de agosto de 2025  
**Estado:** APLICACIÓN EN PRODUCCIÓN  
**Propósito:** Documentación completa para migración/remix sin pérdida de datos

---

## 🎯 RESUMEN EJECUTIVO

NextLevel Fitness es una aplicación completa de gestión de fitness en producción con:
- **3 usuarios activos** (1 entrenador, 2 usuarios)
- **34 ejercicios activos** con contenido multimedia
- **1 rutina completa** de 30 días con 23 ejercicios
- **Sistema de pagos Stripe funcional**
- **Chat en tiempo real con mensajes de audio**
- **Sistema de asignación de rutinas y dietas**

---

## 📋 ESTRUCTURA DE BASE DE DATOS COMPLETA

### 🏗️ Tablas Principales (16 tablas)

#### 1. **users** - Gestión de usuarios
```sql
Campos principales:
- id (serial primary key)
- email (unique, not null)
- password (encriptada)
- nombre (not null)
- rol ('usuario' | 'entrenador')
- plan_membresia ('gratuito' | 'mensual' | 'trimestral' | 'semestral')
- estado_pago ('pendiente' | 'pagado' | 'fallido')
- fecha_inicio_membresia, fecha_expiracion_membresia
- telefono, edad, peso, altura
- nivel_actividad, objetivo, experiencia
- entrenamientos_por_semana, lesiones
- precios_personalizados (mensual, trimestral, semestral)
```

#### 2. **ejercicios** - Biblioteca de ejercicios
```sql
Campos principales:
- id (serial primary key)
- nombre (not null)
- descripcion, instrucciones
- categoria, tipo_ejercicio
- nivel_dificultad
- equipo_necesario (json array)
- musculos_primarios, musculos_secundarios (json arrays)
- video_url, imagen_url
- creado_por (referencia a users)
- activo (boolean)
```

#### 3. **rutinas** - Plantillas de entrenamiento
```sql
Campos principales:
- id (serial primary key)
- nombre, descripcion
- objetivo ('fuerza' | 'hipertrofia' | 'resistencia' | 'perdida_peso' | 'general')
- nivel_dificultad
- duracion_dias (15 | 30)
- dias_por_semana, tiempo_estimado
- equipo_necesario (json array)
- creado_por (referencia a users)
```

#### 4. **rutina_ejercicios** - Ejercicios dentro de rutinas
```sql
Campos principales:
- rutina_id, ejercicio_id
- dia (1-7), orden
- series, repeticiones, peso
- descanso (segundos)
- notas, tiempo_ejecucion
```

#### 5. **rutina_asignada** - Asignaciones activas
```sql
Campos principales:
- usuario_id, rutina_id, entrenador_id
- fecha_asignacion, fecha_inicio, fecha_fin
- activa (boolean)
- progreso (json con semana actual y días completados)
```

#### 6. **dietas** - Planes nutricionales
```sql
Campos principales:
- nombre, descripcion
- objetivo_calorias_diarias
- duracion_dias, notas_adicionales
- comidas (json array con tipos de comida)
- creado_por
```

#### 7. **mensajes** - Sistema de chat
```sql
Campos principales:
- conversacion_id, remitente_id, destinatario_id
- mensaje, tipo ('texto' | 'imagen' | 'video' | 'audio')
- archivo_url, nombre_archivo, tamaño_archivo
- fecha_envio, leido
```

#### 8. **pagos** - Transacciones Stripe
```sql
Campos principales:
- usuario_id, stripe_session_id, stripe_payment_intent_id
- plan_membresia, monto, moneda
- estado ('pending' | 'completed' | 'failed')
- stripe_customer_id, stripe_webhook_data
- fecha_pago, error_message
```

#### 9. **progreso** - Seguimiento físico
```sql
Campos principales:
- usuario_id, fecha
- peso, porcentaje_grasa, masa_muscular
- fotos (json array), notas
- medidas (json: pecho, cintura, cadera, brazo, muslo)
```

#### 10. **notificaciones** - Sistema de alertas
```sql
Campos principales:
- usuario_id, titulo, mensaje
- tipo (variados tipos de notificación)
- leida, accion_url, metadata
```

#### 11-16. **Tablas adicionales:**
- **dieta_asignada, dieta_completada** - Gestión nutricional
- **rutina_completada, entrenamiento_completado** - Tracking de entrenamientos
- **calendario_eventos** - Eventos y recordatorios
- **sesiones_usuario** - Tracking de actividad
- **selecciones_planes** - Flujo de pagos temporales

---

## 👥 DATOS ACTUALES EN PRODUCCIÓN

### **Usuarios Registrados (3 total)**

#### 🏃‍♂️ **Entrenador Principal**
```
ID: 5
Email: entrenador@nextlevelfitnessjl.com
Nombre: Jose Luis
Rol: entrenador
Plan: premium
Estado: pagado
Registro completo: ✅
```

#### 👩‍💼 **Usuario 1 - Valeria**
```
ID: 18
Email: valeria.martinq@gmail.com
Nombre: Valeria Martín
Rol: usuario
Plan: mensual ($800 MXN)
Estado: pagado
Membresía: 29/07/2025 - 28/08/2025
Datos físicos: Peso 83kg, Actividad moderada
Objetivo: Perder peso
Experiencia: Avanzado
Entrenamientos/semana: 3
Teléfono: 3313247467
Registro completo: ✅
Rutina asignada: ✅ "Rutina M1" (30 días)
```

#### 👩‍💼 **Usuario 2 - Marcela**
```
ID: 19
Email: marcelahg29@gmail.com
Nombre: Marcela hernandez
Rol: usuario
Plan: mensual
Estado: pendiente
Datos físicos: Peso 68.88kg, Actividad moderada
Objetivo: Perder peso
Experiencia: Intermedio
Entrenamientos/semana: 5
Teléfono: 3317926585
Registro completo: ✅
```

### **💪 Biblioteca de Ejercicios (34 ejercicios activos)**

#### **Por Categoría:**
- **🦵 Cuadríceps:** 5 ejercicios
  - Sentadilla con barra (con imagen)
  - Leg Press (prensa)
  - Aductor máquina
  - Hack squad
  - Desplante con mancuernas caminando

- **💪 Bíceps:** 4 ejercicios
  - Curl con mancuerna
  - Curl predicador en máquina
  - Curl concentrado con mancuerna
  - Curl martillo con mancuerna

- **🏋️ Pecho:** 6 ejercicios (1 intermedio, 5 principiante)
  - Press de banca con barra (intermedio)
  - Press de banca inclinada
  - Press de banca plana con mancuernas
  - Press inclinado con mancuerna
  - Pec deck pectotal
  - Press plano hammer

- **🤲 Hombros:** 5 ejercicios
  - Elevaciones laterales
  - Elevaciones frontal con disco
  - Elevaciones posteriores inclinadas
  - Press militar con mancuerna
  - Remo al mentón

- **🔧 Tríceps:** 4 ejercicios
  - Extensión de tríceps en polea barra plana
  - Extensión de tríceps en polea con soga
  - Triceps copa con mancuerna
  - Press francés

- **🏃‍♀️ Espalda:** 4 ejercicios
  - Remo sentado con polea
  - Pulldown al pecho agarre abierto
  - Jalón cerrado al pecho en v
  - Jalón al pecho agarre invertido

- **🍑 Glúteos:** 3 ejercicios
  - Abductor máquina
  - Hip Thrust con barra
  - Patada para glúteo en polea

- **🦵 Isquiotibiales:** 3 ejercicios
  - Peso muerto con barra
  - Leg curl acostado en máquina
  - Leg curl sentado

**Todos los ejercicios creados por:** Jose Luis (Entrenador principal)

### **📋 Rutinas Activas (1 rutina)**

#### **"Rutina M1" - Plan Completo**
```
ID: 6
Objetivo: Tonificación
Nivel: Principiante
Duración: 30 días
Días por semana: 3
Tiempo estimado: 90 minutos
Total ejercicios: 23
Creada por: Jose Luis
Estado: Activa

Asignada a:
- Valeria Martín (Usuario ID: 18)
  Período: 29/07/2025 - 27/08/2025
  Estado: Activa ✅
```

---

## 📁 ARCHIVOS MULTIMEDIA EN UPLOADS/

### **Estado actual del directorio uploads:**
```
Total archivos: 3
Tamaño total: ~4.1 MB

Archivos existentes:
📹 press-banca-exercise.mp4 (3.3 MB) - Video demostrativo
🖼️ sentadillas-exercise.jpg (739 KB) - Imagen ejercicio  
📄 README.md (777 bytes) - Documentación
```

### **Estructura de directorios:**
```
uploads/
├── audio/          (vacío)
├── categories/     (vacío)
├── chat/          (vacío)
├── exercises/     (contiene 1 imagen de ejercicio)
├── messages/      (vacío)
├── progress/      (vacío)
├── press-banca-exercise.mp4
├── sentadillas-exercise.jpg
└── README.md
```

---

## 🔐 CONFIGURACIÓN DE AUTENTICACIÓN Y SEGURIDAD

### **Sistema de roles:**
- **entrenador:** Acceso completo a creación de ejercicios, rutinas, asignaciones
- **usuario:** Acceso a rutinas asignadas, progreso, chat con entrenador

### **Autenticación:**
- Passport.js con estrategia local
- Sesiones almacenadas en PostgreSQL
- Contraseñas encriptadas con scrypt
- Validación de email único

### **Estados de membresía:**
- **gratuito:** Acceso básico
- **mensual:** $800 MXN/mes
- **trimestral:** Con descuentos
- **semestral:** Con descuentos

---

## 💳 INTEGRACIÓN STRIPE (PRODUCCIÓN)

### **Estado actual:**
```
✅ Stripe configurado con claves reales de producción
✅ Webhooks funcionando
✅ Pagos procesados: Usuario Valeria (mensual)
✅ Sistema de renovación automática
```

### **Planes configurados:**
- Mensual: $800 MXN
- Trimestral: Precios personalizables por entrenador
- Semestral: Precios personalizables por entrenador

---

## 🔄 FUNCIONALIDADES EN TIEMPO REAL

### **WebSocket Chat:**
- Mensajes de texto
- Mensajes de audio (formato WebM/MP4)
- Indicadores de estado en línea
- Notificaciones en tiempo real

### **Sistema de notificaciones:**
- Rutinas asignadas
- Dietas asignadas
- Mensajes del coach
- Recordatorios de entrenamiento
- Seguimiento de progreso

---

## 📊 CARACTERÍSTICAS TÉCNICAS

### **Frontend:**
- React 18 con TypeScript
- Tailwind CSS + Radix UI
- TanStack Query para estado del servidor
- Wouter para ruteo
- Responsive mobile-first

### **Backend:**
- Express.js con TypeScript
- PostgreSQL con Drizzle ORM
- Session-based authentication
- WebSocket server (ws)
- Multer para file uploads
- FFmpeg para procesamiento multimedia

### **Base de datos:**
- PostgreSQL en producción
- 16 tablas con relaciones complejas
- Índices optimizados
- Datos JSON para flexibilidad

---

## 🚀 ESTADO DE PRODUCCIÓN ACTUAL

### **✅ Funcionalidades completamente operativas:**
1. **Registro y autenticación** de usuarios y entrenadores
2. **Sistema de pagos Stripe** con webhooks
3. **Creación y gestión de ejercicios** con multimedia
4. **Sistema de rutinas** con asignación automática
5. **Chat en tiempo real** con mensajes de audio
6. **Dashboard personalizado** por rol
7. **Seguimiento de progreso** físico
8. **Calendario de entrenamientos**
9. **Sistema de notificaciones**
10. **Gestión de membresías** y renovaciones

### **📱 Características mobile:**
- PWA ready
- Touch optimizado
- Responsive design
- Audio/video compatible con iOS/Android

---

## 🔧 INSTRUCCIONES PARA MIGRACIÓN/REMIX

### **📋 Checklist pre-migración:**

#### **1. Backup de base de datos:**
```bash
# Exportar todas las tablas con datos
pg_dump $DATABASE_URL > nextlevel_backup.sql

# Backup específico de datos importantes
psql $DATABASE_URL -c "\copy users TO 'users_backup.csv' CSV HEADER"
psql $DATABASE_URL -c "\copy ejercicios TO 'ejercicios_backup.csv' CSV HEADER"
psql $DATABASE_URL -c "\copy rutinas TO 'rutinas_backup.csv' CSV HEADER"
psql $DATABASE_URL -c "\copy rutina_ejercicios TO 'rutina_ejercicios_backup.csv' CSV HEADER"
```

#### **2. Backup de archivos multimedia:**
```bash
# Comprimir directorio uploads completo
tar -czf uploads_backup.tar.gz uploads/
```

#### **3. Variables de entorno críticas a transferir:**
```env
DATABASE_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
SESSION_SECRET=
NODE_ENV=production
```

#### **4. Archivos de configuración importantes:**
- `package.json` - Dependencias exactas
- `drizzle.config.ts` - Configuración de DB
- `tsconfig.json` - Configuración TypeScript
- `tailwind.config.ts` - Configuración de estilos
- `vite.config.ts` - Configuración de build

#### **5. Pasos post-migración:**
1. **Restaurar base de datos:** `psql $NEW_DATABASE_URL < nextlevel_backup.sql`
2. **Subir archivos multimedia:** Extraer `uploads_backup.tar.gz`
3. **Configurar variables de entorno**
4. **Instalar dependencias:** `npm install`
5. **Ejecutar migraciones:** `npm run db:push`
6. **Verificar Stripe webhooks** en nueva URL
7. **Probar funcionalidades críticas:**
   - Login de usuarios existentes
   - Carga de ejercicios con multimedia
   - Sistema de chat
   - Procesamiento de pagos

### **⚠️ Datos críticos que NO se pueden perder:**

#### **Usuarios y membresías activas:**
- Valeria Martín (membresía pagada hasta 28/08/2025)
- Jose Luis (entrenador principal con biblioteca completa)
- Marcela hernandez (registro completo, pendiente de pago)

#### **Contenido creado:**
- 34 ejercicios con instrucciones detalladas
- Rutina M1 con 23 ejercicios programados
- Archivos multimedia (videos e imágenes de ejercicios)

#### **Configuraciones de negocio:**
- Precios personalizados por usuario
- Asignaciones activas de rutinas
- Historial de pagos y transacciones Stripe

---

## 📞 INFORMACIÓN DE CONTACTO DE USUARIOS REALES

```
👨‍💼 Entrenador: entrenador@nextlevelfitnessjl.com
👩‍💼 Usuario 1: valeria.martinq@gmail.com (Tel: 3313247467)
👩‍💼 Usuario 2: marcelahg29@gmail.com (Tel: 3317926585)
```

---

## 🎯 CONCLUSIÓN

La aplicación NextLevel Fitness está **100% funcional en producción** con:
- Usuarios reales registrados y pagando
- Contenido valioso creado (ejercicios, rutinas)
- Integración de pagos operativa
- Sistema de comunicación en tiempo real

**Esta documentación garantiza que ningún dato, archivo o configuración se pierda durante la migración a una nueva cuenta de Replit.**

---

*Documentación generada automáticamente el 14 de agosto de 2025*  
*Versión: 1.0.0 - Estado: PRODUCCIÓN ACTIVA* ✅