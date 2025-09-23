import { pgTable, text, serial, integer, boolean, timestamp, json, decimal, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  nombre: text("nombre").notNull(),
  rol: text("rol").notNull().default("usuario"), // "usuario" | "entrenador"
  planMembresia: text("plan_membresia").notNull().default("gratuito"), // "gratuito" | "basico" | "premium"
  estadoPago: text("estado_pago").notNull().default("pendiente"), // "pendiente" | "pagado" | "fallido"
  fechaInicioMembresia: timestamp("fecha_inicio_membresia"),
  fechaExpiracionMembresia: timestamp("fecha_expiracion_membresia"),
  telefono: text("telefono"),
  // Precios personalizados por usuario
  precioMensualPersonalizado: decimal("precio_mensual_personalizado", { precision: 10, scale: 2 }),
  precioTrimestralPersonalizado: decimal("precio_trimestral_personalizado", { precision: 10, scale: 2 }),
  precioSemestralPersonalizado: decimal("precio_semestral_personalizado", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
  // Datos del formulario extendido
  edad: integer("edad"),
  peso: decimal("peso", { precision: 5, scale: 2 }),
  altura: integer("altura"), // en cm
  nivelActividad: text("nivel_actividad"), // "sedentario" | "ligero" | "moderado" | "activo" | "muy_activo"
  objetivo: text("objetivo"), // "ganar_musculo" | "perder_peso" | "mantenimiento" | "resistencia"
  experiencia: text("experiencia"), // "principiante" | "intermedio" | "avanzado"
  entrenamientosPorSemana: integer("entrenamientos_por_semana"),
  lesiones: text("lesiones"),
  registroCompleto: boolean("registro_completo").default(false)
});



export const dietas = pgTable("dietas", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  objetivoCaloriasdiarias: integer("objetivo_calorias_diarias"),
  duracionDias: integer("duracion_dias").default(15),
  notasAdicionales: text("notas_adicionales"), // Campo para suplementos, pre/post entreno, etc.
  creadoPor: integer("creado_por").references(() => users.id),
  comidas: json("comidas").$type<Array<{
    tipo: "desayuno" | "almuerzo" | "merienda" | "cena";
    nombre: string;
    calorias: number;
    proteinas: number;
    carbohidratos: number;
    grasas: number;
    ingredientes: string[];
    instrucciones: string;
    dia: number; // Día de la semana (1-7)
  }>>(),
  createdAt: timestamp("created_at").defaultNow()
});

export const dietaAsignada = pgTable("dieta_asignada", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  dietaId: integer("dieta_id").references(() => dietas.id).notNull(),
  entrenadorId: integer("entrenador_id").references(() => users.id).notNull(),
  fechaAsignacion: timestamp("fecha_asignacion").defaultNow(),
  fechaInicio: timestamp("fecha_inicio"),
  fechaFin: timestamp("fecha_fin"),
  activa: boolean("activa").default(true)
});

export const dietaCompletada = pgTable("dieta_completada", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  dietaAsignadaId: integer("dieta_asignada_id").references(() => dietaAsignada.id).notNull(),
  fecha: timestamp("fecha").notNull(),
  completada: boolean("completada").default(true),
  notas: text("notas"),
  fechaCompletado: timestamp("fecha_completado").defaultNow()
});

export const progreso = pgTable("progreso", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  fecha: timestamp("fecha").defaultNow(),
  peso: text("peso"),
  porcentajeGrasa: text("porcentaje_grasa"),
  masa_muscular: text("masa_muscular"),
  fotos: json("fotos").$type<string[]>(),
  notas: text("notas"),
  medidas: json("medidas").$type<{
    pecho?: string;
    cintura?: string;
    cadera?: string;
    brazo?: string;
    muslo?: string;
  }>()
});

export const mensajes = pgTable("mensajes", {
  id: serial("id").primaryKey(),
  conversacionId: text("conversacion_id").notNull(),
  remitenteId: integer("remitente_id").references(() => users.id).notNull(),
  destinatarioId: integer("destinatario_id").references(() => users.id).notNull(),
  mensaje: text("mensaje"),
  tipo: text("tipo").default("texto").notNull(), // texto, imagen, video
  archivoUrl: text("archivo_url"),
  nombreArchivo: text("nombre_archivo"),
  tamañoArchivo: integer("tamaño_archivo"),
  fechaEnvio: timestamp("fecha_envio").defaultNow().notNull(),
  leido: boolean("leido").default(false).notNull()
});

export const rutinaCompletada = pgTable("rutina_completada", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  rutinaAsignadaId: integer("rutina_asignada_id").references(() => rutinaAsignada.id).notNull(),
  fecha: timestamp("fecha").notNull(),
  completada: boolean("completada").default(false),
  ejerciciosCompletados: json("ejercicios_completados").$type<{ejercicioId: number; completado: boolean; series: number; repeticiones: number;}[]>(),
  tiempoTotal: integer("tiempo_total"), // en minutos
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const calendarioEventos = pgTable("calendario_eventos", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  titulo: text("titulo").notNull(),
  descripcion: text("descripcion"),
  tipo: text("tipo").notNull(), // "rutina", "dieta", "progreso", "cita"
  fecha: timestamp("fecha").notNull(),
  horaInicio: text("hora_inicio"),
  horaFin: text("hora_fin"),
  completado: boolean("completado").default(false),
  relacionadoId: integer("relacionado_id"), // ID de rutina, dieta, etc.
  recordatorio: boolean("recordatorio").default(true)
});

export const notificaciones = pgTable("notificaciones", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  titulo: text("titulo").notNull(),
  mensaje: text("mensaje").notNull(),
  tipo: text("tipo").notNull(), // 'dieta_asignada', 'rutina_asignada', 'mensaje_coach', 'recordatorio', 'progreso_agregado', 'progreso_eliminado', 'login', 'rutina_pendiente', 'dieta_pendiente'
  leida: boolean("leida").default(false),
  accionUrl: text("accion_url"), // URL a la que redirigir al hacer click
  metadata: json("metadata"), // Datos adicionales como IDs relacionados
  createdAt: timestamp("created_at").defaultNow(),
});

export const sesionesUsuario = pgTable("sesiones_usuario", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  fecha: timestamp("fecha").defaultNow().notNull(),
  diaActivo: boolean("dia_activo").default(false),
  tiempoEnSesion: integer("tiempo_en_sesion").default(0), // en segundos
  ultimaActividad: timestamp("ultima_actividad").defaultNow()
});

// Tabla para selecciones temporales de planes durante pago/renovación
export const seleccionesPlanes = pgTable("selecciones_planes", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  planSeleccionado: text("plan_seleccionado").notNull(), // "mensual", "trimestral", "semestral"
  tipoFlujo: text("tipo_flujo").notNull(), // "pago_inicial", "renovacion"
  sessionId: text("session_id"), // ID de sesión temporal para identificar la selección
  activa: boolean("activa").default(true),
  fechaSeleccion: timestamp("fecha_seleccion").defaultNow(),
  fechaExpiracion: timestamp("fecha_expiracion").defaultNow() // Expira después de 1 hora
});

// Tabla para pagos con Stripe
export const pagos = pgTable("pagos", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  stripeSessionId: text("stripe_session_id").unique(), // ID de sesión de checkout de Stripe
  stripePaymentIntentId: text("stripe_payment_intent_id").unique(), // ID de payment intent de Stripe
  planMembresia: text("plan_membresia").notNull(), // "mensual", "trimestral", "semestral"
  monto: text("monto").notNull(), // Cambio a text para compatibilidad
  moneda: text("moneda").default("MXN").notNull(),
  estado: text("estado").default("pending").notNull(), // "pending", "completed", "failed", "cancelled"
  metodoPago: text("metodo_pago").default("stripe"), // "stripe", "card"
  stripeCustomerId: text("stripe_customer_id"), // ID del cliente en Stripe
  stripeWebhookData: json("stripe_webhook_data"), // Datos completos del webhook de Stripe
  fechaPago: timestamp("fecha_pago"),
  errorMessage: text("error_message"), // Mensaje de error en caso de fallo
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Tabla para ejercicios individuales (biblioteca del entrenador)
export const ejercicios = pgTable("ejercicios", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  categoria: text("categoria").notNull(), // "pecho", "espalda", "piernas", "brazos", "core", "cardio"
  tipoEjercicio: text("tipo_ejercicio").notNull(), // "fuerza", "cardio", "flexibilidad", "resistencia"
  equipoNecesario: json("equipo_necesario").$type<string[]>().default([]),
  instrucciones: text("instrucciones"),
  musculosPrimarios: json("musculos_primarios").$type<string[]>().default([]),
  musculosSecundarios: json("musculos_secundarios").$type<string[]>().default([]),
  nivelDificultad: text("nivel_dificultad").notNull(), // "principiante", "intermedio", "avanzado"
  videoUrl: text("video_url"),
  imagenUrl: text("imagen_url"),
  creadoPor: integer("creado_por").references(() => users.id).notNull(),
  activo: boolean("activo").default(true),
  createdAt: timestamp("created_at").defaultNow()
});

// Tabla para rutinas (plantillas de entrenamiento)
export const rutinas = pgTable("rutinas", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  descripcion: text("descripcion"),
  objetivo: text("objetivo").notNull(), // "fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"
  nivelDificultad: text("nivel_dificultad").notNull(), // "principiante", "intermedio", "avanzado"
  duracionSemanas: integer("duracion_semanas").default(4),
  duracionDias: integer("duracion_dias").default(15), // 15 o 30 días
  diasPorSemana: integer("dias_por_semana").default(3),
  tiempoEstimado: integer("tiempo_estimado"), // en minutos
  equipoNecesario: json("equipo_necesario").$type<string[]>().default([]),
  notasAdicionales: text("notas_adicionales"),
  creadoPor: integer("creado_por").references(() => users.id).notNull(),
  activa: boolean("activa").default(true),
  createdAt: timestamp("created_at").defaultNow()
});

// Tabla para ejercicios dentro de rutinas
export const rutinaEjercicios = pgTable("rutina_ejercicios", {
  id: serial("id").primaryKey(),
  rutinaId: integer("rutina_id").references(() => rutinas.id).notNull(),
  ejercicioId: integer("ejercicio_id").references(() => ejercicios.id).notNull(),
  dia: integer("dia").notNull(), // Día de la semana (1-7)
  orden: integer("orden").notNull(), // Orden del ejercicio en el día
  series: integer("series").notNull(),
  repeticiones: text("repeticiones"), // "12", "8-10", "hasta fallo"
  peso: text("peso"), // "bodyweight", "15kg", "progresivo"
  descanso: integer("descanso"), // segundos de descanso
  notas: text("notas"), // notas específicas para este ejercicio en esta rutina
  tiempoEjecucion: integer("tiempo_ejecucion") // para ejercicios de cardio (segundos)
});

// Tabla para asignación de rutinas a usuarios
export const rutinaAsignada = pgTable("rutina_asignada", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  rutinaId: integer("rutina_id").references(() => rutinas.id).notNull(),
  entrenadorId: integer("entrenador_id").references(() => users.id).notNull(),
  fechaAsignacion: timestamp("fecha_asignacion").defaultNow(),
  fechaInicio: timestamp("fecha_inicio"),
  fechaFin: timestamp("fecha_fin"),
  activa: boolean("activa").default(true),
  progreso: json("progreso").$type<{
    semanaActual: number;
    diasCompletados: number[];
    ultimaActividad: string;
  }>()
});

// Tabla para seguimiento de entrenamientos completados
export const entrenamientoCompletado = pgTable("entrenamiento_completado", {
  id: serial("id").primaryKey(),
  usuarioId: integer("usuario_id").references(() => users.id).notNull(),
  rutinaAsignadaId: integer("rutina_asignada_id").references(() => rutinaAsignada.id).notNull(),
  ejercicioId: integer("ejercicio_id").references(() => ejercicios.id).notNull(),
  fecha: timestamp("fecha").defaultNow(),
  seriesCompletadas: integer("series_completadas"),
  repeticionesReales: json("repeticiones_reales").$type<number[]>(), // [12, 10, 8] por ejemplo
  pesoUtilizado: json("peso_utilizado").$type<number[]>(), // [50, 50, 45] por ejemplo
  tiempoTotal: integer("tiempo_total"), // en segundos
  dificultadPercibida: integer("dificultad_percibida"), // escala 1-10
  notas: text("notas"),
  completado: boolean("completado").default(true)
});

// Esquemas de inserción
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true
});

export const extendedUserSchema = insertUserSchema.extend({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  confirmPassword: z.string().min(6, "Confirma tu contraseña"),
  nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  telefono: z.string().min(10, "El teléfono debe tener al menos 10 dígitos"),
  edad: z.number().min(16, "Debes ser mayor de 16 años").max(100, "Edad máxima 100 años").optional(),
  peso: z.string().min(1, "El peso es requerido").refine((val) => !isNaN(Number(val)) && Number(val) > 0, "Peso inválido").optional(),
  altura: z.number().min(100, "Altura mínima 100 cm").max(250, "Altura máxima 250 cm").optional(),
  nivelActividad: z.enum(["sedentario", "ligero", "moderado", "activo", "muy_activo"], {
    errorMap: () => ({ message: "Selecciona tu nivel de actividad" })
  }).optional(),
  objetivo: z.enum(["ganar_musculo", "perder_peso", "mantenimiento", "resistencia"], {
    errorMap: () => ({ message: "Selecciona tu objetivo" })
  }).optional(),
  experiencia: z.enum(["principiante", "intermedio", "avanzado"], {
    errorMap: () => ({ message: "Selecciona tu nivel de experiencia" })
  }).optional(),
  entrenamientosPorSemana: z.number().min(1, "Mínimo 1 entrenamiento").max(7, "Máximo 7 entrenamientos").optional(),
  lesiones: z.string().optional(),
  planMembresia: z.enum(["mensual", "trimestral", "semestral"], {
    errorMap: () => ({ message: "Selecciona un plan de membresía" })
  }),
  registroCompleto: z.boolean().optional()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"]
});



export const insertDietaSchema = createInsertSchema(dietas).omit({
  id: true,
  createdAt: true
}).extend({
  nombre: z.string().min(1, "El nombre es requerido").max(100, "El nombre es muy largo"),
  descripcion: z.string().optional().nullable(),
  objetivoCaloriasdiarias: z.number().min(800, "Mínimo 800 calorías").max(5000, "Máximo 5000 calorías").optional(),
  duracionDias: z.number().min(7).max(30).optional().default(15),
  notasAdicionales: z.string().optional().nullable(),
  creadoPor: z.number().min(1, "ID de creador inválido"),
  comidas: z.array(z.object({
    tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"], {
      errorMap: () => ({ message: "Tipo de comida inválido" })
    }),
    nombre: z.string().min(1, "El nombre de la comida es requerido"),
    calorias: z.number().min(0, "Las calorías no pueden ser negativas").optional().default(0),
    proteinas: z.number().min(0, "Las proteínas no pueden ser negativas").optional().default(0),
    carbohidratos: z.number().min(0, "Los carbohidratos no pueden ser negativas").optional().default(0),
    grasas: z.number().min(0, "Las grasas no pueden ser negativas").optional().default(0),
    ingredientes: z.array(z.string()).default([]),
    instrucciones: z.string().optional().default(""),
    dia: z.number().min(1, "Día inválido").max(7, "Día inválido")
  })).min(1, "Debe incluir al menos una comida")
});

export const insertProgresoSchema = z.object({
  usuarioId: z.number(),
  fecha: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (typeof val === 'string') {
      return new Date(val);
    }
    return val || new Date();
  }),
  peso: z.string().min(1, "El peso es requerido"),
  porcentajeGrasa: z.string().optional().nullable(),
  masa_muscular: z.string().optional().nullable(),
  notas: z.string().optional().nullable(),
  fotos: z.array(z.string()).default([]),
  medidas: z.object({
    pecho: z.string().optional().nullable(),
    cintura: z.string().optional().nullable(),
    cadera: z.string().optional().nullable(),
    brazo: z.string().optional().nullable(),
    muslo: z.string().optional().nullable()
  }).optional().nullable()
});

export const insertMensajeSchema = createInsertSchema(mensajes).omit({
  id: true,
  fechaEnvio: true
}).extend({
  mensaje: z.string().optional(),
  tipo: z.enum(["texto", "imagen", "video"]).default("texto"),
  archivoUrl: z.string().optional(),
  nombreArchivo: z.string().optional(),
  tamañoArchivo: z.number().optional()
});

export const insertRutinaCompletadaSchema = createInsertSchema(rutinaCompletada).omit({
  id: true,
  createdAt: true
});

export const insertDietaCompletadaSchema = createInsertSchema(dietaCompletada).omit({
  id: true,
  fechaCompletado: true
});

export const insertNotificacionSchema = createInsertSchema(notificaciones).omit({
  id: true,
  createdAt: true
});

export const insertSesionUsuarioSchema = createInsertSchema(sesionesUsuario).omit({
  id: true,
  fecha: true,
  ultimaActividad: true
});

// Schema para selecciones de planes
export const insertSeleccionPlanSchema = createInsertSchema(seleccionesPlanes).omit({
  id: true,
  fechaSeleccion: true,
  fechaExpiracion: true
}).extend({
  usuarioId: z.number().min(1, "ID de usuario inválido"),
  planSeleccionado: z.enum(["mensual", "trimestral", "semestral"], {
    errorMap: () => ({ message: "Plan inválido" })
  }),
  tipoFlujo: z.enum(["pago_inicial", "renovacion"], {
    errorMap: () => ({ message: "Tipo de flujo inválido" })
  }),
  sessionId: z.string().optional()
});

// Schemas para ejercicios
export const insertEjercicioSchema = createInsertSchema(ejercicios).omit({
  id: true,
  createdAt: true
}).extend({
  nombre: z.string().min(1, "El nombre es requerido").max(100, "El nombre es muy largo"),
  descripcion: z.string().optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", 
    "biceps", "triceps", "antebrazos",
    "cuadriceps", "isquiotibiales", "gluteos", "pantorrillas",
    "abdomen", "oblicuos", "zona_lumbar", "core", "cardio"
  ], {
    errorMap: () => ({ message: "Categoría inválida" })
  }),
  tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "resistencia"], {
    errorMap: () => ({ message: "Tipo de ejercicio inválido" })
  }),
  equipoNecesario: z.array(z.string()).default([]),
  instrucciones: z.string().optional(),
  musculosPrimarios: z.array(z.string()).default([]),
  musculosSecundarios: z.array(z.string()).default([]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"], {
    errorMap: () => ({ message: "Nivel de dificultad inválido" })
  }),
  videoUrl: z.string().url().optional().or(z.literal("")),
  imagenUrl: z.string().url().optional().or(z.literal("")),
  creadoPor: z.number().min(1, "ID de creador inválido")
});

// Schema para rutinas
export const insertRutinaSchema = createInsertSchema(rutinas).omit({
  id: true,
  createdAt: true
}).extend({
  nombre: z.string().min(1, "El nombre es requerido").max(100, "El nombre es muy largo"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general", "tonificacion"], {
    errorMap: () => ({ message: "Objetivo inválido" })
  }),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"], {
    errorMap: () => ({ message: "Nivel de dificultad inválido" })
  }),
  duracionSemanas: z.number().min(1).max(52).default(4),
  duracionDias: z.number().refine((val) => val === 15 || val === 30, {
    message: "La duración debe ser 15 o 30 días"
  }).default(15),
  diasPorSemana: z.number().min(1).max(7).default(3),
  tiempoEstimado: z.number().min(15).max(300).optional(),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional().nullable(),
  creadoPor: z.number().min(1, "ID de creador inválido"),
  ejercicios: z.array(z.object({
    ejercicioId: z.number().min(1),
    dia: z.number().min(1).max(30), // Cambiado a 30 días máximo
    orden: z.number().min(1),
    series: z.number().min(1).max(10),
    repeticiones: z.string().min(1, "Las repeticiones son requeridas"),
    peso: z.string().optional().default("bodyweight"),
    descanso: z.number().min(30).max(600).optional(),
    notas: z.string().optional(),
    tiempoEjecucion: z.number().optional()
  })).min(1, "Debe incluir al menos un ejercicio")
});



export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres")
});

export const registerSchema = insertUserSchema.extend({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"]
});

// Tipos
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type ExtendedUser = z.infer<typeof extendedUserSchema>;
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;



export type Dieta = typeof dietas.$inferSelect;
export type InsertDieta = z.infer<typeof insertDietaSchema>;

export type Progreso = typeof progreso.$inferSelect;
export type InsertProgreso = z.infer<typeof insertProgresoSchema>;

export type Mensaje = typeof mensajes.$inferSelect;
export type InsertMensaje = z.infer<typeof insertMensajeSchema>;

export type DietaCompletada = typeof dietaCompletada.$inferSelect;
export type InsertDietaCompletada = z.infer<typeof insertDietaCompletadaSchema>;



export type CalendarioEvento = typeof calendarioEventos.$inferSelect;

export type Notificacion = typeof notificaciones.$inferSelect;
export type InsertNotificacion = z.infer<typeof insertNotificacionSchema>;

export type SesionUsuario = typeof sesionesUsuario.$inferSelect;
export type InsertSesionUsuario = z.infer<typeof insertSesionUsuarioSchema>;

export type Ejercicio = typeof ejercicios.$inferSelect;
export type InsertEjercicio = z.infer<typeof insertEjercicioSchema>;

export type Rutina = typeof rutinas.$inferSelect;
export type InsertRutina = z.infer<typeof insertRutinaSchema>;

export type RutinaEjercicio = typeof rutinaEjercicios.$inferSelect;
export type RutinaAsignada = typeof rutinaAsignada.$inferSelect;

// Schemas para pagos
export const insertPagoSchema = createInsertSchema(pagos).omit({
  id: true,
  createdAt: true,
  updatedAt: true
}).extend({
  monto: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, "El monto debe ser un número positivo"),
  planMembresia: z.enum(["mensual", "trimestral", "semestral"], {
    errorMap: () => ({ message: "Plan de membresía inválido" })
  }),
  estado: z.enum(["pending", "completed", "failed", "cancelled"]).default("pending")
});

export type Pago = typeof pagos.$inferSelect;
export type InsertPago = z.infer<typeof insertPagoSchema>;
