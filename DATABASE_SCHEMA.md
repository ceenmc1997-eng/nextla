# 📊 Documentación de Base de Datos - Gym Trainer Platform

## 🏗️ Estructura de Tablas Necesarias

Cuando hagas remix y configures una nueva base de datos, se crearán automáticamente estas **17 tablas** ejecutando:

```bash
npm run db:push
```

---

## 📋 Tablas Principales (Críticas para funcionamiento básico)

### 1. **`users`** - Usuarios del Sistema
```sql
-- Contiene entrenadores y clientes
users(
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL, -- Hash encriptado
  nombre TEXT NOT NULL,
  rol TEXT DEFAULT 'usuario', -- 'usuario' | 'entrenador'
  plan_membresia TEXT DEFAULT 'gratuito', -- 'gratuito' | 'basico' | 'premium'
  estado_pago TEXT DEFAULT 'pendiente', -- 'pendiente' | 'pagado' | 'fallido'
  created_at TIMESTAMP DEFAULT NOW(),
  -- Datos del perfil fitness
  edad INTEGER,
  peso DECIMAL(5,2),
  altura INTEGER, -- cm
  nivel_actividad TEXT, -- 'sedentario' | 'ligero' | 'moderado' | 'activo' | 'muy_activo'
  objetivo TEXT, -- 'ganar_musculo' | 'perder_peso' | 'mantenimiento' | 'resistencia'
  experiencia TEXT, -- 'principiante' | 'intermedio' | 'avanzado'
  entrenamientos_por_semana INTEGER,
  lesiones TEXT,
  registro_completo BOOLEAN DEFAULT FALSE
)
```

**Usuarios demo que se crean automáticamente:**
- **Entrenador:** `trainer@demo.com` / `password123`
- **Cliente:** `client@demo.com` / `password123`

---

## 🏋️ Sistema de Ejercicios y Rutinas

### 2. **`ejercicios`** - Biblioteca de Ejercicios
```sql
ejercicios(
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  categoria TEXT NOT NULL, -- 'pecho' | 'espalda' | 'piernas' | 'brazos' | 'core' | 'cardio'
  tipo_ejercicio TEXT NOT NULL, -- 'fuerza' | 'cardio' | 'flexibilidad' | 'resistencia'
  equipo_necesario JSON DEFAULT '[]', -- Array de strings
  instrucciones TEXT,
  musculos_primarios JSON DEFAULT '[]',
  musculos_secundarios JSON DEFAULT '[]',
  nivel_dificultad TEXT NOT NULL, -- 'principiante' | 'intermedio' | 'avanzado'
  video_url TEXT,
  imagen_url TEXT,
  creado_por INTEGER REFERENCES users(id),
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
)
```

### 3. **`rutinas`** - Plantillas de Entrenamiento
```sql
rutinas(
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  objetivo TEXT NOT NULL, -- 'fuerza' | 'hipertrofia' | 'resistencia' | 'perdida_peso' | 'general'
  nivel_dificultad TEXT NOT NULL,
  duracion_semanas INTEGER DEFAULT 4,
  duracion_dias INTEGER DEFAULT 15, -- 15 o 30 días
  dias_por_semana INTEGER DEFAULT 3,
  tiempo_estimado INTEGER, -- minutos
  equipo_necesario JSON DEFAULT '[]',
  notas_adicionales TEXT,
  creado_por INTEGER REFERENCES users(id),
  activa BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT NOW()
)
```

### 4. **`rutina_ejercicios`** - Ejercicios dentro de Rutinas
```sql
rutina_ejercicios(
  id SERIAL PRIMARY KEY,
  rutina_id INTEGER REFERENCES rutinas(id),
  ejercicio_id INTEGER REFERENCES ejercicios(id),
  dia INTEGER NOT NULL, -- Día de la semana (1-7)
  orden INTEGER NOT NULL, -- Orden del ejercicio en el día
  series INTEGER NOT NULL,
  repeticiones TEXT, -- '12', '8-10', 'hasta fallo'
  peso TEXT, -- 'bodyweight', '15kg', 'progresivo'
  descanso INTEGER, -- segundos
  notas TEXT,
  tiempo_ejecucion INTEGER -- para cardio (segundos)
)
```

### 5. **`rutina_asignada`** - Asignación de Rutinas a Clientes
```sql
rutina_asignada(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  rutina_id INTEGER REFERENCES rutinas(id),
  entrenador_id INTEGER REFERENCES users(id),
  fecha_asignacion TIMESTAMP DEFAULT NOW(),
  fecha_inicio TIMESTAMP,
  fecha_fin TIMESTAMP,
  activa BOOLEAN DEFAULT TRUE,
  progreso JSON -- {semanaActual, diasCompletados[], ultimaActividad}
)
```

---

## 🥗 Sistema de Nutrición

### 6. **`dietas`** - Planes Nutricionales
```sql
dietas(
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT,
  objetivo_calorias_diarias INTEGER,
  duracion_dias INTEGER DEFAULT 15, -- 15 o 30 días
  notas_adicionales TEXT, -- Suplementos, pre/post entreno
  creado_por INTEGER REFERENCES users(id),
  comidas JSON, -- Array de comidas con macros y días
  created_at TIMESTAMP DEFAULT NOW()
)
```

**Estructura JSON de `comidas`:**
```json
[{
  "tipo": "desayuno|almuerzo|merienda|cena",
  "nombre": "Avena con frutas",
  "calorias": 350,
  "proteinas": 12,
  "carbohidratos": 45,
  "grasas": 8,
  "ingredientes": ["avena", "plátano", "leche"],
  "instrucciones": "Mezclar todo y cocinar 5 min",
  "dia": 1 // Día de la semana (1-7)
}]
```

### 7. **`dieta_asignada`** - Asignación de Dietas a Clientes
```sql
dieta_asignada(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  dieta_id INTEGER REFERENCES dietas(id),
  entrenador_id INTEGER REFERENCES users(id),
  fecha_asignacion TIMESTAMP DEFAULT NOW(),
  fecha_inicio TIMESTAMP,
  fecha_fin TIMESTAMP,
  activa BOOLEAN DEFAULT TRUE
)
```

---

## 📊 Sistema de Seguimiento

### 8. **`progreso`** - Registro de Progreso Físico
```sql
progreso(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  fecha TIMESTAMP DEFAULT NOW(),
  peso TEXT,
  porcentaje_grasa TEXT,
  masa_muscular TEXT,
  fotos JSON, -- Array de URLs de fotos
  notas TEXT,
  medidas JSON -- {pecho, cintura, cadera, brazo, muslo}
)
```

### 9. **`rutina_completada`** - Seguimiento de Entrenamientos
```sql
rutina_completada(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  rutina_asignada_id INTEGER REFERENCES rutina_asignada(id),
  fecha TIMESTAMP NOT NULL,
  completada BOOLEAN DEFAULT FALSE,
  ejercicios_completados JSON, -- [{ejercicioId, completado, series, repeticiones}]
  tiempo_total INTEGER, -- minutos
  notas TEXT,
  created_at TIMESTAMP DEFAULT NOW()
)
```

### 10. **`dieta_completada`** - Seguimiento de Comidas
```sql
dieta_completada(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  dieta_asignada_id INTEGER REFERENCES dieta_asignada(id),
  fecha TIMESTAMP NOT NULL,
  completada BOOLEAN DEFAULT TRUE,
  notas TEXT,
  fecha_completado TIMESTAMP DEFAULT NOW()
)
```

### 11. **`entrenamiento_completado`** - Detalle de Ejercicios Completados
```sql
entrenamiento_completado(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  rutina_asignada_id INTEGER REFERENCES rutina_asignada(id),
  ejercicio_id INTEGER REFERENCES ejercicios(id),
  fecha TIMESTAMP DEFAULT NOW(),
  series_completadas INTEGER,
  repeticiones_reales JSON, -- [12, 10, 8] por ejemplo
  peso_utilizado JSON, -- [50, 50, 45] por ejemplo
  tiempo_total INTEGER, -- segundos
  dificultad_percibida INTEGER, -- escala 1-10
  notas TEXT,
  completado BOOLEAN DEFAULT TRUE
)
```

---

## 💬 Sistema de Comunicación

### 12. **`mensajes`** - Chat entre Entrenador-Cliente
```sql
mensajes(
  id SERIAL PRIMARY KEY,
  conversacion_id TEXT NOT NULL, -- Format: "userId1-userId2"
  remitente_id INTEGER REFERENCES users(id),
  destinatario_id INTEGER REFERENCES users(id),
  mensaje TEXT,
  tipo TEXT DEFAULT 'texto', -- 'texto' | 'imagen' | 'video'
  archivo_url TEXT,
  nombre_archivo TEXT,
  tamaño_archivo INTEGER,
  fecha_envio TIMESTAMP DEFAULT NOW(),
  leido BOOLEAN DEFAULT FALSE
)
```

### 13. **`notificaciones`** - Notificaciones del Sistema
```sql
notificaciones(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  titulo TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  tipo TEXT NOT NULL, -- 'dieta_asignada' | 'rutina_asignada' | 'mensaje_coach' | etc.
  leida BOOLEAN DEFAULT FALSE,
  accion_url TEXT, -- URL para redirección
  metadata JSON, -- Datos adicionales
  created_at TIMESTAMP DEFAULT NOW()
)
```

---

## 📅 Sistema de Calendario

### 14. **`calendario_eventos`** - Eventos y Recordatorios
```sql
calendario_eventos(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  titulo TEXT NOT NULL,
  descripcion TEXT,
  tipo TEXT NOT NULL, -- 'rutina' | 'dieta' | 'progreso' | 'cita'
  fecha TIMESTAMP NOT NULL,
  hora_inicio TEXT,
  hora_fin TEXT,
  completado BOOLEAN DEFAULT FALSE,
  relacionado_id INTEGER, -- ID de rutina, dieta, etc.
  recordatorio BOOLEAN DEFAULT TRUE
)
```

---

## 💳 Sistema de Pagos (Opcional)

### 15. **`pagos`** - Registro de Pagos con Stripe
```sql
pagos(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  stripe_session_id TEXT UNIQUE,
  stripe_payment_intent_id TEXT UNIQUE,
  plan_membresia TEXT NOT NULL, -- 'mensual' | 'trimestral' | 'semestral'
  monto TEXT NOT NULL,
  moneda TEXT DEFAULT 'MXN',
  estado TEXT DEFAULT 'pending', -- 'pending' | 'completed' | 'failed' | 'cancelled'
  metodo_pago TEXT DEFAULT 'stripe',
  stripe_customer_id TEXT,
  stripe_webhook_data JSON,
  fecha_pago TIMESTAMP,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
)
```

### 16. **`selecciones_planes`** - Selección Temporal de Planes
```sql
selecciones_planes(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  plan_seleccionado TEXT NOT NULL, -- 'mensual' | 'trimestral' | 'semestral'
  tipo_flujo TEXT NOT NULL, -- 'pago_inicial' | 'renovacion'
  session_id TEXT, -- ID de sesión temporal
  activa BOOLEAN DEFAULT TRUE,
  fecha_seleccion TIMESTAMP DEFAULT NOW(),
  fecha_expiracion TIMESTAMP DEFAULT NOW() -- Expira en 1 hora
)
```

---

## 👤 Sistema de Sesiones

### 17. **`sesiones_usuario`** - Seguimiento de Actividad
```sql
sesiones_usuario(
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES users(id),
  fecha TIMESTAMP DEFAULT NOW(),
  dia_activo BOOLEAN DEFAULT FALSE,
  tiempo_en_sesion INTEGER DEFAULT 0, -- segundos
  ultima_actividad TIMESTAMP DEFAULT NOW()
)
```

---

## 🔗 Relaciones Principales

### Relaciones Críticas:
1. **users** → **ejercicios** (entrenador crea ejercicios)
2. **users** → **rutinas** (entrenador crea rutinas)  
3. **users** → **dietas** (entrenador crea dietas)
4. **rutinas** → **rutina_ejercicios** (rutina contiene ejercicios)
5. **users** → **rutina_asignada** (cliente recibe rutina)
6. **users** → **dieta_asignada** (cliente recibe dieta)
7. **users** → **mensajes** (comunicación entrenador-cliente)
8. **users** → **progreso** (cliente registra progreso)

---

## ⚡ Tablas Mínimas para Funcionar

Si quieres una versión mínima funcional, necesitas **obligatoriamente**:

### Críticas:
- ✅ `users` (usuarios del sistema)
- ✅ `ejercicios` (biblioteca de ejercicios)
- ✅ `rutinas` (plantillas de entrenamiento)
- ✅ `rutina_ejercicios` (ejercicios en rutinas)
- ✅ `rutina_asignada` (asignación a clientes)

### Importantes:
- ✅ `mensajes` (comunicación)
- ✅ `notificaciones` (alertas del sistema)
- ✅ `progreso` (seguimiento)

### Opcionales (para funcionalidad completa):
- 🔶 `pagos` (solo si usas Stripe)
- 🔶 `dietas` + `dieta_asignada` (nutrición)
- 🔶 `calendario_eventos` (recordatorios)

---

## 🚀 Aplicar Schema al Hacer Remix

```bash
# 1. Configurar DATABASE_URL (opcional)
DATABASE_URL=postgresql://usuario:password@host:puerto/database_nueva

# 2. Aplicar todas las tablas automáticamente
npm run db:push

# 3. Si hay conflictos, forzar
npm run db:push --force
```

**¡Todas las tablas se crean automáticamente!** No necesitas crear nada manualmente. 🎉