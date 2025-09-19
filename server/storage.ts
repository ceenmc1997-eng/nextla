import { 
  users, dietas, dietaAsignada, dietaCompletada, 
  progreso, mensajes, calendarioEventos, notificaciones, sesionesUsuario,
  ejercicios, rutinas, rutinaAsignada, entrenamientoCompletado, rutinaEjercicios, pagos, seleccionesPlanes,
  type User, type InsertUser,
  type Dieta, type InsertDieta, type Progreso, type InsertProgreso, 
  type Mensaje, type InsertMensaje, type DietaCompletada, type CalendarioEvento,
  type Notificacion, type InsertNotificacion, type SesionUsuario, type Pago, type InsertPago
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";
import { and, eq, desc, or } from "drizzle-orm";
import { db } from "./db";
import fs from "fs";
import path from "path";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  sessionStore: any;

  // Usuarios
  getUser(id: number): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  updateUserPassword(id: number, password: string): Promise<User>;
  getUsuarios(): Promise<User[]>;
  deleteUser(userId: number): Promise<void>;
  updateUserCustomPricing(userId: number, pricing: { precioMensualPersonalizado?: number | null; precioTrimestralPersonalizado?: number | null; precioSemestralPersonalizado?: number | null; }): Promise<User>;
  getUserCustomPricing(userId: number): Promise<{ precioMensualPersonalizado?: number | null; precioTrimestralPersonalizado?: number | null; precioSemestralPersonalizado?: number | null; } | null>;

  // Dietas
  getDietas(): Promise<Dieta[]>;
  getDieta(id: number): Promise<Dieta | undefined>;
  createDieta(dieta: InsertDieta): Promise<Dieta>;
  getDietasUsuario(usuarioId: number): Promise<any[]>;
  getDietaAsignadaActiva(usuarioId: number, dietaId: number): Promise<any | null>;
  getDietasAsignadasUsuario(usuarioId: number): Promise<any[]>;
  getDietasAsignaciones(): Promise<any[]>;
  asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any>;
  updateDietaAsignacion(id: number, data: { fechaFin?: string }): Promise<any>;
  desasignarDieta(usuarioId: number, dietaId: number): Promise<any>;
  actualizarDieta(id: number, data: any): Promise<any>;

  // Dietas completadas
  getDietasCompletadas(usuarioId: number): Promise<any[]>;
  marcarDietaCompletada(data: { usuarioId: number; dietaAsignadaId: number; fecha: Date; completada: boolean; notas?: string | null }): Promise<any>;

  // Ejercicios
  getEjercicios(): Promise<any[]>;
  getEjercicio(id: number): Promise<any | null>;
  createEjercicio(ejercicioData: any): Promise<any>;
  updateEjercicio(id: number, ejercicioData: any): Promise<any>;
  deleteEjercicio(id: number): Promise<any>;

  // Rutinas
  getRutinas(): Promise<any[]>;
  getRutina(id: number): Promise<any | null>;
  createRutina(rutinaData: any): Promise<any>;
  updateRutina(id: number, rutinaData: any): Promise<any>;
  deleteRutina(id: number): Promise<any>;

  // Asignación de rutinas
  asignarRutina(asignacionData: any): Promise<any>;
  getRutinasAsignaciones(): Promise<any[]>;
  getRutinasUsuario(usuarioId: number): Promise<any[]>;
  desasignarRutina(usuarioId: number, rutinaId: number): Promise<any>;
  completarEjercicio(usuarioId: number, rutinaAsignadaId: number, ejercicioId: number, datosEjecucion: any): Promise<any>;

  // Progreso
  getProgreso(usuarioId: number): Promise<Progreso[]>;
  createProgreso(progreso: InsertProgreso): Promise<Progreso>;
  updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso>;
  deleteProgreso(id: number, userId: number): Promise<Progreso | undefined>;

  // Pagos y Membresías
  createPago(pagoData: InsertPago): Promise<Pago>;
  getPago(id: number): Promise<Pago | undefined>;
  getPagoByReference(referenceId: string): Promise<Pago | undefined>;
  getPagoByTransactionId(transactionId: string): Promise<Pago | undefined>;
  getPagoByStripeSession(sessionId: string): Promise<Pago | undefined>;
  updatePago(id: number, data: Partial<Pago>): Promise<Pago>;
  getPagosUsuario(usuarioId: number): Promise<Pago[]>;
  updateUserMembership(userId: number, planType: string, paymentStatus: string, startDate: Date, endDate: Date): Promise<User>;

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

  // Selecciones de planes
  guardarSeleccionPlan(data: { usuarioId: number; planSeleccionado: string; tipoFlujo: string; sessionId?: string; fechaExpiracion?: Date }): Promise<any>;
  obtenerSeleccionActiva(usuarioId: number, tipoFlujo: string): Promise<any>;
  desactivarSeleccionesAnteriores(usuarioId: number, tipoFlujo: string): Promise<void>;
  limpiarSeleccionesExpiradas(): Promise<number>;

  // Obtener sesiones de login de la última semana
  getSesionesUsuarioSemana(usuarioId: number): Promise<{ fecha: string; activo: boolean }[]>;

   // Obtener todos los mensajes no leídos
  getMensajesNoLeidosTodos(entrenadorId: number): Promise<Record<number, number>>;

  eliminarAsignacionesDieta(dietaId: number): Promise<any>;
  eliminarDieta(dietaId: number): Promise<Dieta | undefined>;

  desactivarDietaAsignada(asignacionId: number): Promise<any>;
  activarDietaAsignada(asignacionId: number): Promise<any>;
  desactivarTodasDietasAsignadas(usuarioId: number, dietaId: number): Promise<any>;
  desactivarTodasRutinasAsignadas(usuarioId: number, rutinaId: number): Promise<any>;

  actualizarDieta(dietaId: number, data: Partial<Pick<Dieta, 'nombre' | 'descripcion' | 'objetivoCaloriasdiarias' | 'duracionDias' | 'comidas'| 'notasAdicionales'>>): Promise<Dieta>;
  getDietasAsignaciones(): Promise<any[]>;
  desasignarDieta(usuarioId: number, dietaId: number): Promise<any>;

  getDietaAsignadaActiva(usuarioId: number, dietaId: number): Promise<any>;

  // Actualizar fechas de asignación de rutina
  actualizarFechasAsignacionRutina(asignacionId: number, fechas: { fechaInicio: Date; fechaFin: Date }): Promise<any>;

  // Autenticación
  authenticateUser(email: string, password: string): Promise<User | null>;
}

export class MemStorage implements IStorage {
  sessionStore: any;

  private users: Map<number, User>;
  private dietas: Map<number, Dieta>;
  private dietasAsignadas: Map<number, any>;
  private dietasCompletadas: Map<number, any>;
  private progresos: Map<number, Progreso>;
  private mensajes: Map<number, Mensaje>;
  private eventos: Map<number, CalendarioEvento>;
  private notificaciones: Map<number, Notificacion>;
  private sesionesUsuario: Map<number, any>; // Map to store user sessions
  private pagos: Map<number, Pago> = new Map();

  private currentUserId: number = 1;
  private currentDietaId: number = 1;
  private currentDietaAsignadaId: number = 1;
  private currentDietaCompletadaId: number = 1;
  private currentProgresoId: number = 1;
  private currentMensajeId: number = 1;
  private currentEventoId: number = 1;
  private currentNotificacionId: number = 1;
  private currentSesionUsuarioId: number = 1; // ID for session
  private nextPagoId: number = 1;

  constructor() {
    this.sessionStore = new MemoryStore({ checkPeriod: 86400000 });
    this.users = new Map();
    this.dietas = new Map();
    this.dietasAsignadas = new Map();
    this.dietasCompletadas = new Map();
    this.progresos = new Map();
    this.mensajes = new Map();
    this.eventos = new Map();
    this.notificaciones = new Map();
    this.sesionesUsuario = new Map();
    this.ejercicios = new Map();
    this.rutinas = new Map();
    this.rutinasAsignadas = new Map();
    this.entrenamientosCompletados = new Map();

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
      estadoPago: "pagado",
      fechaInicioMembresia: new Date(),
      fechaExpiracionMembresia: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 3 meses
      telefono: "+34 600 000 000",
      precioMensualPersonalizado: null,
      precioTrimestralPersonalizado: null,
      precioSemestralPersonalizado: null,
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
      estadoPago: "pagado",
      fechaInicioMembresia: null,
      fechaExpiracionMembresia: null,
      telefono: null,
      precioMensualPersonalizado: null,
      precioTrimestralPersonalizado: null,
      precioSemestralPersonalizado: null,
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

    // Usuario con pago pendiente para pruebas
    const usuarioPendiente: User = {
      id: 4,
      email: "usuario@test.com",
      password: "ad3119f2844bf9ca3b9ea84cc6580b96674fdb0ad9b788e13abbc3eda1438c7a8b0439177d3e335a61c528aa69c9313706cddbfc207b45d1b2a716c560223596.2cad6a72bf0250a9a4acf69df3b8b1fb", // hash de "123456"
      nombre: "Usuario Pendiente",
      rol: "usuario",
      planMembresia: "basico",
      estadoPago: "pendiente",
      fechaInicioMembresia: null,
      fechaExpiracionMembresia: null,
      telefono: null,
      precioMensualPersonalizado: null,
      precioTrimestralPersonalizado: null,
      precioSemestralPersonalizado: null,
      createdAt: new Date(),
      edad: 30,
      peso: "70",
      altura: 170,
      nivelActividad: "moderado",
      objetivo: "perder_peso",
      experiencia: "principiante",
      entrenamientosPorSemana: 3,
      lesiones: null,
      registroCompleto: true
    };
    this.users.set(4, usuarioPendiente);

    // Crear usuario cesar para pruebas
    const cesarUser: User = {
      id: 1001,
      email: "cesar@test.com",
      password: "ad3119f2844bf9ca3b9ea84cc6580b96674fdb0ad9b788e13abbc3eda1438c7a8b0439177d3e335a61c528aa69c9313706cddbfc207b45d1b2a716c560223596.2cad6a72bf0250a9a4acf69df3b8b1fb", // hash de "123456"
      nombre: "Cesar Usuario",
      rol: "usuario",
      planMembresia: "basico",
      estadoPago: "pagado",
      fechaInicioMembresia: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // Hace 35 días
      fechaExpiracionMembresia: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Vencida hace 5 días
      telefono: null,
      precioMensualPersonalizado: null,
      precioTrimestralPersonalizado: null,
      precioSemestralPersonalizado: null,
      createdAt: new Date(),
      edad: 28,
      peso: "75",
      altura: 180,
      nivelActividad: "alto",
      objetivo: "ganar_musculo",
      experiencia: "intermedio",
      entrenamientosPorSemana: 5,
      lesiones: null,
      registroCompleto: true
    };
    this.users.set(1001, cesarUser);

    // Initialization completed - exercise and category functionality removed


  }

  private async createSampleMessages() {
    // Crear algunos mensajes de prueba entre el usuario y el entrenador
    const sampleMessages = [
      {
        conversacionId: "1000-999",
        remitenteId: 999,
        destinatarioId: 1000,
        mensaje: "¡Hola! Soy tu entrenador personal. Estoy aquí para ayudarte a alcanzar tus objetivos fitness.",
        tipo: "texto" as "texto" | "imagen" | "video"
      },
      {
        conversacionId: "1000-999",
        remitenteId: 999,
        destinatarioId: 1000,
        mensaje: "He revisado tu perfil y veo que quieres perder peso. Te ayudaré a crear un plan personalizado.",
        tipo: "texto" as "texto" | "imagen" | "video"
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

  async getUserById(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async updateUserPassword(id: number, password: string): Promise<User> {
    const user = this.users.get(id);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }
    const updatedUser = { ...user, password };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async deleteUser(userId: number): Promise<void> {
    this.users.delete(userId);
  }

  async updateUserCustomPricing(userId: number, pricing: { 
    precioMensualPersonalizado?: number | null; 
    precioTrimestralPersonalizado?: number | null; 
    precioSemestralPersonalizado?: number | null; 
  }): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }

    const updatedUser = { 
      ...user, 
      precioMensualPersonalizado: pricing.precioMensualPersonalizado?.toString() || null,
      precioTrimestralPersonalizado: pricing.precioTrimestralPersonalizado?.toString() || null,
      precioSemestralPersonalizado: pricing.precioSemestralPersonalizado?.toString() || null
    };
    this.users.set(userId, updatedUser);
    return updatedUser;
  }

  async getUserCustomPricing(userId: number): Promise<{ 
    precioMensualPersonalizado?: number | null; 
    precioTrimestralPersonalizado?: number | null; 
    precioSemestralPersonalizado?: number | null; 
  } | null> {
    const user = this.users.get(userId);
    if (!user) {
      return null;
    }

    return {
      precioMensualPersonalizado: user.precioMensualPersonalizado ? parseFloat(user.precioMensualPersonalizado) : null,
      precioTrimestralPersonalizado: user.precioTrimestralPersonalizado ? parseFloat(user.precioTrimestralPersonalizado) : null,
      precioSemestralPersonalizado: user.precioSemestralPersonalizado ? parseFloat(user.precioSemestralPersonalizado) : null
    };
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

    // Las calorías ahora son opcionales
    if (insertDieta.objetivoCaloriasdiarias && insertDieta.objetivoCaloriasdiarias <= 0) {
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

  async getDietasAsignadasUsuario(usuarioId: number): Promise<any[]> {
    try {
      const asignaciones = Array.from(this.dietasAsignadas.values())
        .filter(a => a.usuarioId === usuarioId && a.activa === true);

      // Enriquecer con datos de dieta completos
      const dietasUsuario = asignaciones.map(asignacion => {
        const dieta = this.dietas.get(asignacion.dietaId);
        
        if (!dieta) {
          console.warn(`Dieta ${asignacion.dietaId} no encontrada para asignación ${asignacion.id}`);
          return null;
        }

        return {
          id: asignacion.id,
          usuarioId: asignacion.usuarioId,
          dietaId: asignacion.dietaId,
          entrenadorId: asignacion.entrenadorId,
          fechaInicio: asignacion.fechaInicio,
          fechaFin: asignacion.fechaFin,
          fechaAsignacion: asignacion.fechaAsignacion,
          activa: asignacion.activa,
          dieta: {
            id: dieta.id,
            nombre: dieta.nombre,
            descripcion: dieta.descripcion,
            objetivoCaloriasdiarias: dieta.objetivoCaloriasdiarias,
            duracionDias: dieta.duracionDias,
            notasAdicionales: dieta.notasAdicionales,
            comidas: dieta.comidas,
            creadoPor: dieta.creadoPor,
            createdAt: dieta.createdAt
          }
        };
      }).filter(item => item !== null); // Solo incluir si la dieta existe

      console.log(`Usuario ${usuarioId} tiene ${dietasUsuario.length} dietas asignadas con datos completos`);
      console.log('Dietas asignadas:', dietasUsuario.map(d => ({ id: d.id, dietaNombre: d.dieta.nombre, activa: d.activa })));
      return dietasUsuario;
    } catch (error) {
      console.error("Error obteniendo dietas asignadas del usuario:", error);
      return [];
    }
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

  // Pagos y Membresías
  async createPago(pagoData: InsertPago): Promise<Pago> {
    const id = this.nextPagoId++;
    const pago: Pago = {
      id,
      ...pagoData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.pagos.set(id, pago);
    return pago;
  }

  async updateUserMembership(userId: number, planType: string, paymentStatus: string, startDate: Date, endDate: Date): Promise<User> {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    const updatedUser: User = {
      ...user,
      planMembresia: planType,
      estadoPago: paymentStatus,
      fechaInicioMembresia: startDate,
      fechaExpiracionMembresia: endDate
    };

    this.users.set(userId, updatedUser);
    return updatedUser;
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
    let dietasCompletadas = 0;
    let registrosProgreso = 0;
    let diasActivos = 0;
    let rachaDiasActivos = 0;
    try {
      dietasCompletadas = Array.from(this.dietasCompletadas.values()).filter(dc => dc.usuarioId === usuarioId).length;
      registrosProgreso = Array.from(this.progresos.values()).filter(p => p.usuarioId === usuarioId).length;
      diasActivos = await this.getDiasActivos(usuarioId);
      rachaDiasActivos = await this.getRachaDiasActivos(usuarioId);
    } catch (error) {
        console.error("Error getting dashboard stats:", error);
    }
    return {
        dietasCompletadas,
        registrosProgreso,
        diasActivos,
        rachaDiasActivos,
        caloriasQuemadas: 0,
        tiempoActivo: "0h 0m"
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

  // Routine functionality removed - nutrition-only focus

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

    // Verificar si la duración cambió para actualizar asignaciones automáticamente
    const duracionAnterior = dieta.duracionDias;
    const nuevaDuracion = data.duracionDias !== undefined ? data.duracionDias : dieta.duracionDias;
    
    const updatedDieta: Dieta = {
      ...dieta,
      ...data,
      nombre: data.nombre ? data.nombre.trim() : dieta.nombre,
      descripcion: data.descripcion !== undefined ? (data.descripcion?.trim() || null) : dieta.descripcion,
      objetivoCaloriasdiarias: data.objetivoCaloriasdiarias !== undefined ? data.objetivoCaloriasdiarias : dieta.objetivoCaloriasdiarias,
      duracionDias: nuevaDuracion,
      comidas: data.comidas !== undefined ? data.comidas : dieta.comidas,
      notasAdicionales: data.notasAdicionales !== undefined ? data.notasAdicionales : dieta.notasAdicionales
    };

    this.dietas.set(dietaId, updatedDieta);
    console.log("Dieta actualizada en storage:", updatedDieta);

    // Si la duración cambió, actualizar automáticamente las fechas de todas las asignaciones activas
    if (data.duracionDias !== undefined && duracionAnterior !== nuevaDuracion) {
      console.log(`Duración de dieta ${dietaId} cambió de ${duracionAnterior} a ${nuevaDuracion} días. Actualizando asignaciones...`);
      await this.actualizarFechasAsignacionesPorCambioDuracion(dietaId, nuevaDuracion);
    }

    return updatedDieta;
  }

  // Nuevo método para actualizar automáticamente las fechas de asignación cuando cambia la duración de una dieta
  async actualizarFechasAsignacionesPorCambioDuracion(dietaId: number, nuevaDuracionDias: number): Promise<void> {
    console.log(`Actualizando fechas de asignaciones para dieta ${dietaId} con nueva duración: ${nuevaDuracionDias} días`);
    
    // Obtener todas las asignaciones activas de esta dieta
    const asignacionesActivas = Array.from(this.dietasAsignadas.values())
      .filter(asignacion => asignacion.dietaId === dietaId && asignacion.activa === true);

    console.log(`Encontradas ${asignacionesActivas.length} asignaciones activas para actualizar`);

    let asignacionesActualizadas = 0;

    for (const asignacion of asignacionesActivas) {
      try {
        const fechaInicio = new Date(asignacion.fechaInicio || asignacion.fechaAsignacion);
        
        // Calcular nueva fecha de fin basada en la nueva duración
        const nuevaFechaFin = new Date(fechaInicio);
        nuevaFechaFin.setDate(fechaInicio.getDate() + nuevaDuracionDias - 1);

        // Actualizar la asignación
        const asignacionActualizada = {
          ...asignacion,
          fechaFin: nuevaFechaFin
        };

        this.dietasAsignadas.set(asignacion.id, asignacionActualizada);
        
        console.log(`Asignación ${asignacion.id} actualizada: Usuario ${asignacion.usuarioId}, nueva fecha fin: ${nuevaFechaFin.toISOString().split('T')[0]}`);
        asignacionesActualizadas++;

        // Crear notificación para el usuario sobre el cambio de fechas
        await this.createNotificacion({
          usuarioId: asignacion.usuarioId,
          tipo: "dieta_actualizada",
          titulo: "Plan nutricional actualizado",
          mensaje: `Tu plan nutricional ha sido actualizado. Nueva duración: ${nuevaDuracionDias} días (hasta ${nuevaFechaFin.toLocaleDateString('es-ES')})`,
          leida: false
        });

      } catch (error) {
        console.error(`Error actualizando asignación ${asignacion.id}:`, error);
      }
    }

    console.log(`Actualizadas ${asignacionesActualizadas} asignaciones automáticamente por cambio de duración`);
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

  async actualizarFechasAsignacionDieta(asignacionId: number, fechas: { fechaInicio: Date; fechaFin: Date }): Promise<any> {
    const asignacion = this.dietasAsignadas.get(asignacionId);
    
    if (!asignacion) {
      throw new Error("Asignación de dieta no encontrada");
    }

    if (!asignacion.activa) {
      throw new Error("No se puede actualizar una asignación inactiva");
    }

    asignacion.fechaInicio = fechas.fechaInicio;
    asignacion.fechaFin = fechas.fechaFin;
    asignacion.fechaActualizacion = new Date();
    
    this.dietasAsignadas.set(asignacionId, asignacion);
    console.log(`Fechas de asignación ${asignacionId} actualizadas:`, fechas);
    
    return asignacion;
  }

  async extenderAsignacionDieta(asignacionId: number, diasExtension: number): Promise<any> {
    const asignacion = this.dietasAsignadas.get(asignacionId);
    
    if (!asignacion) {
      throw new Error("Asignación de dieta no encontrada");
    }

    if (!asignacion.activa) {
      throw new Error("No se puede extender una asignación inactiva");
    }

    // Si no hay fecha de fin, calcularla basándose en la fecha de inicio y duración de la dieta
    let fechaFinActual = asignacion.fechaFin;
    if (!fechaFinActual) {
      const dieta = this.dietas.get(asignacion.dietaId);
      const fechaInicio = new Date(asignacion.fechaInicio || asignacion.fechaAsignacion);
      fechaFinActual = new Date(fechaInicio);
      fechaFinActual.setDate(fechaInicio.getDate() + (dieta?.duracionDias || 15));
    } else {
      fechaFinActual = new Date(fechaFinActual);
    }

    // Extender la fecha de fin
    fechaFinActual.setDate(fechaFinActual.getDate() + diasExtension);
    
    asignacion.fechaFin = fechaFinActual;
    asignacion.fechaActualizacion = new Date();
    
    this.dietasAsignadas.set(asignacionId, asignacion);
    console.log(`Asignación ${asignacionId} extendida por ${diasExtension} días hasta ${fechaFinActual}`);
    
    return asignacion;
  }

  async actualizarFechasAsignacionRutina(asignacionId: number, fechas: { fechaInicio: Date; fechaFin: Date }): Promise<any> {
    const asignacion = this.rutinasAsignadas.get(asignacionId);
    if (!asignacion) {
      throw new Error("Asignación de rutina no encontrada");
    }

    asignacion.fechaInicio = fechas.fechaInicio;
    asignacion.fechaFin = fechas.fechaFin;
    asignacion.fechaActualizacion = new Date();
    
    this.rutinasAsignadas.set(asignacionId, asignacion);
    console.log(`Fechas de asignación de rutina ${asignacionId} actualizadas: ${fechas.fechaInicio.toISOString().split('T')[0]} → ${fechas.fechaFin.toISOString().split('T')[0]}`);
    
    return asignacion;
  }

  // === FUNCIONES PARA EJERCICIOS ===
  private ejercicios: Map<number, any>;
  private rutinas: Map<number, any>;
  private rutinasAsignadas: Map<number, any>;
  private entrenamientosCompletados: Map<number, any>;

  private currentEjercicioId: number = 1;
  private currentRutinaId: number = 1;
  private currentRutinaAsignadaId: number = 1;
  private currentEntrenamientoCompletadoId: number = 1;

  async createEjercicio(ejercicioData: any) {
    try {
      console.log("Creando ejercicio:", ejercicioData);

      // Validaciones
      if (!ejercicioData.nombre || ejercicioData.nombre.trim() === "") {
        throw new Error("El nombre del ejercicio es requerido");
      }

      if (ejercicioData.nombre.trim().length < 3) {
        throw new Error("El nombre debe tener al menos 3 caracteres");
      }

      if (!ejercicioData.categoria) {
        throw new Error("La categoría del ejercicio es requerida");
      }

      if (!ejercicioData.creadoPor) {
        throw new Error("El ID del creador es requerido");
      }

      if (!ejercicioData.instrucciones || ejercicioData.instrucciones.trim().length < 10) {
        throw new Error("Las instrucciones deben tener al menos 10 caracteres");
      }

      // Validar categorías permitidas
      const categoriasValidas = [
        "pecho", "espalda", "hombros", "biceps", "triceps", 
        "antebrazos", "abdomen", "oblicuos", "zona_lumbar", 
        "gluteos", "cuadriceps", "isquiotibiales", "pantorrillas"
      ];
      
      if (!categoriasValidas.includes(ejercicioData.categoria)) {
        throw new Error("Categoría no válida");
      }

      const id = this.currentEjercicioId++;
      const ejercicio = {
        id,
        nombre: ejercicioData.nombre.trim(),
        descripcion: ejercicioData.descripcion || null,
        categoria: ejercicioData.categoria,
        tipoEjercicio: ejercicioData.tipoEjercicio,
        equipoNecesario: ejercicioData.equipoNecesario || [],
        instrucciones: ejercicioData.instrucciones || null,
        musculosPrimarios: ejercicioData.musculosPrimarios || [],
        musculosSecundarios: ejercicioData.musculosSecundarios || [],
        nivelDificultad: ejercicioData.nivelDificultad,
        videoUrl: ejercicioData.videoUrl || null,
        imagenUrl: ejercicioData.imagenUrl || null,
        creadoPor: ejercicioData.creadoPor,
        activo: true,
        createdAt: new Date()
      };

      this.ejercicios.set(id, ejercicio);
      console.log("Ejercicio creado exitosamente:", ejercicio);
      return ejercicio;
    } catch (error) {
      console.error("Error creando ejercicio:", error);
      throw error;
    }
  }

  async getEjercicios() {
    try {
      const ejercicios = Array.from(this.ejercicios.values()).filter(e => e.activo === true);
      console.log(`Obteniendo ${ejercicios.length} ejercicios activos`);
      return ejercicios;
    } catch (error) {
      console.error("Error obteniendo ejercicios:", error);
      return [];
    }
  }

  async getEjercicio(id: number) {
    try {
      const ejercicio = this.ejercicios.get(id);
      if (!ejercicio || !ejercicio.activo) {
        return null;
      }
      return ejercicio;
    } catch (error) {
      console.error("Error obteniendo ejercicio:", error);
      return null;
    }
  }

  async updateEjercicio(id: number, ejercicioData: any) {
    try {
      const ejercicio = this.ejercicios.get(id);
      if (!ejercicio || !ejercicio.activo) {
        throw new Error("Ejercicio no encontrado");
      }

      // Validaciones
      if (ejercicioData.nombre && ejercicioData.nombre.trim() === "") {
        throw new Error("El nombre del ejercicio no puede estar vacío");
      }

      const updatedEjercicio = {
        ...ejercicio,
        ...ejercicioData,
        nombre: ejercicioData.nombre ? ejercicioData.nombre.trim() : ejercicio.nombre,
        descripcion: ejercicioData.descripcion !== undefined ? ejercicioData.descripcion : ejercicio.descripcion,
        equipoNecesario: ejercicioData.equipoNecesario !== undefined ? ejercicioData.equipoNecesario : ejercicio.equipoNecesario,
        musculosPrimarios: ejercicioData.musculosPrimarios !== undefined ? ejercicioData.musculosPrimarios : ejercicio.musculosPrimarios,
        musculosSecundarios: ejercicioData.musculosSecundarios !== undefined ? ejercicioData.musculosSecundarios : ejercicio.musculosSecundarios
      };

      this.ejercicios.set(id, updatedEjercicio);
      console.log("Ejercicio actualizado:", updatedEjercicio);
      return updatedEjercicio;
    } catch (error) {
      console.error("Error actualizando ejercicio:", error);
      throw error;
    }
  }

  async deleteEjercicio(id: number) {
    try {
      const ejercicio = this.ejercicios.get(id);
      if (!ejercicio) {
        throw new Error("Ejercicio no encontrado");
      }

      // Marcar como inactivo en lugar de eliminar
      ejercicio.activo = false;
      this.ejercicios.set(id, ejercicio);

      console.log(`Ejercicio ${id} marcado como inactivo`);
      return { success: true };
    } catch (error) {
      console.error("Error eliminando ejercicio:", error);
      throw error;
    }
  }

  // === FUNCIONES PARA RUTINAS ===

  async createRutina(rutinaData: any) {
    try {
      console.log("Creando rutina:", rutinaData);

      // Validaciones
      if (!rutinaData.nombre || rutinaData.nombre.trim() === "") {
        throw new Error("El nombre de la rutina es requerido");
      }

      if (!rutinaData.objetivo) {
        throw new Error("El objetivo de la rutina es requerido");
      }

      if (!rutinaData.creadoPor) {
        throw new Error("El ID del creador es requerido");
      }

      // Asegurar que duracionDias esté presente y sea válido
      if (!rutinaData.duracionDias) {
        rutinaData.duracionDias = 15;
      }

      const id = this.currentRutinaId++;
      const rutina = {
        id,
        nombre: rutinaData.nombre.trim(),
        descripcion: rutinaData.descripcion || null,
        objetivo: rutinaData.objetivo,
        nivelDificultad: rutinaData.nivelDificultad,
        duracionSemanas: rutinaData.duracionSemanas || 4,
        diasPorSemana: rutinaData.diasPorSemana || 3,
        tiempoEstimado: rutinaData.tiempoEstimado || 60,
        equipoNecesario: rutinaData.equipoNecesario || [],
        notasAdicionales: rutinaData.notasAdicionales || null,
        creadoPor: rutinaData.creadoPor,
        ejercicios: rutinaData.ejercicios || [],
        activa: true,
        createdAt: new Date(),
        duracionDias: rutinaData.duracionDias
      };

      this.rutinas.set(id, rutina);
      console.log("Rutina creada exitosamente:", rutina);
      return rutina;
    } catch (error) {
      console.error("Error creando rutina:", error);
      throw error;
    }
  }

  async getRutinas() {
    try {
      const rutinas = Array.from(this.rutinas.values()).filter(r => r.activa === true);
      console.log(`Obteniendo ${rutinas.length} rutinas activas`);
      return rutinas;
    } catch (error) {
      console.error("Error obteniendo rutinas:", error);
      return [];
    }
  }

  async getRutina(id: number) {
    try {
      const rutina = this.rutinas.get(id);
      if (!rutina || !rutina.activa) {
        return null;
      }
      return rutina;
    } catch (error) {
      console.error("Error obteniendo rutina:", error);
      return null;
    }
  }

  async updateRutina(id: number, rutinaData: any) {
    try {
      const rutina = this.rutinas.get(id);
      if (!rutina || !rutina.activa) {
        throw new Error("Rutina no encontrada");
      }

      // Validaciones
      if (rutinaData.nombre && rutinaData.nombre.trim() === "") {
        throw new Error("El nombre de la rutina no puede estar vacío");
      }

      // Asegurar que duracionDias sea válido si se proporciona
      if (rutinaData.duracionDias && rutinaData.duracionDias !== 15 && rutinaData.duracionDias !== 30) {
        throw new Error("La duración debe ser de 15 o 30 días");
      }

      const updatedRutina = {
        ...rutina,
        ...rutinaData,
        nombre: rutinaData.nombre ? rutinaData.nombre.trim() : rutina.nombre,
        descripcion: rutinaData.descripcion !== undefined ? rutinaData.descripcion : rutina.descripcion,
        equipoNecesario: rutinaData.equipoNecesario !== undefined ? rutinaData.equipoNecesario : rutina.equipoNecesario,
        ejercicios: rutinaData.ejercicios !== undefined ? rutinaData.ejercicios : rutina.ejercicios,
        duracionDias: rutinaData.duracionDias !== undefined ? rutinaData.duracionDias : rutina.duracionDias
      };

      this.rutinas.set(id, updatedRutina);
      console.log("Rutina actualizada:", updatedRutina);
      return updatedRutina;
    } catch (error) {
      console.error("Error actualizando rutina:", error);
      throw error;
    }
  }

  async deleteRutina(id: number) {
    try {
      const rutina = this.rutinas.get(id);
      if (!rutina) {
        throw new Error("Rutina no encontrada");
      }

      // Marcar como inactiva en lugar de eliminar
      rutina.activa = false;
      this.rutinas.set(id, rutina);

      // También desactivar asignaciones activas
      Array.from(this.rutinasAsignadas.values()).forEach(asignacion => {
        if (asignacion.rutinaId === id && asignacion.activa) {
          asignacion.activa = false;
          this.rutinasAsignadas.set(asignacion.id, asignacion);
        }
      });

      console.log(`Rutina ${id} marcada como inactiva`);
      return { success: true };
    } catch (error) {
      console.error("Error eliminando rutina:", error);
      throw error;
    }
  }

  // === FUNCIONES PARA ASIGNACIÓN DE RUTINAS ===

  async asignarRutina(asignacionData: any) {
    try {
      console.log("Asignando rutina:", asignacionData);

      // Validaciones
      if (!asignacionData.usuarioId || !asignacionData.rutinaId || !asignacionData.entrenadorId) {
        throw new Error("usuarioId, rutinaId y entrenadorId son requeridos");
      }

      // Verificar si ya existe una asignación activa
      const asignacionExistente = Array.from(this.rutinasAsignadas.values()).find(a => 
        a.usuarioId === asignacionData.usuarioId && 
        a.rutinaId === asignacionData.rutinaId && 
        a.activa === true
      );

      if (asignacionExistente) {
        console.log("Asignación ya existe:", asignacionExistente);
        return asignacionExistente;
      }

      const id = this.currentRutinaAsignadaId++;
      const asignacion = {
        id,
        usuarioId: asignacionData.usuarioId,
        rutinaId: asignacionData.rutinaId,
        entrenadorId: asignacionData.entrenadorId,
        fechaAsignacion: new Date(),
        fechaInicio: asignacionData.fechaInicio || null,
        fechaFin: asignacionData.fechaFin || null,
        activa: true,
        progreso: {
          semanaActual: 1,
          diasCompletados: [],
          ultimaActividad: new Date().toISOString()
        }
      };

      this.rutinasAsignadas.set(id, asignacion);
      console.log("Rutina asignada exitosamente:", asignacion);
      return asignacion;
    } catch (error) {
      console.error("Error asignando rutina:", error);
      throw error;
    }
  }

  async getRutinasAsignaciones() {
    try {
      const asignaciones = Array.from(this.rutinasAsignadas.values());

      // Enriquecer con datos de usuario y rutina
      const asignacionesConDatos = asignaciones.map(asignacion => {
        const usuario = this.users.get(asignacion.usuarioId);
        const rutina = this.rutinas.get(asignacion.rutinaId);

        return {
          ...asignacion,
          usuarioNombre: usuario?.nombre,
          usuarioEmail: usuario?.email,
          rutinaNombre: rutina?.nombre,
          rutinaDescripcion: rutina?.descripcion,
          rutinaObjetivo: rutina?.objetivo,
          rutinaDuracionSemanas: rutina?.duracionSemanas,
          rutinaDiasPorSemana: rutina?.diasPorSemana
        };
      });

      console.log(`Obteniendo ${asignacionesConDatos.length} asignaciones de rutinas`);
      return asignacionesConDatos;
    } catch (error) {
      console.error("Error obteniendo asignaciones de rutinas:", error);
      return [];
    }
  }

  async getRutinasUsuario(usuarioId: number) {
    try {
      const asignaciones = Array.from(this.rutinasAsignadas.values())
        .filter(a => a.usuarioId === usuarioId && a.activa === true);

      // Enriquecer con datos de rutina
      const rutinasUsuario = asignaciones.map(asignacion => {
        const rutina = this.rutinas.get(asignacion.rutinaId);

        return {
          ...asignacion,
          rutina: rutina
        };
      }).filter(item => item.rutina); // Solo incluir si la rutina existe

      console.log(`Usuario ${usuarioId} tiene ${rutinasUsuario.length} rutinas asignadas`);
      return rutinasUsuario;
    } catch (error) {
      console.error("Error obteniendo rutinas del usuario:", error);
      return [];
    }
  }

  async desasignarRutina(usuarioId: number, rutinaId: number) {
    try {
      const asignaciones = Array.from(this.rutinasAsignadas.values());
      const asignacionToUpdate = asignaciones.find(asignacion => 
        asignacion.usuarioId === usuarioId && 
        asignacion.rutinaId === rutinaId && 
        asignacion.activa === true
      );

      if (!asignacionToUpdate) {
        console.warn(`No se encontró asignación activa para usuario ${usuarioId} y rutina ${rutinaId}`);
        throw new Error("Asignación de rutina activa no encontrada");
      }

      asignacionToUpdate.activa = false;
      asignacionToUpdate.fechaDesasignacion = new Date();
      this.rutinasAsignadas.set(asignacionToUpdate.id, asignacionToUpdate);

      console.log(`Rutina ${rutinaId} desasignada del usuario ${usuarioId}`);
      return asignacionToUpdate;
    } catch (error) {
      console.error("Error desasignando rutina:", error);
      throw error;
    }
  }

  async completarEjercicio(usuarioId: number, rutinaAsignadaId: number, ejercicioId: number, datosEjecucion: any) {
    try {
      const id = this.currentEntrenamientoCompletadoId++;
      const entrenamiento = {
        id,
        usuarioId,
        rutinaAsignadaId,
        ejercicioId,
        fecha: new Date(),
        seriesCompletadas: datosEjecucion.seriesCompletadas || 0,
        repeticionesReales: datosEjecucion.repeticionesReales || [],
        pesoUtilizado: datosEjecucion.pesoUtilizado || [],
        tiempoTotal: datosEjecucion.tiempoTotal || 0,
        dificultadPercibida: datosEjecucion.dificultadPercibida || 5,
        notas: datosEjecucion.notas || null,
        completado: true
      };

      this.entrenamientosCompletados.set(id, entrenamiento);
      console.log("Ejercicio completado registrado:", entrenamiento);
      return entrenamiento;
    } catch (error) {
      console.error("Error completando ejercicio:", error);
      throw error;
    }
  }
}

// DatabaseStorage implementation for persistent data
export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async updateUserPassword(id: number, password: string): Promise<User> {
    const [user] = await db.update(users).set({ password }).where(eq(users.id, id)).returning();
    return user;
  }

  async getUsuarios(): Promise<User[]> {
    return await db.select().from(users);
  }

  async deleteUser(userId: number): Promise<void> {
    console.log(`Deleting user ${userId} and all associated data`);
    
    // Delete in order to respect foreign key constraints
    
    // 1. Delete progress records
    await db.delete(progreso).where(eq(progreso.usuarioId, userId));
    
    // 2. Delete messages where user is sender or recipient
    await db.delete(mensajes)
      .where(or(
        eq(mensajes.remitenteId, userId),
        eq(mensajes.destinatarioId, userId)
      ));
    
    // 3. Delete notifications
    await db.delete(notificaciones).where(eq(notificaciones.usuarioId, userId));
    
    // 4. Delete routine assignments
    await db.delete(rutinaAsignada).where(eq(rutinaAsignada.usuarioId, userId));
    
    // 5. Delete diet assignments  
    await db.delete(dietaAsignada).where(eq(dietaAsignada.usuarioId, userId));
    
    // 6. Delete payment records
    await db.delete(pagos).where(eq(pagos.usuarioId, userId));
    
    // 7. Delete plan selections
    await db.delete(seleccionesPlanes).where(eq(seleccionesPlanes.usuarioId, userId));
    
    // 8. Delete calendar events
    await db.delete(calendarioEventos).where(eq(calendarioEventos.usuarioId, userId));
    
    // 9. Delete diet completions
    await db.delete(dietaCompletada).where(eq(dietaCompletada.usuarioId, userId));
    
    // 10. Delete workout completions
    await db.delete(entrenamientoCompletado).where(eq(entrenamientoCompletado.usuarioId, userId));
    
    // 11. Delete user sessions
    await db.delete(sesionesUsuario).where(eq(sesionesUsuario.usuarioId, userId));
    
    // 12. Finally delete the user
    await db.delete(users).where(eq(users.id, userId));
    
    console.log(`User ${userId} and all associated data deleted successfully`);
  }

  // Diet methods
  async getDietas(): Promise<Dieta[]> {
    return await db.select().from(dietas);
  }

  async getDieta(id: number): Promise<Dieta | undefined> {
    const [dieta] = await db.select().from(dietas).where(eq(dietas.id, id));
    return dieta || undefined;
  }

  async createDieta(dieta: InsertDieta): Promise<Dieta> {
    const [newDieta] = await db.insert(dietas).values(dieta).returning();
    return newDieta;
  }

  async getDietasUsuario(usuarioId: number): Promise<any[]> {
    console.log(`Obteniendo dietas asignadas para usuario ${usuarioId}`);
    
    const asignaciones = await db
      .select({
        id: dietaAsignada.id,
        usuarioId: dietaAsignada.usuarioId,
        dietaId: dietaAsignada.dietaId,
        entrenadorId: dietaAsignada.entrenadorId,
        fechaInicio: dietaAsignada.fechaInicio,
        fechaFin: dietaAsignada.fechaFin,
        fechaAsignacion: dietaAsignada.fechaAsignacion,
        activa: dietaAsignada.activa,
        dieta: {
          id: dietas.id,
          nombre: dietas.nombre,
          descripcion: dietas.descripcion,
          objetivoCaloriasdiarias: dietas.objetivoCaloriasdiarias,
          duracionDias: dietas.duracionDias,
          notasAdicionales: dietas.notasAdicionales,
          comidas: dietas.comidas,
          creadoPor: dietas.creadoPor,
          createdAt: dietas.createdAt
        }
      })
      .from(dietaAsignada)
      .innerJoin(dietas, eq(dietaAsignada.dietaId, dietas.id))
      .where(eq(dietaAsignada.usuarioId, usuarioId));

    console.log(`Encontradas ${asignaciones.length} asignaciones de dietas para usuario ${usuarioId}`);
    return asignaciones;
  }

  async getDietasAsignadasUsuario(usuarioId: number): Promise<any[]> {
    console.log(`Usuario ${usuarioId} tiene dietas asignadas - consultando base de datos`);
    
    const asignaciones = await db
      .select({
        id: dietaAsignada.id,
        usuarioId: dietaAsignada.usuarioId,
        dietaId: dietaAsignada.dietaId,
        entrenadorId: dietaAsignada.entrenadorId,
        fechaInicio: dietaAsignada.fechaInicio,
        fechaFin: dietaAsignada.fechaFin,
        fechaAsignacion: dietaAsignada.fechaAsignacion,
        activa: dietaAsignada.activa,
        dieta: {
          id: dietas.id,
          nombre: dietas.nombre,
          descripcion: dietas.descripcion,
          objetivoCaloriasdiarias: dietas.objetivoCaloriasdiarias,
          duracionDias: dietas.duracionDias,
          notasAdicionales: dietas.notasAdicionales,
          comidas: dietas.comidas,
          creadoPor: dietas.creadoPor,
          createdAt: dietas.createdAt
        }
      })
      .from(dietaAsignada)
      .innerJoin(dietas, eq(dietaAsignada.dietaId, dietas.id))
      .where(eq(dietaAsignada.usuarioId, usuarioId))
      .orderBy(desc(dietaAsignada.fechaAsignacion));

    console.log(`Usuario ${usuarioId} tiene ${asignaciones.length} dietas asignadas con datos completos`);
    console.log('Asignaciones encontradas IDs:', asignaciones.map(a => `${a.id}(activa:${a.activa})`).join(', '));
    
    // Debug: Log the actual SQL query being executed
    console.log('DEBUG - Query result detailed:');
    asignaciones.forEach(a => {
      console.log(`  - ID: ${a.id}, Activa: ${a.activa}, FechaAsignacion: ${a.fechaAsignacion}, FechaInicio: ${a.fechaInicio}, FechaFin: ${a.fechaFin}`);
    });
    
    return asignaciones;
  }

  async asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const [asignacion] = await db.insert(dietaAsignada).values({
      usuarioId: data.usuarioId,
      dietaId: data.dietaId,
      entrenadorId: data.entrenadorId,
      fechaInicio: data.fechaInicio || new Date(),
      fechaFin: data.fechaFin,
      fechaAsignacion: new Date(),
      activa: true
    }).returning();
    return asignacion;
  }

  async getDietasAsignaciones(): Promise<any[]> {
    const asignaciones = await db
      .select({
        id: dietaAsignada.id,
        usuarioId: dietaAsignada.usuarioId,
        dietaId: dietaAsignada.dietaId,
        entrenadorId: dietaAsignada.entrenadorId,
        fechaInicio: dietaAsignada.fechaInicio,
        fechaFin: dietaAsignada.fechaFin,
        fechaAsignacion: dietaAsignada.fechaAsignacion,
        activa: dietaAsignada.activa,
        usuario: {
          id: users.id,
          nombre: users.nombre,
          email: users.email
        },
        dieta: {
          id: dietas.id,
          nombre: dietas.nombre,
          descripcion: dietas.descripcion,
          objetivoCaloriasdiarias: dietas.objetivoCaloriasdiarias,
          duracionDias: dietas.duracionDias
        }
      })
      .from(dietaAsignada)
      .innerJoin(users, eq(dietaAsignada.usuarioId, users.id))
      .innerJoin(dietas, eq(dietaAsignada.dietaId, dietas.id));
    
    return asignaciones;
  }

  async getDietaAsignadaActiva(usuarioId: number, dietaId: number): Promise<any | null> {
    const [asignacion] = await db
      .select()
      .from(dietaAsignada)
      .where(and(
        eq(dietaAsignada.usuarioId, usuarioId),
        eq(dietaAsignada.dietaId, dietaId),
        eq(dietaAsignada.activa, true)
      ));
    return asignacion || null;
  }

  async actualizarDieta(dietaId: number, data: Partial<Pick<Dieta, 'nombre' | 'descripcion' | 'objetivoCaloriasdiarias' | 'duracionDias' | 'comidas' | 'notasAdicionales'>>): Promise<Dieta> {
    console.log(`Actualizando dieta ${dietaId} en PostgreSQL con datos:`, data);
    
    // Primero obtener la dieta actual para verificar si la duración cambió
    const [dietaActual] = await db.select().from(dietas).where(eq(dietas.id, dietaId));
    if (!dietaActual) {
      throw new Error(`Dieta con ID ${dietaId} no encontrada`);
    }

    const duracionAnterior = dietaActual.duracionDias;
    const nuevaDuracion = data.duracionDias !== undefined ? data.duracionDias : dietaActual.duracionDias;
    
    const [updatedDieta] = await db
      .update(dietas)
      .set(data)
      .where(eq(dietas.id, dietaId))
      .returning();
    
    if (!updatedDieta) {
      throw new Error(`Dieta con ID ${dietaId} no encontrada`);
    }
    
    console.log('Dieta actualizada exitosamente en PostgreSQL:', updatedDieta);

    // Si la duración cambió, actualizar automáticamente las fechas de todas las asignaciones activas
    if (data.duracionDias !== undefined && duracionAnterior !== nuevaDuracion) {
      console.log(`Duración de dieta ${dietaId} cambió de ${duracionAnterior} a ${nuevaDuracion} días. Actualizando asignaciones en PostgreSQL...`);
      await this.actualizarFechasAsignacionesPorCambioDuracion(dietaId, nuevaDuracion);
    }

    return updatedDieta;
  }

  // Nuevo método para actualizar automáticamente las fechas de asignación cuando cambia la duración de una dieta (PostgreSQL)
  async actualizarFechasAsignacionesPorCambioDuracion(dietaId: number, nuevaDuracionDias: number): Promise<void> {
    console.log(`Actualizando fechas de asignaciones en PostgreSQL para dieta ${dietaId} con nueva duración: ${nuevaDuracionDias} días`);
    
    // Obtener todas las asignaciones activas de esta dieta
    const asignacionesActivas = await db
      .select()
      .from(dietaAsignada)
      .where(and(
        eq(dietaAsignada.dietaId, dietaId),
        eq(dietaAsignada.activa, true)
      ));

    console.log(`Encontradas ${asignacionesActivas.length} asignaciones activas para actualizar en PostgreSQL`);

    let asignacionesActualizadas = 0;

    for (const asignacion of asignacionesActivas) {
      try {
        const fechaInicio = new Date(asignacion.fechaInicio || asignacion.fechaAsignacion);
        
        // Calcular nueva fecha de fin basada en la nueva duración
        const nuevaFechaFin = new Date(fechaInicio);
        nuevaFechaFin.setDate(fechaInicio.getDate() + nuevaDuracionDias - 1);

        // Actualizar la asignación en PostgreSQL
        await db
          .update(dietaAsignada)
          .set({ fechaFin: nuevaFechaFin })
          .where(eq(dietaAsignada.id, asignacion.id));
        
        console.log(`Asignación ${asignacion.id} actualizada en PostgreSQL: Usuario ${asignacion.usuarioId}, nueva fecha fin: ${nuevaFechaFin.toISOString().split('T')[0]}`);
        asignacionesActualizadas++;

        // Crear notificación para el usuario sobre el cambio de fechas
        await this.createNotificacion({
          usuarioId: asignacion.usuarioId,
          tipo: "dieta_actualizada",
          titulo: "Plan nutricional actualizado",
          mensaje: `Tu plan nutricional ha sido actualizado. Nueva duración: ${nuevaDuracionDias} días (hasta ${nuevaFechaFin.toLocaleDateString('es-ES')})`,
          leida: false
        });

      } catch (error) {
        console.error(`Error actualizando asignación ${asignacion.id} en PostgreSQL:`, error);
      }
    }

    console.log(`Actualizadas ${asignacionesActualizadas} asignaciones automáticamente por cambio de duración en PostgreSQL`);
  }

  async desactivarTodasDietasAsignadas(usuarioId: number, dietaId: number): Promise<any> {
    console.log(`Desactivando todas las asignaciones activas de dieta ${dietaId} para usuario ${usuarioId}`);
    
    const result = await db
      .update(dietaAsignada)
      .set({ activa: false })
      .where(and(
        eq(dietaAsignada.usuarioId, usuarioId),
        eq(dietaAsignada.dietaId, dietaId),
        eq(dietaAsignada.activa, true)
      ));
    
    console.log(`Desactivadas todas las asignaciones previas de dieta ${dietaId} para usuario ${usuarioId}`);
    return result;
  }

  async desactivarTodasRutinasAsignadas(usuarioId: number, rutinaId: number): Promise<any> {
    console.log(`Desactivando todas las asignaciones activas de rutina ${rutinaId} para usuario ${usuarioId}`);
    
    const result = await db
      .update(rutinaAsignada)
      .set({ activa: false })
      .where(and(
        eq(rutinaAsignada.usuarioId, usuarioId),
        eq(rutinaAsignada.rutinaId, rutinaId),
        eq(rutinaAsignada.activa, true)
      ));
    
    console.log(`Desactivadas todas las asignaciones previas de rutina ${rutinaId} para usuario ${usuarioId}`);
    return result;
  }

  async eliminarDieta(dietaId: number): Promise<Dieta | undefined> {
    const [deletedDieta] = await db
      .delete(dietas)
      .where(eq(dietas.id, dietaId))
      .returning();
    return deletedDieta;
  }

  async desasignarDieta(usuarioId: number, dietaId: number): Promise<any> {
    const [updatedAsignacion] = await db
      .update(dietaAsignada)
      .set({ activa: false })
      .where(and(
        eq(dietaAsignada.usuarioId, usuarioId),
        eq(dietaAsignada.dietaId, dietaId),
        eq(dietaAsignada.activa, true)
      ))
      .returning();
    return updatedAsignacion;
  }

  async eliminarAsignacionesDieta(dietaId: number): Promise<any> {
    const deletedAsignaciones = await db
      .delete(dietaAsignada)
      .where(eq(dietaAsignada.dietaId, dietaId))
      .returning();
    return deletedAsignaciones;
  }

  async desactivarDietaAsignada(asignacionId: number): Promise<any> {
    const [updatedAsignacion] = await db
      .update(dietaAsignada)
      .set({ activa: false })
      .where(eq(dietaAsignada.id, asignacionId))
      .returning();
    return updatedAsignacion;
  }

  async activarDietaAsignada(asignacionId: number): Promise<any> {
    const [updatedAsignacion] = await db
      .update(dietaAsignada)
      .set({ activa: true })
      .where(eq(dietaAsignada.id, asignacionId))
      .returning();
    return updatedAsignacion;
  }

  async actualizarFechasAsignacionDieta(asignacionId: number, fechas: { fechaInicio: Date; fechaFin: Date }): Promise<any> {
    const [updatedAsignacion] = await db
      .update(dietaAsignada)
      .set({ 
        fechaInicio: fechas.fechaInicio,
        fechaFin: fechas.fechaFin
      })
      .where(eq(dietaAsignada.id, asignacionId))
      .returning();
    return updatedAsignacion;
  }

  async updateDietaAsignacion(id: number, data: { fechaFin?: string }): Promise<any> {
    const updateData: any = {};
    
    if (data.fechaFin) {
      updateData.fechaFin = new Date(data.fechaFin);
    }
    
    const [updatedAsignacion] = await db
      .update(dietaAsignada)
      .set(updateData)
      .where(eq(dietaAsignada.id, id))
      .returning();
    
    return updatedAsignacion;
  }

  // Placeholder methods for other interfaces - will use memory storage for now
  async getDietasCompletadas(usuarioId: number): Promise<any[]> { return []; }
  async marcarDietaCompletada(data: any): Promise<any> { return {}; }
  // Ejercicios  
  async getEjercicios(): Promise<any[]> {
    const results = await db.select().from(ejercicios).where(eq(ejercicios.activo, true));
    
    // Map database column names to JavaScript property names
    return results.map(ejercicio => ({
      ...ejercicio,
      imagenUrl: ejercicio.imagen_url, // Map database column to JS property
      // Remove the database column name to avoid confusion
      imagen_url: undefined
    }));
  }

  async getEjercicio(id: number): Promise<any | null> {
    const [ejercicio] = await db.select().from(ejercicios).where(eq(ejercicios.id, id));
    
    if (!ejercicio) {
      return null;
    }
    
    // Map database column names to JavaScript property names
    return {
      ...ejercicio,
      imagenUrl: ejercicio.imagen_url, // Map database column to JS property
      // Remove the database column name to avoid confusion
      imagen_url: undefined
    };
  }

  async createEjercicio(ejercicioData: any): Promise<any> {
    const [newEjercicio] = await db.insert(ejercicios).values(ejercicioData).returning();
    return newEjercicio;
  }

  async updateEjercicio(id: number, ejercicioData: any): Promise<any> {
    // First, get the current exercise to check for existing media files
    const [currentEjercicio] = await db
      .select()
      .from(ejercicios)
      .where(eq(ejercicios.id, id));
    
    if (!currentEjercicio) {
      throw new Error(`Exercise with id ${id} not found`);
    }
    
    // Check if new media files are being uploaded and delete old ones
    if (ejercicioData.videoUrl && currentEjercicio.videoUrl && ejercicioData.videoUrl !== currentEjercicio.videoUrl) {
      try {
        const oldVideoPath = currentEjercicio.videoUrl.replace('/uploads/', '');
        const fullOldVideoPath = path.join(process.cwd(), 'uploads', oldVideoPath);
        if (fs.existsSync(fullOldVideoPath)) {
          fs.unlinkSync(fullOldVideoPath);
          console.log(`✅ Deleted old video file: ${fullOldVideoPath}`);
        }
      } catch (error) {
        console.warn(`❌ Could not delete old video file:`, error);
      }
    }
    
    if (ejercicioData.imagenUrl && currentEjercicio.imagenUrl && ejercicioData.imagenUrl !== currentEjercicio.imagenUrl) {
      try {
        const oldImagePath = currentEjercicio.imagenUrl.replace('/uploads/', '');
        const fullOldImagePath = path.join(process.cwd(), 'uploads', oldImagePath);
        if (fs.existsSync(fullOldImagePath)) {
          fs.unlinkSync(fullOldImagePath);
          console.log(`✅ Deleted old image file: ${fullOldImagePath}`);
        }
      } catch (error) {
        console.warn(`❌ Could not delete old image file:`, error);
      }
    }
    
    // Update the exercise with new data
    const [updatedEjercicio] = await db
      .update(ejercicios)
      .set(ejercicioData)
      .where(eq(ejercicios.id, id))
      .returning();
    
    return updatedEjercicio;
  }

  async deleteEjercicio(id: number): Promise<any> {
    console.log(`Deleting exercise ${id} and all associated references`);
    
    // First, get the exercise to access its media files
    const [ejercicioToDelete] = await db
      .select()
      .from(ejercicios)
      .where(eq(ejercicios.id, id))
      .limit(1);
    
    if (!ejercicioToDelete) {
      throw new Error("Ejercicio no encontrado");
    }
    
    // Delete in order to respect foreign key constraints
    
    // 1. Delete completed workouts that reference this exercise
    await db.delete(entrenamientoCompletado).where(eq(entrenamientoCompletado.ejercicioId, id));
    
    // 2. Delete exercise assignments from routines
    await db.delete(rutinaEjercicios).where(eq(rutinaEjercicios.ejercicioId, id));
    
    // 3. Delete associated media files from filesystem
    if (ejercicioToDelete.videoUrl) {
      try {
        const videoPath = ejercicioToDelete.videoUrl.replace('/uploads/', '');
        const fullVideoPath = path.join(process.cwd(), 'uploads', videoPath);
        if (fs.existsSync(fullVideoPath)) {
          fs.unlinkSync(fullVideoPath);
          console.log(`✅ Deleted video file: ${fullVideoPath}`);
        } else {
          console.log(`⚠️ Video file not found: ${fullVideoPath}`);
        }
      } catch (error) {
        console.warn(`❌ Could not delete video file for exercise ${id}:`, error);
      }
    }
    
    if (ejercicioToDelete.imagenUrl) {
      try {
        const imagePath = ejercicioToDelete.imagenUrl.replace('/uploads/', '');
        const fullImagePath = path.join(process.cwd(), 'uploads', imagePath);
        if (fs.existsSync(fullImagePath)) {
          fs.unlinkSync(fullImagePath);
          console.log(`✅ Deleted image file: ${fullImagePath}`);
        } else {
          console.log(`⚠️ Image file not found: ${fullImagePath}`);
        }
      } catch (error) {
        console.warn(`❌ Could not delete image file for exercise ${id}:`, error);
      }
    }
    
    // 4. Finally mark the exercise as inactive
    const [deletedEjercicio] = await db
      .update(ejercicios)
      .set({ activo: false })
      .where(eq(ejercicios.id, id))
      .returning();
    
    console.log(`Exercise ${id} and all associated references deleted successfully`);
    return deletedEjercicio;
  }

  // Rutinas
  async getRutinas(): Promise<any[]> {
    console.log("Obteniendo rutinas desde PostgreSQL con ejercicios");
    
    const rutinasBase = await db.select().from(rutinas).where(eq(rutinas.activa, true));
    
    // Para cada rutina, obtener sus ejercicios
    const rutinasConEjercicios = await Promise.all(
      rutinasBase.map(async (rutina) => {
        const ejerciciosRutina = await db
          .select({
            ejercicioId: rutinaEjercicios.ejercicioId,
            dia: rutinaEjercicios.dia,
            orden: rutinaEjercicios.orden,
            series: rutinaEjercicios.series,
            repeticiones: rutinaEjercicios.repeticiones,
            peso: rutinaEjercicios.peso,
            descanso: rutinaEjercicios.descanso,
            notas: rutinaEjercicios.notas,
            tiempoEjecucion: rutinaEjercicios.tiempoEjecucion,
            ejercicio: {
              id: ejercicios.id,
              nombre: ejercicios.nombre,
              descripcion: ejercicios.descripcion,
              categoria: ejercicios.categoria,
              equipoNecesario: ejercicios.equipoNecesario,
              musculosPrimarios: ejercicios.musculosPrimarios,
              nivelDificultad: ejercicios.nivelDificultad,
              videoUrl: ejercicios.videoUrl,
              imagenUrl: ejercicios.imagenUrl
            }
          })
          .from(rutinaEjercicios)
          .leftJoin(ejercicios, eq(rutinaEjercicios.ejercicioId, ejercicios.id))
          .where(eq(rutinaEjercicios.rutinaId, rutina.id))
          .orderBy(rutinaEjercicios.dia, rutinaEjercicios.orden);
        
        return {
          ...rutina,
          ejercicios: ejerciciosRutina
        };
      })
    );
    
    console.log(`Encontradas ${rutinasConEjercicios.length} rutinas con ejercicios cargados`);
    return rutinasConEjercicios;
  }

  async getRutina(id: number): Promise<any | null> {
    console.log(`Obteniendo rutina ${id} desde PostgreSQL con ejercicios`);
    
    const [rutina] = await db.select().from(rutinas).where(eq(rutinas.id, id));
    if (!rutina) return null;
    
    // Obtener ejercicios de esta rutina
    const ejerciciosRutina = await db
      .select({
        ejercicioId: rutinaEjercicios.ejercicioId,
        dia: rutinaEjercicios.dia,
        orden: rutinaEjercicios.orden,
        series: rutinaEjercicios.series,
        repeticiones: rutinaEjercicios.repeticiones,
        peso: rutinaEjercicios.peso,
        descanso: rutinaEjercicios.descanso,
        notas: rutinaEjercicios.notas,
        tiempoEjecucion: rutinaEjercicios.tiempoEjecucion,
        ejercicio: {
          id: ejercicios.id,
          nombre: ejercicios.nombre,
          descripcion: ejercicios.descripcion,
          categoria: ejercicios.categoria,
          equipoNecesario: ejercicios.equipoNecesario,
          musculosPrimarios: ejercicios.musculosPrimarios,
          nivelDificultad: ejercicios.nivelDificultad,
          videoUrl: ejercicios.videoUrl,
          imagenUrl: ejercicios.imagenUrl
        }
      })
      .from(rutinaEjercicios)
      .leftJoin(ejercicios, eq(rutinaEjercicios.ejercicioId, ejercicios.id))
      .where(eq(rutinaEjercicios.rutinaId, id))
      .orderBy(rutinaEjercicios.dia, rutinaEjercicios.orden);
    
    return {
      ...rutina,
      ejercicios: ejerciciosRutina
    };
  }

  async createRutina(rutinaData: any): Promise<any> {
    console.log("Creando rutina:", rutinaData);
    
    // Separar ejercicios de los datos de rutina
    const { ejercicios, ...rutinaDataOnly } = rutinaData;
    
    // Crear la rutina primero
    const [newRutina] = await db.insert(rutinas).values(rutinaDataOnly).returning();
    
    // Si hay ejercicios, guardarlos en la tabla rutina_ejercicios
    if (ejercicios && ejercicios.length > 0) {
      console.log(`Guardando ${ejercicios.length} ejercicios para rutina ${newRutina.id}`);
      
      const ejerciciosData = ejercicios.map((ejercicio: any) => ({
        rutinaId: newRutina.id,
        ejercicioId: ejercicio.ejercicioId,
        dia: ejercicio.dia,
        orden: ejercicio.orden || 1,
        series: ejercicio.series,
        repeticiones: ejercicio.repeticiones,
        peso: ejercicio.peso || null,
        descanso: ejercicio.descanso || 60,
        notas: ejercicio.notas || null,
        tiempoEjecucion: ejercicio.tiempoEjecucion || null
      }));
      
      await db.insert(rutinaEjercicios).values(ejerciciosData);
      console.log("Ejercicios guardados exitosamente en la base de datos");
    }
    
    // Devolver rutina con ejercicios
    return { ...newRutina, ejercicios: ejercicios || [] };
  }

  async updateRutina(id: number, rutinaData: any): Promise<any> {
    console.log("Actualizando rutina:", id, rutinaData);
    
    // Separar ejercicios de los datos de rutina
    const { ejercicios, ...rutinaDataOnly } = rutinaData;
    
    // Actualizar la rutina
    const [updatedRutina] = await db
      .update(rutinas)
      .set(rutinaDataOnly)
      .where(eq(rutinas.id, id))
      .returning();
    
    // Si hay ejercicios, actualizar la tabla rutina_ejercicios
    if (ejercicios !== undefined) {
      console.log(`Actualizando ejercicios para rutina ${id}: ${ejercicios.length} ejercicios`);
      
      // Primero eliminar ejercicios existentes
      await db.delete(rutinaEjercicios).where(eq(rutinaEjercicios.rutinaId, id));
      
      // Luego insertar los nuevos ejercicios
      if (ejercicios.length > 0) {
        const ejerciciosData = ejercicios.map((ejercicio: any) => ({
          rutinaId: id,
          ejercicioId: ejercicio.ejercicioId,
          dia: ejercicio.dia,
          orden: ejercicio.orden || 1,
          series: ejercicio.series,
          repeticiones: ejercicio.repeticiones,
          peso: ejercicio.peso || null,
          descanso: ejercicio.descanso || 60,
          notas: ejercicio.notas || null,
          tiempoEjecucion: ejercicio.tiempoEjecucion || null
        }));
        
        await db.insert(rutinaEjercicios).values(ejerciciosData);
        console.log("Ejercicios actualizados exitosamente en la base de datos");
      }
    }
    
    // Devolver rutina con ejercicios
    return { ...updatedRutina, ejercicios: ejercicios || [] };
  }

  async deleteRutina(id: number): Promise<any> {
    const [deletedRutina] = await db
      .update(rutinas)
      .set({ activa: false })
      .where(eq(rutinas.id, id))
      .returning();
    return deletedRutina;
  }

  // Asignación de rutinas
  async asignarRutina(asignacionData: any): Promise<any> {
    const [newAsignacion] = await db.insert(rutinaAsignada).values(asignacionData).returning();
    return newAsignacion;
  }

  async getRutinasAsignaciones(): Promise<any[]> {
    const results = await db
      .select({
        id: rutinaAsignada.id,
        usuarioId: rutinaAsignada.usuarioId,
        rutinaId: rutinaAsignada.rutinaId,
        entrenadorId: rutinaAsignada.entrenadorId,
        fechaInicio: rutinaAsignada.fechaInicio,
        fechaFin: rutinaAsignada.fechaFin,
        fechaAsignacion: rutinaAsignada.fechaAsignacion,
        activa: rutinaAsignada.activa,
        usuario: {
          id: users.id,
          nombre: users.nombre,
          email: users.email
        },
        rutina: {
          id: rutinas.id,
          nombre: rutinas.nombre,
          descripcion: rutinas.descripcion,
          objetivo: rutinas.objetivo,
          duracionDias: rutinas.duracionDias
        }
      })
      .from(rutinaAsignada)
      .leftJoin(users, eq(rutinaAsignada.usuarioId, users.id))
      .leftJoin(rutinas, eq(rutinaAsignada.rutinaId, rutinas.id))
      .where(eq(rutinaAsignada.activa, true));
    
    return results;
  }

  async actualizarFechasAsignacionRutina(asignacionId: number, fechas: { fechaInicio: Date; fechaFin: Date }): Promise<any> {
    console.log(`Actualizando fechas de asignación de rutina ${asignacionId} en PostgreSQL`);
    
    const [updatedAsignacion] = await db
      .update(rutinaAsignada)
      .set({ 
        fechaInicio: fechas.fechaInicio,
        fechaFin: fechas.fechaFin
      })
      .where(eq(rutinaAsignada.id, asignacionId))
      .returning();
    
    console.log(`Fechas de asignación de rutina ${asignacionId} actualizadas en PostgreSQL: ${fechas.fechaInicio.toISOString().split('T')[0]} → ${fechas.fechaFin.toISOString().split('T')[0]}`);
    
    return updatedAsignacion;
  }

  async getRutinasUsuario(usuarioId: number): Promise<any[]> {
    console.log(`Obteniendo rutinas para usuario ${usuarioId} con ejercicios`);
    
    const results = await db
      .select()
      .from(rutinaAsignada)
      .leftJoin(rutinas, eq(rutinaAsignada.rutinaId, rutinas.id))
      .where(and(
        eq(rutinaAsignada.usuarioId, usuarioId),
        eq(rutinaAsignada.activa, true)
      ));
    
    // Para cada rutina asignada, obtener sus ejercicios
    const rutinasConEjercicios = await Promise.all(
      results.map(async (result) => {
        if (!result.rutinas?.id) return result;
        
        const ejerciciosRutina = await db
          .select({
            ejercicioId: rutinaEjercicios.ejercicioId,
            dia: rutinaEjercicios.dia,
            orden: rutinaEjercicios.orden,
            series: rutinaEjercicios.series,
            repeticiones: rutinaEjercicios.repeticiones,
            peso: rutinaEjercicios.peso,
            descanso: rutinaEjercicios.descanso,
            notas: rutinaEjercicios.notas,
            tiempoEjecucion: rutinaEjercicios.tiempoEjecucion,
            ejercicio: {
              id: ejercicios.id,
              nombre: ejercicios.nombre,
              descripcion: ejercicios.descripcion,
              categoria: ejercicios.categoria,
              equipoNecesario: ejercicios.equipoNecesario,
              musculosPrimarios: ejercicios.musculosPrimarios,
              nivelDificultad: ejercicios.nivelDificultad,
              videoUrl: ejercicios.videoUrl,
              imagenUrl: ejercicios.imagenUrl,
              instrucciones: ejercicios.instrucciones
            }
          })
          .from(rutinaEjercicios)
          .leftJoin(ejercicios, eq(rutinaEjercicios.ejercicioId, ejercicios.id))
          .where(eq(rutinaEjercicios.rutinaId, result.rutinas.id))
          .orderBy(rutinaEjercicios.dia, rutinaEjercicios.orden);
        
        return {
          ...result,
          rutinas: {
            ...result.rutinas,
            ejercicios: ejerciciosRutina
          }
        };
      })
    );
    
    console.log(`Encontradas ${rutinasConEjercicios.length} rutinas para usuario ${usuarioId} con ejercicios cargados`);
    return rutinasConEjercicios;
  }

  async getRutinaAsignadaActiva(usuarioId: number, rutinaId: number): Promise<any> {
    const [asignacion] = await db
      .select()
      .from(rutinaAsignada)
      .where(and(
        eq(rutinaAsignada.usuarioId, usuarioId),
        eq(rutinaAsignada.rutinaId, rutinaId),
        eq(rutinaAsignada.activa, true)
      ));
    return asignacion || null;
  }

  async desasignarRutina(usuarioId: number, rutinaId: number): Promise<any> {
    const [updatedAsignacion] = await db
      .update(rutinaAsignada)
      .set({ activa: false })
      .where(and(
        eq(rutinaAsignada.usuarioId, usuarioId),
        eq(rutinaAsignada.rutinaId, rutinaId),
        eq(rutinaAsignada.activa, true)
      ))
      .returning();
    return updatedAsignacion;
  }

  async desactivarRutinaAsignada(asignacionId: number): Promise<any> {
    const [updatedAsignacion] = await db
      .update(rutinaAsignada)
      .set({ activa: false })
      .where(eq(rutinaAsignada.id, asignacionId))
      .returning();
    return updatedAsignacion;
  }

  async updateRutinaAsignacion(asignacionId: number, data: { fechaFin: Date }): Promise<any> {
    const [updatedAsignacion] = await db
      .update(rutinaAsignada)
      .set(data)
      .where(eq(rutinaAsignada.id, asignacionId))
      .returning();
    return updatedAsignacion;
  }

  async completarEjercicio(usuarioId: number, rutinaAsignadaId: number, ejercicioId: number, datosEjecucion: any): Promise<any> {
    const [completado] = await db
      .insert(entrenamientoCompletado)
      .values({
        usuarioId,
        rutinaAsignadaId,
        ejercicioId,
        ...datosEjecucion
      })
      .returning();
    return completado;
  }
  async getProgreso(usuarioId: number): Promise<Progreso[]> {
    console.log(`Obteniendo progreso para usuario ${usuarioId} desde PostgreSQL`);
    
    const progresoRecords = await db
      .select()
      .from(progreso)
      .where(eq(progreso.usuarioId, usuarioId))
      .orderBy(progreso.fecha);
    
    console.log(`Encontrados ${progresoRecords.length} registros de progreso para usuario ${usuarioId}`);
    return progresoRecords.map(record => {
      // Parsear fotos si viene como string JSON
      let fotosArray = [];
      if (record.fotos) {
        if (typeof record.fotos === 'string') {
          try {
            fotosArray = JSON.parse(record.fotos);
          } catch (error) {
            console.log("Error parseando fotos JSON:", error);
            fotosArray = [];
          }
        } else if (Array.isArray(record.fotos)) {
          fotosArray = record.fotos;
        }
      }
      
      // Parsear medidas si viene como string JSON
      let medidasObj = {};
      if (record.medidas) {
        if (typeof record.medidas === 'string') {
          try {
            medidasObj = JSON.parse(record.medidas);
          } catch (error) {
            console.log("Error parseando medidas JSON:", error);
            medidasObj = {};
          }
        } else if (typeof record.medidas === 'object') {
          medidasObj = record.medidas;
        }
      }
      

      
      return {
        ...record,
        peso: parseFloat(record.peso || '0'),
        porcentajeGrasa: parseFloat(record.porcentajeGrasa || '0'),
        masaMuscular: parseFloat(record.masa_muscular || '0'),
        fotos: fotosArray,
        medidas: medidasObj
      };
    });
  }

  async createProgreso(insertProgreso: InsertProgreso): Promise<Progreso> {
    // Ensure fecha is a proper Date object
    const progresoData = {
      ...insertProgreso,
      fecha: insertProgreso.fecha ? new Date(insertProgreso.fecha) : new Date(),
      fotos: insertProgreso.fotos || []
    };
    
    const [newProgreso] = await db.insert(progreso).values(progresoData).returning();
    return {
      ...newProgreso,
      peso: parseFloat(newProgreso.peso || '0'),
      porcentajeGrasa: parseFloat(newProgreso.porcentajeGrasa || '0'),
      masaMuscular: parseFloat(newProgreso.masa_muscular || '0'),
      fotos: newProgreso.fotos || [],
      medidas: newProgreso.medidas || {}
    };
  }

  async updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso> {
    // Verificar que el progreso pertenece al usuario
    const existingProgreso = await db
      .select()
      .from(progreso)
      .where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId)))
      .limit(1);

    if (existingProgreso.length === 0) {
      throw new Error("Progreso no encontrado o no tienes permisos para modificarlo");
    }

    // Ensure fecha is a proper Date object
    const updateData = {
      ...data,
      fecha: data.fecha ? new Date(data.fecha) : undefined,
      fotos: data.fotos || []
    };

    const [updatedProgreso] = await db
      .update(progreso)
      .set(updateData)
      .where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId)))
      .returning();
    
    return {
      ...updatedProgreso,
      peso: parseFloat(updatedProgreso.peso || '0'),
      porcentajeGrasa: parseFloat(updatedProgreso.porcentajeGrasa || '0'),
      masaMuscular: parseFloat(updatedProgreso.masa_muscular || '0'),
      fotos: updatedProgreso.fotos || [],
      medidas: updatedProgreso.medidas || {}
    };
  }

  async deleteProgreso(id: number, userId: number): Promise<Progreso | undefined> {
    // Verificar que el progreso pertenece al usuario
    const existingProgreso = await db
      .select()
      .from(progreso)
      .where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId)))
      .limit(1);

    if (existingProgreso.length === 0) {
      return undefined;
    }

    const [deletedProgreso] = await db
      .delete(progreso)
      .where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId)))
      .returning();

    return {
      ...deletedProgreso,
      peso: parseFloat(deletedProgreso.peso || '0'),
      porcentajeGrasa: parseFloat(deletedProgreso.porcentajeGrasa || '0'),
      masaMuscular: parseFloat(deletedProgreso.masa_muscular || '0'),
      fotos: deletedProgreso.fotos || [],
      medidas: deletedProgreso.medidas || {}
    };
  }

  // Métodos para seguimiento de actividad semanal
  async getSesionesSemanales(usuarioId: number): Promise<any> {
    console.log(`Obteniendo sesiones semanales para usuario ${usuarioId}`);
    
    // Obtener fecha de hace 7 días
    const haceUnaSemana = new Date();
    haceUnaSemana.setDate(haceUnaSemana.getDate() - 7);
    
    const sesiones = await db
      .select()
      .from(sesionesUsuario)
      .where(
        and(
          eq(sesionesUsuario.usuarioId, usuarioId),
          gte(sesionesUsuario.fecha, haceUnaSemana)
        )
      )
      .orderBy(sesionesUsuario.fecha);

    console.log(`Encontradas ${sesiones.length} sesiones para usuario ${usuarioId}`);

    // Calcular estadísticas
    const diasActivos = sesiones.filter(s => s.diaActivo).length;
    const tiempoTotal = sesiones.reduce((sum, s) => sum + (s.tiempoEnSesion || 0), 0);
    const ultimaSesion = sesiones.length > 0 ? sesiones[sesiones.length - 1].ultimaActividad : null;
    
    // Calcular actividad por día de la semana
    const actividadPorDia = Array(7).fill(false);
    const hoy = new Date();
    
    for (let i = 0; i < 7; i++) {
      const fecha = new Date();
      fecha.setDate(hoy.getDate() - (6 - i)); // Comenzar desde hace 6 días hasta hoy
      
      const diaActivo = sesiones.some(s => {
        const fechaSesion = new Date(s.fecha);
        return fechaSesion.toDateString() === fecha.toDateString() && s.diaActivo;
      });
      
      actividadPorDia[i] = diaActivo;
    }

    return {
      diasActivos,
      tiempoTotal: Math.round(tiempoTotal / 60), // Convertir a minutos
      ultimaSesion,
      promedioSemanal: diasActivos > 0 ? Math.round(tiempoTotal / diasActivos / 60) : 0,
      constancia: Math.round((diasActivos / 7) * 100),
      actividadPorDia,
      sesiones: sesiones.length
    };
  }

  async registrarSesionUsuario(usuarioId: number, diaActivo: boolean = true): Promise<void> {
    console.log(`Registrando sesión para usuario ${usuarioId}, activo: ${diaActivo}`);
    
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    
    // Verificar si ya existe una sesión para hoy
    const sesionExistente = await db
      .select()
      .from(sesionesUsuario)
      .where(
        and(
          eq(sesionesUsuario.usuarioId, usuarioId),
          gte(sesionesUsuario.fecha, hoy)
        )
      )
      .limit(1);

    if (sesionExistente.length > 0) {
      // Actualizar sesión existente
      await db
        .update(sesionesUsuario)
        .set({
          diaActivo,
          ultimaActividad: new Date(),
          tiempoEnSesion: (sesionExistente[0].tiempoEnSesion || 0) + 5 // Incrementar 5 minutos por actividad
        })
        .where(eq(sesionesUsuario.id, sesionExistente[0].id));
    } else {
      // Crear nueva sesión
      await db.insert(sesionesUsuario).values({
        usuarioId,
        fecha: new Date(),
        diaActivo,
        tiempoEnSesion: 5, // 5 minutos iniciales
        ultimaActividad: new Date()
      });
    }
  }

  async marcarDiaActivo(usuarioId: number): Promise<void> {
    await this.registrarSesionUsuario(usuarioId, true);
  }

  async updateRutinaAsignacion(id: number, updates: { fechaFin?: Date }): Promise<void> {
    await db
      .update(rutinasAsignadas)
      .set(updates)
      .where(eq(rutinasAsignadas.id, id));
  }

  async getRutinaAsignaciones(rutinaId: number): Promise<any[]> {
    const results = await db
      .select()
      .from(rutinasAsignadas)
      .where(eq(rutinasAsignadas.rutinaId, rutinaId));

    return results;
  }
  async getMensajes(conversacionId: string, limite?: number, offset?: number): Promise<Mensaje[]> { return []; }
  async getMensajesNoLeidos(usuarioId: number): Promise<Mensaje[]> { return []; }
  async getMensajesNoLeidosCount(usuarioId: number): Promise<number> { return 0; }
  async createMensaje(mensaje: InsertMensaje): Promise<Mensaje> { return {} as Mensaje; }
  async marcarMensajeComoLeido(mensajeId: number): Promise<void> {}
  async marcarTodosMensajesComoLeidos(conversacionId: string, usuarioId: number): Promise<void> {}
  async getConversaciones(usuarioId: number): Promise<any[]> { return []; }
  async getSesionesSemanales(usuarioId: number): Promise<any[]> { return []; }
  async createSesionSemanal(data: any): Promise<any> { return {}; }
  async updateSesionSemanal(fecha: string, usuarioId: number, activo: boolean): Promise<any> { return {}; }
  async getCalendarioEventos(usuarioId: number): Promise<CalendarioEvento[]> { return []; }
  async createCalendarioEvento(evento: any): Promise<CalendarioEvento> { return {} as CalendarioEvento; }
  async updateCalendarioEvento(id: number, evento: any): Promise<CalendarioEvento> { return {} as CalendarioEvento; }
  async deleteCalendarioEvento(id: number): Promise<void> {}
  async getNotificaciones(usuarioId: number): Promise<Notificacion[]> { return []; }
  async createNotificacion(notificacion: InsertNotificacion): Promise<Notificacion> { return {} as Notificacion; }
  async marcarNotificacionLeida(notificacionId: number): Promise<void> {}
  async deleteNotificacion(notificacionId: number): Promise<void> {}

  // Métodos de pago
  async createPago(pagoData: InsertPago): Promise<Pago> {
    const [newPago] = await db.insert(pagos).values(pagoData).returning();
    return newPago;
  }

  async getPagoByReference(referenceId: string): Promise<Pago | undefined> {
    const [pago] = await db
      .select()
      .from(pagos)
      .where(eq(pagos.stripeSessionId, referenceId))
      .limit(1);
    return pago;
  }

  async getPagoByStripeSession(sessionId: string): Promise<Pago | undefined> {
    const [pago] = await db
      .select()
      .from(pagos)
      .where(eq(pagos.stripeSessionId, sessionId))
      .limit(1);
    return pago;
  }

  async getPago(id: number): Promise<Pago | undefined> {
    const [pago] = await db
      .select()
      .from(pagos)
      .where(eq(pagos.id, id))
      .limit(1);
    return pago;
  }

  async getPagoByTransactionId(transactionId: string): Promise<Pago | undefined> {
    const [pago] = await db
      .select()
      .from(pagos)
      .where(eq(pagos.stripePaymentIntentId, transactionId))
      .limit(1);
    return pago;
  }

  async getPagosUsuario(usuarioId: number): Promise<Pago[]> {
    return await db
      .select()
      .from(pagos)
      .where(eq(pagos.usuarioId, usuarioId))
      .orderBy(desc(pagos.createdAt));
  }

  async updatePago(id: number, data: Partial<Pago>): Promise<Pago> {
    const [updatedPago] = await db
      .update(pagos)
      .set(data)
      .where(eq(pagos.id, id))
      .returning();
    return updatedPago;
  }

  async updateUserMembership(userId: number, planType: string, paymentStatus: string, startDate: Date, endDate: Date): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        planMembresia: planType,
        estadoPago: paymentStatus,
        fechaInicioMembresia: startDate,
        fechaExpiracionMembresia: endDate
      })
      .where(eq(users.id, userId))
      .returning();
    return updatedUser;
  }

  // Métodos para selecciones de planes
  async guardarSeleccionPlan(data: { usuarioId: number; planSeleccionado: string; tipoFlujo: string; sessionId?: string; fechaExpiracion?: Date }): Promise<any> {
    const fechaExpiracion = data.fechaExpiracion || (() => {
      const fecha = new Date();
      fecha.setHours(fecha.getHours() + 1);
      return fecha;
    })();

    const [seleccion] = await db.insert(seleccionesPlanes).values({
      usuarioId: data.usuarioId,
      planSeleccionado: data.planSeleccionado,
      tipoFlujo: data.tipoFlujo,
      sessionId: data.sessionId || null,
      fechaExpiracion,
      activa: true
    }).returning();

    return seleccion;
  }

  async obtenerSeleccionActiva(usuarioId: number, tipoFlujo: string): Promise<any> {
    const [seleccion] = await db
      .select()
      .from(seleccionesPlanes)
      .where(
        and(
          eq(seleccionesPlanes.usuarioId, usuarioId),
          eq(seleccionesPlanes.tipoFlujo, tipoFlujo),
          eq(seleccionesPlanes.activa, true)
        )
      )
      .orderBy(desc(seleccionesPlanes.fechaSeleccion))
      .limit(1);

    return seleccion || null;
  }

  async desactivarSeleccionesAnteriores(usuarioId: number, tipoFlujo: string): Promise<void> {
    await db
      .update(seleccionesPlanes)
      .set({ activa: false })
      .where(
        and(
          eq(seleccionesPlanes.usuarioId, usuarioId),
          eq(seleccionesPlanes.tipoFlujo, tipoFlujo),
          eq(seleccionesPlanes.activa, true)
        )
      );
  }

  async limpiarSeleccionesExpiradas(): Promise<number> {
    const ahora = new Date();
    const result = await db
      .update(seleccionesPlanes)
      .set({ activa: false })
      .where(
        and(
          eq(seleccionesPlanes.activa, true)
          // Aquí debería ir la comparación de fechas
        )
      );

    return result.changes || 0;
  }

  // Métodos para gestión de precios personalizados
  async updateUserCustomPricing(userId: number, pricing: { 
    precioMensualPersonalizado?: number | null; 
    precioTrimestralPersonalizado?: number | null; 
    precioSemestralPersonalizado?: number | null; 
  }): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        precioMensualPersonalizado: pricing.precioMensualPersonalizado?.toString() || null,
        precioTrimestralPersonalizado: pricing.precioTrimestralPersonalizado?.toString() || null,
        precioSemestralPersonalizado: pricing.precioSemestralPersonalizado?.toString() || null
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updatedUser) {
      throw new Error("Usuario no encontrado");
    }

    return updatedUser;
  }

  async getUserCustomPricing(userId: number): Promise<{ 
    precioMensualPersonalizado?: number | null; 
    precioTrimestralPersonalizado?: number | null; 
    precioSemestralPersonalizado?: number | null; 
  } | null> {
    const [user] = await db
      .select({
        precioMensualPersonalizado: users.precioMensualPersonalizado,
        precioTrimestralPersonalizado: users.precioTrimestralPersonalizado,
        precioSemestralPersonalizado: users.precioSemestralPersonalizado
      })
      .from(users)
      .where(eq(users.id, userId));

    if (!user) {
      return null;
    }

    return {
      precioMensualPersonalizado: user.precioMensualPersonalizado ? parseFloat(user.precioMensualPersonalizado) : null,
      precioTrimestralPersonalizado: user.precioTrimestralPersonalizado ? parseFloat(user.precioTrimestralPersonalizado) : null,
      precioSemestralPersonalizado: user.precioSemestralPersonalizado ? parseFloat(user.precioSemestralPersonalizado) : null
    };
  }
}

// Create mixed storage - database for diets, memory for other features
export const storage = new DatabaseStorage();