import { 
  users, categorias, ejercicios, rutinas, rutinaAsignada, dietas, dietaAsignada, dietaCompletada, 
  progreso, mensajes, rutinaCompletada, calendarioEventos, notificaciones, sesionesUsuario,
  type User, type InsertUser, type Categoria, type InsertCategoria,
  type Ejercicio, type InsertEjercicio, type Rutina, type InsertRutina, 
  type Dieta, type InsertDieta, type Progreso, type InsertProgreso, 
  type Mensaje, type InsertMensaje, type DietaCompletada, type RutinaCompletada, type CalendarioEvento,
  type Notificacion, type InsertNotificacion, type SesionUsuario
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";
import { and, eq } from "drizzle-orm";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  sessionStore: any;

  // Usuarios
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  getUsuarios(): Promise<User[]>;

  // Categorías
  getCategorias(): Promise<Categoria[]>;
  getCategoria(id: number): Promise<Categoria | undefined>;
  createCategoria(categoria: InsertCategoria): Promise<Categoria>;
  updateCategoria(id: number, categoria: InsertCategoria): Promise<Categoria | undefined>;
  deleteCategoria(id: number): Promise<Categoria | undefined>;

  // Ejercicios
  getEjercicios(filters?: { parteCuerpo?: string; dificultad?: string; equipamiento?: string }): Promise<Ejercicio[]>;
  getEjercicio(id: number): Promise<Ejercicio | undefined>;
  createEjercicio(ejercicio: InsertEjercicio): Promise<Ejercicio>;
  updateEjercicio(id: number, ejercicio: InsertEjercicio): Promise<Ejercicio | undefined>;
  deleteEjercicio(id: number): Promise<Ejercicio | undefined>;

  // Rutinas
  getRutinas(): Promise<Rutina[]>;
  getRutina(id: number): Promise<Rutina | undefined>;
  createRutina(rutina: InsertRutina): Promise<Rutina>;
  updateRutina(id: number, rutina: InsertRutina): Promise<Rutina | undefined>;
  deleteRutina(id: number): Promise<Rutina | undefined>;
  getRutinasUsuario(usuarioId: number): Promise<any[]>;
  asignarRutina(data: { usuarioId: number; rutinaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any>;

  // Dietas
  getDietas(): Promise<Dieta[]>;
  getDieta(id: number): Promise<Dieta | undefined>;
  createDieta(dieta: InsertDieta): Promise<Dieta>;
  getDietasUsuario(usuarioId: number): Promise<any[]>;
  asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any>;

  // Dietas completadas
  getDietasCompletadas(usuarioId: number): Promise<any[]>;
  marcarDietaCompletada(data: { usuarioId: number; dietaAsignadaId: number; fecha: Date; completada: boolean; notas?: string | null }): Promise<any>;

  // Rutinas completadas
  getRutinasCompletadas(usuarioId: number): Promise<any[]>;
  marcarRutinaCompletada(data: { usuarioId: number; rutinaAsignadaId: number; fecha: Date; completada: boolean; ejerciciosCompletados?: any[]; tiempoTotal?: number; notas?: string | null }): Promise<any>;
  iniciarRutina(usuarioId: number, rutinaAsignadaId: number): Promise<any>;
  actualizarEjercicioCompletado(rutinaCompletadaId: number, ejercicioId: number, completado: boolean): Promise<any>;

  // Progreso
  getProgreso(usuarioId: number): Promise<Progreso[]>;
  createProgreso(progreso: InsertProgreso): Promise<Progreso>;
  updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso>;
  deleteProgreso(id: number, userId: number): Promise<Progreso | undefined>;

  // Mensajes
  getMensajes(conversacionId: string): Promise<Mensaje[]>;
  createMensaje(mensaje: InsertMensaje): Promise<Mensaje>;

  // Dashboard y estadísticas
  getDashboardStats(usuarioId: number): Promise<any>;
  getEventosCalendario(usuarioId: number, fecha?: string): Promise<CalendarioEvento[]>;

  // Notificaciones
  getNotificaciones(usuarioId: number): Promise<Notificacion[]>;
  createNotificacion(notificacion: InsertNotificacion): Promise<Notificacion>;
  marcarNotificacionLeida(id: number, usuarioId: number): Promise<void>;
  eliminarNotificacion(id: number, usuarioId: number): Promise<void>;
  contarNotificacionesNoLeidas(usuarioId: number): Promise<number>;

  getConversacionesEntrenador(entrenadorId: number): Promise<any[]>;
  marcarMensajesComoLeidos(conversacionId: string, usuarioId: number): Promise<void>;
  iniciarConversacionConUsuario(entrenadorId: number, usuarioId: number, mensajeInicial: string): Promise<any>;

  // Crear o actualizar sesión de usuario
  registrarSesionUsuario(usuarioId: number): Promise<any | null>;

  // Marcar día como activo después de 1 minuto
  marcarDiaActivo(usuarioId: number): Promise<void>;

  // Obtener días activos del usuario
  getDiasActivos(usuarioId: number): Promise<number>;

  // Obtener racha de días activos (días consecutivos)
  getRachaDiasActivos(usuarioId: number): Promise<number>;

  getMensajesNoLeidosCount(userId: number): Promise<number>;

  // Obtener sesiones de login de la última semana
  getSesionesUsuarioSemana(usuarioId: number): Promise<{ fecha: string; activo: boolean }[]>;

   // Obtener todos los mensajes no leídos
  getMensajesNoLeidosTodos(entrenadorId: number): Promise<Record<number, number>>;

  eliminarAsignacionesDieta(dietaId: number): Promise<any>;
  eliminarDieta(dietaId: number): Promise<Dieta | undefined>;

  desactivarDietaAsignada(asignacionId: number): Promise<any>;
  activarDietaAsignada(asignacionId: number): Promise<any>;

  actualizarDieta(dietaId: number, data: Partial<Pick<Dieta, 'nombre' | 'descripcion' | 'objetivoCaloriasdiarias' | 'duracionDias' | 'comidas'| 'notasAdicionales'>>): Promise<Dieta>;
  getDietasAsignaciones(): Promise<any[]>;
  desasignarDieta(usuarioId: number, dietaId: number): Promise<any>;

  getDietaAsignadaActiva(usuarioId: number, dietaId: number): Promise<any>;
}

export class MemStorage implements IStorage {
  sessionStore: any;

  private users: Map<number, User>;
  private categorias: Map<number, Categoria>;
  private ejercicios: Map<number, Ejercicio>;
  private rutinas: Map<number, Rutina>;
  private rutinasAsignadas: Map<number, any>;
  private rutinasCompletadas: Map<number, any>;
  private dietas: Map<number, Dieta>;
  private dietasAsignadas: Map<number, any>;
  private dietasCompletadas: Map<number, any>;
  private progresos: Map<number, Progreso>;
  private mensajes: Map<number, Mensaje>;
  private eventos: Map<number, CalendarioEvento>;
  private notificaciones: Map<number, Notificacion>;
  private sesionesUsuario: Map<number, any>; // Map to store user sessions

  private currentUserId: number = 1;
  private currentCategoriaId: number = 1;
  private currentEjercicioId: number = 1;
  private currentRutinaId: number = 1;
  private currentRutinaAsignadaId: number = 1;
  private currentRutinaCompletadaId: number = 1;
  private currentDietaId: number = 1;
  private currentDietaAsignadaId: number = 1;
  private currentDietaCompletadaId: number = 1;
  private currentProgresoId: number = 1;
  private currentMensajeId: number = 1;
  private currentEventoId: number = 1;
  private currentNotificacionId: number = 1;
  private currentSesionUsuarioId: number = 1; // ID for session

  constructor() {
    this.sessionStore = new MemoryStore({ checkPeriod: 86400000 });
    this.users = new Map();
    this.categorias = new Map();
    this.ejercicios = new Map();
    this.rutinas = new Map();
    this.rutinasAsignadas = new Map();
    this.rutinasCompletadas = new Map();
    this.dietas = new Map();
    this.dietasAsignadas = new Map();
    this.dietasCompletadas = new Map();
    this.progresos = new Map();
    this.mensajes = new Map();
    this.eventos = new Map();
    this.notificaciones = new Map();
    this.sesionesUsuario = new Map(); // Initialize user sessions

    this.initializeDefaultData();
    this.createSampleNotifications();
    this.createSampleMessages();

    // Ejecutar limpieza automática cada 24 horas
    setInterval(() => {
      this.limpiarMensajesAntiguos();
    }, 24 * 60 * 60 * 1000);
  }

  private limpiarMensajesAntiguos(): void {
    const hace15Dias = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);

    Array.from(this.mensajes.entries()).forEach(([id, mensaje]) => {
      if (mensaje.fechaEnvio < hace15Dias) {
        this.mensajes.delete(id);
        console.log(`Mensaje ${id} eliminado automáticamente por antigüedad`);
      }
    });
  }

  private initializeDefaultData() {
    // Crear cuenta de entrenador por defecto
    // Contraseña: trainer123 (será hasheada correctamente)
    const trainerUser: User = {
      id: 999,
      email: "entrenador@nextlevelfitness.com",
      password: "bb56e4c31dc84ce81d391bd6bdcae8d0588a9c27bf9732a465a81838189b2d707ab3b8e98a29fa2534c8261d83b0dd10457ba7d41d8cc78c010d01cc2ccc866a.d4f939d200b976ae7467560a01a43933", // hash de "admin123"
      nombre: "Entrenador NextLevel",
      rol: "entrenador",
      planMembresia: "premium",
      telefono: "+34 600 000 000",
      createdAt: new Date(),
      edad: 30,
      peso: "75.0",
      altura: 175,
      nivelActividad: "muy_activo",
      objetivo: "mantenimiento",
      experiencia: "avanzado",
      entrenamientosPorSemana: 6,
      lesiones: null,
      registroCompleto: true
    };
    this.users.set(999, trainerUser);

    // Crear usuario de prueba con tu email
    const testUser: User = {
      id: 1000,
      email: "cmojarro.enrique@icloud.com",
      password: "ad3119f2844bf9ca3b9ea84cc6580b96674fdb0ad9b788e13abbc3eda1438c7a8b0439177d3e335a61c528aa69c9313706cddbfc207b45d1b2a716c560223596.2cad6a72bf0250a9a4acf69df3b8b1fb", // hash de "123456"
      nombre: "Usuario Prueba",
      rol: "usuario",
      planMembresia: "gratuito",
      telefono: null,
      createdAt: new Date(),
      edad: 25,
      peso: "70",
      altura: 175,
      nivelActividad: "medio",
      objetivo: "perder_peso",
      experiencia: "principiante",
      entrenamientosPorSemana: 3,
      lesiones: null,
      registroCompleto: true
    };
    this.users.set(1000, testUser);

    // Crear categorías predeterminadas con diseño moderno
    const categoriasDefault = [
      {
        nombre: "Cardio",
        descripcion: "Ejercicios cardiovasculares para mejorar la resistencia",
        icono: "🏃",
        imagenUrl: null,
        color: "bg-red-100 text-red-800"
      },
      {
        nombre: "Fuerza",
        descripcion: "Ejercicios de fuerza y resistencia muscular",
        icono: "💪",
        imagenUrl: null,
        color: "bg-blue-100 text-blue-800"
      },
      {
        nombre: "Flexibilidad", 
        descripcion: "Ejercicios de estiramiento y movilidad",
        icono: "🧘",
        imagenUrl: null,
        color: "bg-green-100 text-green-800"
      },
      {
        nombre: "HIIT",
        descripcion: "Entrenamiento de alta intensidad por intervalos",
        icono: "⚡",
        imagenUrl: null,
        color: "bg-orange-100 text-orange-800"
      },
      {
        nombre: "Core",
        descripcion: "Ejercicios para fortalecer el núcleo corporal",
        icono: "⭐",
        imagenUrl: null,
        color: "bg-purple-100 text-purple-800"
      },
      {
        nombre: "Yoga",
        descripcion: "Ejercicios de yoga y relajación",
        icono: "🕉️",
        imagenUrl: null,
        color: "bg-teal-100 text-teal-800"
      }
    ];

    categoriasDefault.forEach(categoria => {
      this.createCategoria({
        ...categoria,
        descripcion: categoria.descripcion || null,
        activa: true
      });
    });

    // Crear ejercicios predeterminados con datos realistas
    const ejerciciosDefault = [
      // Ejercicios de Cardio
      {
        nombre: "Correr en el lugar",
        descripcion: "Ejercicio cardiovascular básico para mejorar la resistencia",
        instrucciones: "Corre en el mismo lugar levantando las rodillas a la altura de la cadera, mantén un ritmo constante",
        categoriaId: 1, // Cardio
        parteCuerpo: "piernas",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 20,
        repeticiones: null,
        series: 1,
        descanso: 0,
        calorias: 180,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Jumping Jacks",
        descripcion: "Ejercicio de cardio completo que activa todo el cuerpo",
        instrucciones: "Salta abriendo piernas y brazos simultáneamente, luego vuelve a la posición inicial",
        categoriaId: 1, // Cardio
        parteCuerpo: "cuerpo completo",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 15,
        repeticiones: 30,
        series: 3,
        descanso: 30,
        calorias: 120,
        imagenUrl: null,
        videoUrl: null
      },
      // Ejercicios de Fuerza
      {
        nombre: "Push-Ups",
        descripcion: "Flexiones clásicas para fortalecer pecho, hombros y tríceps",
        instrucciones: "Desde posición de plancha, baja el pecho hasta casi tocar el suelo y empuja hacia arriba",
        categoriaId: 2, // Fuerza
        parteCuerpo: "pecho",
        dificultad: "intermedio",
        equipamiento: "sin equipamiento",
        duracion: 10,
        repeticiones: 15,
        series: 3,
        descanso: 60,
        calorias: 85,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Squats",
        descripcion: "Sentadillas para fortalecer piernas y glúteos",
        instrucciones: "Baja como si te fueras a sentar, mantén la espalda recta y empuja hacia arriba",
        categoriaId: 2, // Fuerza
        parteCuerpo: "piernas",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 12,
        repeticiones: 20,
        series: 3,
        descanso: 45,
        calorias: 95,
        imagenUrl: null,
        videoUrl: null
      },
      // Ejercicios de Flexibilidad
      {
        nombre: "Estiramiento de Cuádriceps",
        descripcion: "Estiramiento para mejorar la flexibilidad de las piernas",
        instrucciones: "De pie, lleva el talón hacia el glúteo y mantén la posición",
        categoriaId: 3, // Flexibilidad
        parteCuerpo: "piernas",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 5,
        repeticiones: null,
        series: 2,
        descanso: 10,
        calorias: 15,
        imagenUrl: null,
        videoUrl: null
      },
      // Ejercicios HIIT
      {
        nombre: "Burpees",
        descripcion: "Ejercicio de alta intensidad que combina fuerza y cardio",
        instrucciones: "Desde posición de pie, baja a cuclillas, salta hacia atrás, haz flexión y salta arriba",
        categoriaId: 4, // HIIT
        parteCuerpo: "cuerpo completo",
        dificultad: "avanzado",
        equipamiento: "sin equipamiento",
        duracion: 8,
        repeticiones: 10,
        series: 4,
        descanso: 90,
        calorias: 150,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Mountain Climbers",
        descripcion: "Ejercicio dinámico de alta intensidad para core y cardio",
        instrucciones: "En posición de plancha, alterna llevando las rodillas al pecho rápidamente",
        categoriaId: 4, // HIIT
        parteCuerpo: "core",
        dificultad: "intermedio",
        equipamiento: "sin equipamiento",
        duracion: 6,
        repeticiones: 20,
        series: 3,
        descanso: 60,
        calorias: 110,
        imagenUrl: null,
        videoUrl: null
      },
      // Ejercicios de Core
      {
        nombre: "Plancha",
        descripcion: "Ejercicio isométrico fundamental para fortalecer el núcleo",
        instrucciones: "Mantén el cuerpo recto desde cabeza hasta pies, apoyado en antebrazos",
        categoriaId: 5, // Core
        parteCuerpo: "core",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 3,
        repeticiones: null,
        series: 3,
        descanso: 30,
        calorias: 45,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Crunches",
        descripcion: "Abdominales clásicos para fortalecer el core",
        instrucciones: "Acostado boca arriba, eleva el torso hacia las rodillas contraiendo el abdomen",
        categoriaId: 5, // Core
        parteCuerpo: "abdomen",
        dificultad: "principiante",
        equipamiento: "sin equipamiento",
        duracion: 8,
        repeticiones: 25,
        series: 3,
        descanso: 45,
        calorias: 65,
        imagenUrl: null,
        videoUrl: null
      },
      // Ejercicios de Yoga
      {
        nombre: "Perro Boca Abajo",
        descripcion: "Postura clásica de yoga para estiramiento completo",
        instrucciones: "Forma una V invertida con tu cuerpo, manos y pies apoyados en el suelo",
        categoriaId: 6, // Yoga
        parteCuerpo: "cuerpo completo",
        dificultad: "principiante",
        equipamiento: "esterilla",
        duracion: 5,
        repeticiones: null,
        series: 1,
        descanso: 0,
        calorias: 25,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Warrior Pose",
        descripcion: "Postura de guerrero para fortalecer piernas y mejorar flexibilidad",
        instrucciones: "De pie, da un paso grande hacia atrás, flexiona la pierna delantera y extiende los brazos hacia arriba",
        categoriaId: 6, // Yoga
        parteCuerpo: "piernas",
        dificultad: "intermedio",
        equipamiento: "esterilla",
        duracion: 8,
        repeticiones: null,
        series: 2,
        descanso: 15,
        calorias: 35,
        imagenUrl: null,
        videoUrl: null
      }
    ];

    ejerciciosDefault.forEach(ejercicio => {
      this.createEjercicio(ejercicio);
    });
  }

  private async createSampleMessages() {
    // Crear algunos mensajes de prueba entre el usuario y el entrenador
    const sampleMessages = [
      {
        conversacionId: "1000-999",
        remitenteId: 999,
        destinatarioId: 1000,
        mensaje: "¡Hola! Soy tu entrenador personal. Estoy aquí para ayudarte a alcanzar tus objetivos fitness.",
        tipo: "texto" as const
      },
      {
        conversacionId: "1000-999",
        remitenteId: 999,
        destinatarioId: 1000,
        mensaje: "He revisado tu perfil y veo que quieres perder peso. Te ayudaré a crear un plan personalizado.",
        tipo: "texto" as const
      }
    ];

    for (const msgData of sampleMessages) {
      await this.createMensaje(msgData);
    }
  }

  private async createSampleNotifications() {
    // Crear notificaciones de prueba para el usuario 1000
    const notificaciones = [
      {
        usuarioId: 1000,
        tipo: "bienvenida",
        titulo: "¡Bienvenido a NextLevel Fitness!",
        mensaje: "Estamos emocionados de tenerte aquí. Comienza tu viaje fitness hoy mismo.",
        leida: false
      },
      {
        usuarioId: 1000,
        tipo: "recordatorio",
        titulo: "Hora de entrenar",
        mensaje: "No olvides completar tu rutina de hoy. ¡Tu cuerpo te lo agradecerá!",
        leida: false
      },
      {
        usuarioId: 1000,
        tipo: "progreso",
        titulo: "¡Excelente progreso!",
        mensaje: "Has completado 5 entrenamientos esta semana. ¡Sigue así!",
        leida: false
      }
    ];

    for (const notif of notificaciones) {
      await this.createNotificacion(notif);
    }
  }

  // Implementación de métodos de usuarios
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { 
      ...insertUser, 
      id,
      createdAt: new Date(),
      registroCompleto: false
    };
    this.users.set(id, user);

    // Si no es entrenador, crear mensaje inicial automático del entrenador
    if (insertUser.rol !== "entrenador") {
      const entrenadorId = 999; // ID del entrenador principal

      // Initial trainer message
      await this.iniciarConversacionConUsuario(
        entrenadorId,
        id,
        `¡Hola ${insertUser.nombre}! Soy tu entrenador personal. Estoy aquí para ayudarte a alcanzar tus objetivos fitness.`
      );

      // Second trainer message based on user objective
      await this.iniciarConversacionConUsuario(
        entrenadorId,
        id,
        `He revisado tu perfil y veo que quieres ${insertUser.objetivo}. Te ayudaré a crear un plan personalizado.`
      );
    }

    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const updatedUser = { ...user, ...data };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getUsuarios(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Implementación de métodos de categorías
  async getCategorias(): Promise<Categoria[]> {
    return Array.from(this.categorias.values()).filter(c => c.activa);
  }

  async getCategoria(id: number): Promise<Categoria | undefined> {
    return this.categorias.get(id);
  }

  async createCategoria(insertCategoria: InsertCategoria): Promise<Categoria> {
    const id = this.currentCategoriaId++;
    const categoria: Categoria = { 
      ...insertCategoria, 
      id,
      createdAt: new Date(),
      activa: true
    };
    this.categorias.set(id, categoria);
    return categoria;
  }

  async updateCategoria(id: number, data: InsertCategoria): Promise<Categoria | undefined> {
    const categoria = this.categorias.get(id);
    if (!categoria) {
      return undefined;
    }

    const updatedCategoria: Categoria = {
      ...categoria,
      ...data
    };

    this.categorias.set(id, updatedCategoria);
    return updatedCategoria;
  }

  async deleteCategoria(id: number): Promise<Categoria | undefined> {
    const categoria = this.categorias.get(id);
    if (!categoria) {
      return undefined;
    }

    // Marcar como inactiva en lugar de eliminar
    categoria.activa = false;
    this.categorias.set(id, categoria);
    return categoria;
  }

  // Implementación de métodos de ejercicios
  async getEjercicios(filters?: { parteCuerpo?: string; dificultad?: string; equipamiento?: string }): Promise<Ejercicio[]> {
    let ejercicios = Array.from(this.ejercicios.values());

    if (filters?.parteCuerpo) {
      ejercicios = ejercicios.filter(e => e.parteCuerpo === filters.parteCuerpo);
    }

    if (filters?.dificultad) {
      ejercicios = ejercicios.filter(e => e.dificultad === filters.dificultad);
    }

    if (filters?.equipamiento) {
      ejercicios = ejercicios.filter(e => e.equipamiento === filters.equipamiento);
    }

    return ejercicios;
  }

  async getEjercicio(id: number): Promise<Ejercicio | undefined> {
    return this.ejercicios.get(id);
  }

  async createEjercicio(insertEjercicio: InsertEjercicio): Promise<Ejercicio> {
    const id = this.currentEjercicioId++;
    const ejercicio: Ejercicio = { 
      ...insertEjercicio, 
      id,
      createdAt: new Date()
    };
    this.ejercicios.set(id, ejercicio);
    return ejercicio;
  }

  async updateEjercicio(id: number, data: InsertEjercicio): Promise<Ejercicio | undefined> {
    const ejercicio = this.ejercicios.get(id);
    if (!ejercicio) {
      return undefined;
    }

    const updatedEjercicio: Ejercicio = {
      ...ejercicio,
      ...data
    };

    this.ejercicios.set(id, updatedEjercicio);
    return updatedEjercicio;
  }

  async deleteEjercicio(id: number): Promise<Ejercicio | undefined> {
    const ejercicio = this.ejercicios.get(id);
    if (!ejercicio) {
      return undefined;
    }

    this.ejercicios.delete(id);
    return ejercicio;
  }

  // Implementación básica de otros métodos requeridos (rutinas, dietas, etc.)
  async getRutinas(): Promise<Rutina[]> {
    return Array.from(this.rutinas.values());
  }

  async getRutina(id: number): Promise<Rutina | undefined> {
    return this.rutinas.get(id);
  }

  async createRutina(insertRutina: InsertRutina): Promise<Rutina> {
    const id = this.currentRutinaId++;
    const rutina: Rutina = { 
      ...insertRutina, 
      id,
      createdAt: new Date()
    };
    this.rutinas.set(id, rutina);
    return rutina;
  }

  async updateRutina(id: number, data: InsertRutina): Promise<Rutina | undefined> {
    const rutina = this.rutinas.get(id);
    if (!rutina) {
      return undefined;
    }

    const updatedRutina: Rutina = {
      ...rutina,
      ...data
    };

    this.rutinas.set(id, updatedRutina);
    return updatedRutina;
  }

  async deleteRutina(id: number): Promise<Rutina | undefined> {
    const rutina = this.rutinas.get(id);
    if (!rutina) {
      return undefined;
    }

    this.rutinas.delete(id);
    return rutina;
  }

  async getRutinasUsuario(usuarioId: number): Promise<any[]> {
    return Array.from(this.rutinasAsignadas.values()).filter(ra => ra.usuarioId === usuarioId);
  }

  async asignarRutina(data: { usuarioId: number; rutinaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const id = this.currentRutinaAsignadaId++;
    const asignacion = {
      id,
      ...data,
      fechaAsignacion: new Date(),
      completada: false,
      progreso: []
    };
    this.rutinasAsignadas.set(id, asignacion);
    return asignacion;
  }

  async getDietas(): Promise<Dieta[]> {
    return Array.from(this.dietas.values());
  }

  async getDieta(id: number): Promise<Dieta | undefined> {
    return this.dietas.get(id);
  }

  async createDieta(insertDieta: InsertDieta): Promise<Dieta> {
    console.log("Intentando crear dieta:", insertDieta);

    // Validar que las comidas sean un array válido
    if (!Array.isArray(insertDieta.comidas)) {
      console.error("Las comidas no son un array válido:", insertDieta.comidas);
      throw new Error("Las comidas deben ser un array");
    }

    // Validar campos requeridos
    if (!insertDieta.nombre || insertDieta.nombre.trim() === "") {
      throw new Error("El nombre de la dieta es requerido");
    }

    if (!insertDieta.objetivoCaloriasdiarias || insertDieta.objetivoCaloriasdiarias <= 0) {
      throw new Error("El objetivo calórico debe ser mayor a 0");
    }

    if (!insertDieta.creadoPor) {
      throw new Error("El ID del creador es requerido");
    }

    // Validar estructura de cada comida
    for (const comida of insertDieta.comidas) {
      if (!comida.nombre || comida.nombre.trim() === "") {
        throw new Error("Todas las comidas deben tener un nombre");
      }
      if (!comida.tipo || !["desayuno", "almuerzo", "merienda", "cena"].includes(comida.tipo)) {
        throw new Error("Tipo de comida inválido");
      }
      if (!comida.dia || comida.dia < 1 || comida.dia > 30) {
        throw new Error("El día debe estar entre 1 y 30");
      }
      if (typeof comida.calorias !== "number" || comida.calorias < 0) {
        throw new Error("Las calorías deben ser un número válido");
      }
    }

    const id = this.currentDietaId++;
    const dieta: Dieta = {
      id,
      ...insertDieta,
      nombre: insertDieta.nombre.trim(),
      descripcion: insertDieta.descripcion?.trim() || null,
      objetivoCaloriasdiarias: insertDieta.objetivoCaloriasdiarias,
      creadoPor: insertDieta.creadoPor,
      comidas: insertDieta.comidas,
      createdAt: new Date(),
      notasAdicionales: insertDieta.notasAdicionales || null
    };

    this.dietas.set(id, dieta);
    return dieta;
  }

  async getDietasUsuario(usuarioId: number): Promise<any[]> {
    return Array.from(this.dietasAsignadas.values()).filter(da => da.usuarioId === usuarioId);
  }

  async getDietaAsignadaActiva(usuarioId: number, dietaId: number): Promise<any> {
    return Array.from(this.dietasAsignadas.values()).find(da => da.usuarioId === usuarioId && da.dietaId === dietaId && da.activa === true);
  }

  async asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const existingAssignment = await this.getDietaAsignadaActiva(data.usuarioId, data.dietaId);
    if (existingAssignment) {
      console.warn(`Dieta ${data.dietaId} ya asignada y activa para usuario ${data.usuarioId}. No se creará una nueva asignación.`);
      return existingAssignment;
    }

    const id = this.currentDietaAsignadaId++;
    const asignacion = {
      id,
      ...data,
      fechaAsignacion: new Date(),
      activa: true
    };
    this.dietasAsignadas.set(id, asignacion);
    console.log(`Nueva asignación creada: Dieta ${data.dietaId} asignada a usuario ${data.usuarioId}`);
    return asignacion;
  }

  async getProgreso(usuarioId: number): Promise<Progreso[]> {
    return Array.from(this.progresos.values()).filter(p => p.usuarioId === usuarioId);
  }

  async createProgreso(insertProgreso: InsertProgreso): Promise<Progreso> {
    const id = this.currentProgresoId++;
    const progreso: Progreso = { 
      ...insertProgreso, 
      id,
      fecha: new Date()
    };
    this.progresos.set(id, progreso);
    return progreso;
  }

  async updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso> {
    const progreso = this.progresos.get(id);
    if (!progreso || progreso.usuarioId !== userId) {
      throw new Error("Progreso no encontrado");
    }

    const updatedProgreso = { ...progreso, ...data };
    this.progresos.set(id, updatedProgreso);
    return updatedProgreso;
  }

  async deleteProgreso(id: number, userId: number): Promise<Progreso | undefined> {
    const progreso = this.progresos.get(id);
    if (!progreso || progreso.usuarioId !== userId) {
      return undefined;
    }

    this.progresos.delete(id);
    return progreso;
  }

  async getMensajes(conversacionId: string): Promise<Mensaje[]> {
    // Eliminar mensajes que tienen más de 15 días
    const hace15Dias = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);

    // Filtrar y eliminar mensajes antiguos
    Array.from(this.mensajes.values()).forEach(mensaje => {
      if (mensaje.conversacionId === conversacionId && mensaje.fechaEnvio < hace15Dias) {
        this.mensajes.delete(mensaje.id);
      }
    });

    const mensajesFiltrados = Array.from(this.mensajes.values())
      .filter(m => m.conversacionId === conversacionId)
      .map(mensaje => {
        // Agregar timestamp para compatibilidad con frontend
        (mensaje as any).timestamp = mensaje.fechaEnvio.toISOString();
        return mensaje;
      })
      .sort((a, b) => a.fechaEnvio.getTime() - b.fechaEnvio.getTime());

    console.log(`Recuperando ${mensajesFiltrados.length} mensajes para conversación ${conversacionId}`);
    return mensajesFiltrados;
  }

  async createMensaje(insertMensaje: InsertMensaje): Promise<Mensaje> {
    const id = this.currentMensajeId++;
    const fechaEnvio = new Date();
    const mensaje: Mensaje = { 
      id,
      conversacionId: insertMensaje.conversacionId,
      remitenteId: insertMensaje.remitenteId,
      destinatarioId: insertMensaje.destinatarioId,
      mensaje: insertMensaje.mensaje || null,
      tipo: insertMensaje.tipo,
      archivoUrl: insertMensaje.archivoUrl || null,
      nombreArchivo: insertMensaje.nombreArchivo || null,
      tamañoArchivo: insertMensaje.tamañoArchivo || null,
      fechaEnvio,
      leido: false
    };

    // Agregar timestamp para compatibilidad con frontend
    (mensaje as any).timestamp = fechaEnvio.toISOString();

    console.log("Guardando mensaje en storage:", mensaje);
    this.mensajes.set(id, mensaje);
    return mensaje;
  }

  async getConversacionesEntrenador(entrenadorId: number) {
    const conversaciones = new Map<string, any>();

    // Obtener todos los mensajes del entrenador
    Array.from(this.mensajes.values()).forEach(mensaje => {
      if (mensaje.remitenteId === entrenadorId || mensaje.destinatarioId === entrenadorId) {
        const conversacionId = mensaje.conversacionId;

        if (!conversaciones.has(conversacionId)) {
          const [usuarioId] = conversacionId.split("-").map(Number);
          const usuario = this.users.get(usuarioId);

          conversaciones.set(conversacionId, {
            conversacionId,
            usuario: usuario ? {
              id: usuario.id,
              nombre: usuario.nombre,
              email: usuario.email
            } : null,
            ultimoMensaje: mensaje,
            mensajesNoLeidos: 0
          });
        } else {
          const conversacion = conversaciones.get(conversacionId);
          if (mensaje.fechaEnvio > conversacion.ultimoMensaje.fechaEnvio) {
            conversacion.ultimoMensaje = mensaje;
          }
        }
      }
    });

    // Contar mensajes no leídos
    conversaciones.forEach((conversacion, conversacionId) => {
      const noLeidos = Array.from(this.mensajes.values()).filter(m => 
        m.conversacionId === conversacionId && 
        m.destinatarioId === entrenadorId && 
        !m.leido
      ).length;
      conversacion.mensajesNoLeidos = noLeidos;
    });

    return Array.from(conversaciones.values()).sort((a, b) => 
      new Date(b.ultimoMensaje.fechaEnvio).getTime() - new Date(a.ultimoMensaje.fechaEnvio).getTime()
    );
  }

  async iniciarConversacionConUsuario(entrenadorId: number, usuarioId: number, mensajeInicial: string) {
    const conversacionId = `${usuarioId}-${entrenadorId}`;

    // Crear mensaje inicial del entrenador
    const nuevoMensaje = await this.createMensaje({
      conversacionId,
      remitenteId: entrenadorId,
      destinatarioId: usuarioId,
      mensaje: mensajeInicial,
      tipo: "texto"
    });

    return nuevoMensaje;
  }

  async marcarMensajesComoLeidos(conversacionId: string, usuarioId: number): Promise<void> {
    const hace15Dias = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);

    Array.from(this.mensajes.values()).forEach(mensaje => {
      if (mensaje.conversacionId === conversacionId && mensaje.destinatarioId === usuarioId) {
        // Marcar como leído
        mensaje.leido = true;
        this.mensajes.set(mensaje.id, mensaje);

        // Si el entrenador vio el mensaje y tiene más de 15 días, eliminarlo
        if (usuarioId === 999 && mensaje.fechaEnvio < hace15Dias) { // 999 es el ID del entrenador
          this.mensajes.delete(mensaje.id);
        }
      }
    });
  }

  async getDashboardStats(usuarioId: number): Promise<any> {
    let rutinasCompletadas = 0;
    let dietasCompletadas = 0;
    let registrosProgreso = 0;
    let diasActivos = 0;
    let rachaDiasActivos = 0;
    try {
      rutinasCompletadas = Array.from(this.rutinasCompletadas.values()).filter(rc => rc.usuarioId === usuarioId).length;
      dietasCompletadas = Array.from(this.dietasCompletadas.values()).filter(dc => dc.usuarioId === usuarioId).length;
      registrosProgreso = Array.from(this.progresos.values()).filter(p => p.usuarioId === usuarioId).length;
      diasActivos = await this.getDiasActivos(usuarioId);
      rachaDiasActivos = await this.getRachaDiasActivos(usuarioId);
    } catch (error) {
        console.error("Error getting dashboard stats:", error);
    }
    return {
        rutinasCompletadas,
        dietasCompletadas,
        registrosProgreso,
        diasActivos,
        rachaDiasActivos,
        caloriasQuemadas: 0, // Placeholder
        tiempoActivo: "0h 0m" // Placeholder
    };
  }

  async getEventosCalendario(usuarioId: number, fecha?: string): Promise<CalendarioEvento[]> {
    return Array.from(this.eventos.values()).filter(e => e.usuarioId === usuarioId);
  }

  async getDietasCompletadas(usuarioId: number): Promise<any[]> {
    return Array.from(this.dietasCompletadas.values()).filter(dc => dc.usuarioId === usuarioId);
  }

  async marcarDietaCompletada(data: { usuarioId: number; dietaAsignadaId: number; fecha: Date; completada: boolean; notas?: string | null }): Promise<any> {
    const id = this.currentDietaCompletadaId++;
    const completada = {
      id,
      ...data,
      fechaCompletado: new Date()
    };
    this.dietasCompletadas.set(id, completada);
    return completada;
  }

  async getRutinasCompletadas(usuarioId: number): Promise<any[]> {
    return Array.from(this.rutinasCompletadas.values()).filter(rc => rc.usuarioId === usuarioId);
  }

  async marcarRutinaCompletada(data: { usuarioId: number; rutinaAsignadaId: number; fecha: Date; completada: boolean; ejerciciosCompletados?: any[]; tiempoTotal?: number; notas?: string | null }): Promise<any> {
    const id = this.currentRutinaCompletadaId++;
    const completada = {
      id,
      ...data,
      createdAt: new Date()
    };
    this.rutinasCompletadas.set(id, completada);
    return completada;
  }

  async iniciarRutina(usuarioId: number, rutinaAsignadaId: number): Promise<any> {
    const id = this.currentRutinaCompletadaId++;
    const rutina = {
      id,
      usuarioId,
      rutinaAsignadaId,
      fecha: new Date(),
      completada: false,
      ejerciciosCompletados: [],
      tiempoTotal: 0,
      notas: null,
      createdAt: new Date()
    };
    this.rutinasCompletadas.set(id, rutina);
    return rutina;
  }

  async actualizarEjercicioCompletado(rutinaCompletadaId: number, ejercicioId: number, completado: boolean): Promise<any> {
    const rutinaCompletada = this.rutinasCompletadas.get(rutinaCompletadaId);
    if (!rutinaCompletada) {
      throw new Error("Rutina completada no encontrada");
    }

    // Actualizar ejercicio completado
    const ejerciciosCompletados = rutinaCompletada.ejerciciosCompletados || [];
    const index = ejerciciosCompletados.findIndex((e: any) => e.ejercicioId === ejercicioId);

    if (index >= 0) {
      ejerciciosCompletados[index].completado = false;
    } else {
      ejerciciosCompletados.push({ ejercicioId, completado, series: 0, repeticiones: 0 });
    }

    rutinaCompletada.ejerciciosCompletados = ejerciciosCompletados;
    this.rutinasCompletadas.set(rutinaCompletadaId, rutinaCompletada);
    return rutinaCompletada;
  }

  // Funciones de notificaciones
  async getNotificaciones(usuarioId: number): Promise<Notificacion[]> {
    const notificaciones = Array.from(this.notificaciones.values())
      .filter(n => n.usuarioId === usuarioId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    return notificaciones;
  }

  async createNotificacion(data: any): Promise<Notificacion> {
    const id = this.notificaciones.size + 1;
    const notificacion = {
      id,
      ...data,
      createdAt: new Date()
    };
    this.notificaciones.set(id, notificacion);
    return notificacion;
  }

  async marcarNotificacionLeida(id: number, usuarioId: number): Promise<void> {
    const notificacion = this.notificaciones.get(id);
    if (notificacion && notificacion.usuarioId === usuarioId) {
      notificacion.leida = true;
      this.notificaciones.set(id, notificacion);
    }
  }

  async eliminarNotificacion(id: number, usuarioId: number): Promise<void> {
    const notificacion = this.notificaciones.get(id);
    if (notificacion && notificacion.usuarioId === usuarioId) {
      this.notificaciones.delete(id);
    }
  }

  async contarNotificacionesNoLeidas(usuarioId: number): Promise<number> {
    return Array.from(this.notificaciones.values())
      .filter(n => n.usuarioId === usuarioId && !n.leida).length;
  }

  async actualizarDieta(dietaId: number, data: Partial<Pick<Dieta, 'nombre' | 'descripcion' | 'objetivoCaloriasdiarias' | 'duracionDias' | 'comidas'| 'notasAdicionales'>>): Promise<Dieta> {
    const dieta = this.dietas.get(dietaId);
    if (!dieta) {
      throw new Error("Dieta no encontrada");
    }

    console.log("Actualizando dieta en storage:", dietaId);
    console.log("Datos recibidos:", data);

    // Validaciones básicas
    if (data.nombre && data.nombre.trim() === "") {
      throw new Error("El nombre de la dieta no puede estar vacío");
    }

    if (data.objetivoCaloriasdiarias && data.objetivoCaloriasdiarias <= 0) {
      throw new Error("El objetivo calórico debe ser mayor a 0");
    }

    if (data.duracionDias && (data.duracionDias < 7 || data.duracionDias > 30)) {
      throw new Error("La duración debe estar entre 7 y 30 días");
    }

    if (data.comidas && Array.isArray(data.comidas)) {
      // Validar estructura de cada comida
      for (const comida of data.comidas) {
        if (!comida.nombre || comida.nombre.trim() === "") {
          throw new Error("Todas las comidas deben tener un nombre");
        }
        if (!comida.tipo || !["desayuno", "almuerzo", "merienda", "cena"].includes(comida.tipo)) {
          throw new Error("Tipo de comida inválido");
        }
        if (!comida.dia || comida.dia < 1 || comida.dia > 30) {
          throw new Error("El día debe estar entre 1 y 30");
        }
        if (typeof comida.calorias !== "number" || comida.calorias < 0) {
          throw new Error("Las calorías deben ser un número válido");
        }
      }
    }

    const updatedDieta: Dieta = {
      ...dieta,
      ...data,
      nombre: data.nombre ? data.nombre.trim() : dieta.nombre,
      descripcion: data.descripcion !== undefined ? (data.descripcion?.trim() || null) : dieta.descripcion,
      objetivoCaloriasdiarias: data.objetivoCaloriasdiarias !== undefined ? data.objetivoCaloriasdiarias : dieta.objetivoCaloriasdiarias,
      duracionDias: data.duracionDias !== undefined ? data.duracionDias : dieta.duracionDias,
      comidas: data.comidas !== undefined ? data.comidas : dieta.comidas,
      notasAdicionales: data.notasAdicionales !== undefined ? data.notasAdicionales : dieta.notasAdicionales
    };

    this.dietas.set(dietaId, updatedDieta);
    console.log("Dieta actualizada en storage:", updatedDieta);
    return updatedDieta;
  }

  async createNotificacion(insertNotificacion: InsertNotificacion): Promise<Notificacion> {
    const notificacion: Notificacion = {
      id: this.currentNotificacionId++,
      ...insertNotificacion,
      leida: insertNotificacion.leida ?? false,
      accionUrl: insertNotificacion.accionUrl ?? null,
      metadata: insertNotificacion.metadata ?? null,
      createdAt: new Date()
    };

    this.notificaciones.set(notificacion.id, notificacion.id);
    return notificacion;
  }

  async marcarNotificacionLeida(id: number, usuarioId: number): Promise<void> {
    const notificacion = this.notificaciones.get(id);
    if (notificacion && notificacion.usuarioId === usuarioId) {
      notificacion.leida = true;
      this.notificaciones.set(id, notificacion);
    }
  }

  async eliminarNotificacion(id: number, usuarioId: number): Promise<void> {
    const notificacion = this.notificaciones.get(id);
    if (notificacion && notificacion.usuarioId === usuarioId) {
      this.notificaciones.delete(id);
    }
  }

  async contarNotificacionesNoLeidas(usuarioId: number): Promise<number> {
    return Array.from(this.notificaciones.values())
      .filter(n => n.usuarioId === usuarioId && !n.leida).length;
  }

    // Crear o actualizar sesión de usuario
  async registrarSesionUsuario(usuarioId: number) {
    const id = this.currentSesionUsuarioId++;
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    let sesionHoy = Array.from(this.sesionesUsuario.values()).find(sesion =>
      sesion.usuarioId === usuarioId &&
      sesion.fecha.getTime() >= hoy.getTime() &&
      sesion.fecha.getTime() < (new Date(hoy.setDate(hoy.getDate() + 1))).getTime()
    );

    if (!sesionHoy) {
      // Crear nueva sesión para hoy
      const nuevaSesion = {
        id,
        usuarioId,
        fecha: new Date(),
        diaActivo: false,
        tiempoEnSesion: 0,
        ultimaActividad: new Date()
      };
      this.sesionesUsuario.set(id, nuevaSesion);
      return nuevaSesion;
    } else {
      // Actualizar actividad
      sesionHoy.ultimaActividad = new Date();
      this.sesionesUsuario.set(sesionHoy.id, sesionHoy);
      return sesionHoy;
    }
  }

  async marcarDiaActivo(usuarioId: number): Promise<void> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const diaSemana = hoy.getDay(); // 0 = Domingo, 1 = Lunes, ..., 6 = Sábado

    let sesionHoy = Array.from(this.sesionesUsuario.values()).find(sesion =>
      sesion.usuarioId === usuarioId &&
      sesion.fecha.getTime() >= hoy.getTime() &&
      sesion.fecha.getTime() < (new Date(hoy.setDate(hoy.getDate() + 1))).getTime() &&
      sesion.diaActivo === false
    );

    if (sesionHoy) {
      let esDiaActivo = false;
      let esRecuperacion = false;

      // Solo lunes a viernes cuentan como días activos (1-5)
      if (diaSemana >= 1 && diaSemana <= 5) {
        esDiaActivo = true;
      } 
      // Sábado o domingo pueden ser días de recuperación
      else if (diaSemana === 0 || diaSemana === 6) {
        // Verificar si faltó algún día entre semana en la semana actual
        const inicioSemana = new Date(hoy);
        inicioSemana.setDate(hoy.getDate() - hoy.getDay() + 1); // Lunes de esta semana
        inicioSemana.setHours(0, 0, 0, 0);

        let diasEntreSemanaSesiones = Array.from(this.sesionesUsuario.values()).filter(sesion => {
          return sesion.usuarioId === usuarioId && 
          sesion.fecha.getTime() >= inicioSemana.getTime() && sesion.diaActivo === true;
        });

        // Contar cuántos días entre semana (lunes a viernes) ya tiene marcados
        const diasEntreSemanaMarcados = diasEntreSemanaSesiones.filter(sesion => {
          const fechaSesion = new Date(sesion.fecha);
          const diaSesion = fechaSesion.getDay();
          return diaSesion >= 1 && diaSesion <= 5;
        }).length;

        // Si tiene menos de 5 días entre semana marcados, puede recuperar
        if (diasEntreSemanaMarcados < 5) {
          esDiaActivo = true;
          esRecuperacion = true;
        }
      }

      if (esDiaActivo) {
        sesionHoy.diaActivo = true;
        sesionHoy.tiempoEnSesion += 60;
        this.sesionesUsuario.set(sesionHoy.id, sesionHoy);

        const tipoConexion = esRecuperacion ? "recuperación de fin de semana" : "día activo";
        console.log(`Día marcado como activo (${tipoConexion}) para usuario ${usuarioId}`);
      } else {
        // Registrar la sesión sin marcar como día activo
        if (!sesionHoy) {
           const id = this.currentSesionUsuarioId++;
           sesionHoy = {
             id,
             usuarioId,
             fecha: new Date(),
             diaActivo: false,
             tiempoEnSesion: 0,
             ultimaActividad: new Date()
           };
           this.sesionesUsuario.set(id, sesionHoy);
        }
        console.log(`Sesión registrada sin día activo para usuario ${usuarioId} (fin de semana sin recuperación)`);
      }
    }
  }

  // Obtener días activos del usuario
  async getDiasActivos(usuarioId: number): Promise<number> {
    return Array.from(this.sesionesUsuario.values())
      .filter(sesion => sesion.usuarioId === usuarioId && sesion.diaActivo).length;
  }

  // Obtener sesiones de login de la última semana
  async getSesionesUsuarioSemana(usuarioId: number): Promise<{ fecha: string; activo: boolean }[]> {
    const hoy = new Date();
    const hace7Dias = new Date();
    hace7Dias.setDate(hoy.getDate() - 6); // Últimos 7 días incluyendo hoy

    const sesiones = Array.from(this.sesionesUsuario.values())
      .filter(sesion => {
        const fechaSesion = new Date(sesion.fecha);
        return sesion.usuarioId === usuarioId && 
               fechaSesion >= hace7Dias && 
               fechaSesion <= hoy;
      });

    // Crear array con los 7 días
    const diasSemana = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date();
      fecha.setDate(hoy.getDate() - i);
      const fechaStr = fecha.toISOString().split('T')[0];

      const sesionDelDia = sesiones.find(sesion => {
        const fechaSesion = new Date(sesion.fecha).toISOString().split('T')[0];
        return fechaSesion === fechaStr;
      });

      diasSemana.push({
        fecha: fechaStr,
        activo: !!sesionDelDia
      });
    }

    return diasSemana;
  }

  async getRachaDiasActivos(usuarioId: number): Promise<number> {
    const sesiones = Array.from(this.sesionesUsuario.values())
      .filter(sesion => sesion.usuarioId === usuarioId && sesion.diaActivo === true)
      .sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

    if (sesiones.length === 0) {
      return 0;
    }

    // Filtrar solo sesiones de días laborales (lunes a viernes) para el cálculo de racha
    const sesionesDiasLaborales = sesiones.filter(sesion => {
      const fechaSesion = new Date(sesion.fecha);
      const diaSemana = fechaSesion.getDay();
      return diaSemana >= 1 && diaSemana <= 5; // Lunes a viernes
    });

    if (sesionesDiasLaborales.length === 0) {
      return 0;
    }

    let racha = 0;
    let fechaAnterior = new Date();
    fechaAnterior.setHours(0, 0, 0, 0);

    // Ajustar fechaAnterior al último día laboral si hoy es fin de semana
    const hoy = new Date();
    const diaHoy = hoy.getDay();
    if (diaHoy === 0) { // Domingo
      fechaAnterior.setDate(fechaAnterior.getDate() - 2); // Viernes anterior
    } else if (diaHoy === 6) { // Sábado
      fechaAnterior.setDate(fechaAnterior.getDate() - 1); // Viernes anterior
    }

    for (const sesion of sesionesDiasLaborales) {
      const fechaSesion = new Date(sesion.fecha);
      fechaSesion.setHours(0, 0, 0, 0);

      const diferenciaDias = Math.floor((fechaAnterior.getTime() - fechaSesion.getTime()) / (1000 * 60 * 60 * 24));

      // Para días laborales, permitir saltos de fin de semana
      if (diferenciaDias === 0 || diferenciaDias === 1 || 
          (diferenciaDias === 3 && fechaAnterior.getDay() === 1) || // Lunes después de viernes
          (diferenciaDias === 2 && fechaAnterior.getDay() === 1)) { // Lunes después de sábado-viernes
        racha++;
        fechaAnterior = fechaSesion;
      } else {
        break;
      }
    }

    return racha;
  }

  async getMensajesNoLeidosCount(userId: number): Promise<number> {
    return Array.from(this.mensajes.values())
      .filter(m => m.destinatarioId === userId && !m.leido).length;
  }

  async authenticateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (!user) {
      return null;
    }

    // En un entorno real, aquí verificarías el hash de la contraseña
    // Por simplicidad en desarrollo, comparamos directamente
    if (user.password === password) {
      return user;
    }

    return null;
  }

  async getMensajesNoLeidosTodos(entrenadorId: number): Promise<Record<number, number>> {
    const result: Record<number, number> = {};
    Array.from(this.mensajes.values()).forEach(mensaje => {
      if (mensaje.destinatarioId === entrenadorId && !mensaje.leido) {
        const remitenteId = mensaje.remitenteId;
        result[remitenteId] = (result[remitenteId] || 0) + 1;
      }
    });
    return result;
  }

  async eliminarAsignacionesDieta(dietaId: number) {
    try {
      console.log(`Eliminando asignaciones para dieta ${dietaId}`);

      const asignaciones = Array.from(this.dietasAsignadas.values()).filter(da => da.dietaId === dietaId);

      for (const asignacion of asignaciones) {
        this.dietasAsignadas.delete(asignacion.id);
        const dietaCompletadaToDelete = Array.from(this.dietasCompletadas.values()).filter(dc => dc.dietaAsignadaId === asignacion.id);
        for (const dietaCompletadaItem of dietaCompletadaToDelete) {
          this.dietasCompletadas.delete(dietaCompletadaItem.id);
        }
      }
      console.log(`Eliminadas ${asignaciones.length} asignaciones de dieta`);

      return asignaciones;
    } catch (error) {
      console.error("Error eliminando asignaciones de dieta:", error);
      throw error;
    }
  }

  async eliminarDieta(dietaId: number): Promise<Dieta | undefined> {
    try {
      console.log(`Iniciando eliminación de dieta ${dietaId}`);

      const dietaToDelete = this.dietas.get(dietaId);

      if (!dietaToDelete) {
        console.warn(`No se encontró la dieta con ID ${dietaId}`);
        return undefined;
      }

      // Primero eliminar todas las asignaciones y registros relacionados
      await this.eliminarAsignacionesDieta(dietaId);

      // Luego eliminar la dieta
      this.dietas.delete(dietaId);

      console.log(`Dieta ${dietaId} eliminada exitosamente`);
      return dietaToDelete;
    } catch (error) {
      console.error("Error eliminando dieta:", error);
      throw error;
    }
  }

  async desactivarDietaAsignada(asignacionId: number): Promise<any> {
    const asignacion = this.dietasAsignadas.get(asignacionId);
    if (!asignacion) {
      throw new Error("Asignación de dieta no encontrada");
    }

    asignacion.activa = false;
    this.dietasAsignadas.set(asignacionId, asignacion);
    return asignacion;
  }

  async activarDietaAsignada(asignacionId: number): Promise<any> {
     const asignacion = this.dietasAsignadas.get(asignacionId);
      if (!asignacion) {
        throw new Error("Asignación de dieta no encontrada");
      }

      asignacion.activa = true;
      this.dietasAsignadas.set(asignacionId, asignacion);
      return asignacion;
  }

  async getDietasAsignaciones(): Promise<any[]> {
    const asignaciones = Array.from(this.dietasAsignadas.values());
    console.log(`Total asignaciones en storage: ${asignaciones.length}`);

    const asignacionesConDatos = asignaciones.map(asignacion => {
      const usuario = this.users.get(asignacion.usuarioId);
      const dieta = this.dietas.get(asignacion.dietaId);

      return {
        ...asignacion,
        usuarioNombre: usuario?.nombre,
        usuarioEmail: usuario?.email,
        dietaNombre: dieta?.nombre,
        dietaDescripcion: dieta?.descripcion,
        objetivoCaloriasdiarias: dieta?.objetivoCaloriasdiarias,
        duracionDias: dieta?.duracionDias
      };
    });

    console.log(`Asignaciones con datos: ${asignacionesConDatos.length}`);
    return asignacionesConDatos;
  }

  async desasignarDieta(usuarioId: number, dietaId: number): Promise<any> {
    const asignaciones = Array.from(this.dietasAsignadas.values());
    const asignacionToUpdate = asignaciones.find(asignacion => 
      asignacion.usuarioId === usuarioId && 
      asignacion.dietaId === dietaId && 
      asignacion.activa === true
    );

    if (!asignacionToUpdate) {
      console.warn(`No se encontró asignación activa para usuario ${usuarioId} y dieta ${dietaId}`);
      throw new Error("Asignación de dieta activa no encontrada");
    }

    asignacionToUpdate.activa = false;
    asignacionToUpdate.fechaDesasignacion = new Date();
    this.dietasAsignadas.set(asignacionToUpdate.id, asignacionToUpdate);
    console.log(`Dieta ${dietaId} desasignada del usuario ${usuarioId}`);
    return asignacionToUpdate;
  }
}

// This line creates a new instance of the MemStorage class and assigns it to the storage constant.
export const storage = new MemStorage();