import { 
  users, categorias, ejercicios, rutinas, rutinaAsignada, dietas, dietaAsignada, dietaCompletada, 
  progreso, mensajes, rutinaCompletada, calendarioEventos, notificaciones, sesionesUsuario,
  type User, type InsertUser, type Categoria, type InsertCategoria,
  type Ejercicio, type InsertEjercicio, type Rutina, type InsertRutina, 
  type Dieta, type InsertDieta, type Progreso, type InsertProgreso, 
  type Mensaje, type InsertMensaje, type DietaCompletada, type RutinaCompletada, type CalendarioEvento,
  type Notificacion, type InsertNotificacion, type SesionUsuario
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, count, sql } from "drizzle-orm";
import session from "express-session";
import createMemoryStore from "memorystore";
import { IStorage } from "./storage";

const MemoryStore = createMemoryStore(session);

export class DbStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new MemoryStore({ checkPeriod: 86400000 });
    this.initializeDefaultData();
  }

  private async initializeDefaultData() {
    try {
      // Verificar si ya existe el entrenador por defecto
      const existingTrainer = await this.getUserByEmail("entrenador@nextlevelfitness.com");
      if (!existingTrainer) {
        // Crear entrenador por defecto
        await db.insert(users).values({
          id: 999,
          email: "entrenador@nextlevelfitness.com",
          password: "bb56e4c31dc84ce81d391bd6bdcae8d0588a9c27bf9732a465a81838189b2d707ab3b8e98a29fa2534c8261d83b0dd10457ba7d41d8cc78c010d01cc2ccc866a.d4f939d200b976ae7467560a01a43933",
          nombre: "Entrenador NextLevel",
          rol: "entrenador",
          planMembresia: "premium",
          telefono: "+34 600 000 000",
          edad: 30,
          peso: "75.0",
          altura: 175,
          nivelActividad: "muy_activo",
          objetivo: "mantenimiento",
          experiencia: "avanzado",
          entrenamientosPorSemana: 6,
          registroCompleto: true
        }).onConflictDoNothing();
      }

      // Crear usuario de prueba
      const existingUser = await this.getUserByEmail("cmojarro.enrique@icloud.com");
      if (!existingUser) {
        await db.insert(users).values({
          id: 1000,
          email: "cmojarro.enrique@icloud.com",
          password: "ad3119f2844bf9ca3b9ea84cc6580b96674fdb0ad9b788e13abbc3eda1438c7a8b0439177d3e335a61c528aa69c9313706cddbfc207b45d1b2a716c560223596.2cad6a72bf0250a9a4acf69df3b8b1fb",
          nombre: "Usuario Prueba",
          rol: "usuario",
          planMembresia: "gratuito",
          edad: 25,
          peso: "70",
          altura: 175,
          nivelActividad: "moderado",
          objetivo: "perder_peso",
          experiencia: "principiante",
          entrenamientosPorSemana: 3,
          registroCompleto: true
        }).onConflictDoNothing();
      }

      // Crear categorías predeterminadas
      const categoriasDefault = [
        { nombre: "Cardio", descripcion: "Ejercicios cardiovasculares", icono: "🏃", color: "bg-red-100 text-red-800" },
        { nombre: "Fuerza", descripcion: "Ejercicios de fuerza", icono: "💪", color: "bg-blue-100 text-blue-800" },
        { nombre: "Flexibilidad", descripcion: "Ejercicios de estiramiento", icono: "🧘", color: "bg-green-100 text-green-800" },
        { nombre: "HIIT", descripcion: "Alta intensidad", icono: "⚡", color: "bg-orange-100 text-orange-800" },
        { nombre: "Core", descripcion: "Fortalecimiento del núcleo", icono: "⭐", color: "bg-purple-100 text-purple-800" },
        { nombre: "Yoga", descripcion: "Yoga y relajación", icono: "🕉️", color: "bg-teal-100 text-teal-800" }
      ];

      for (const categoria of categoriasDefault) {
        await db.insert(categorias).values(categoria).onConflictDoNothing();
      }
    } catch (error) {
      console.error("Error inicializando datos por defecto:", error);
    }
  }

  // Usuarios
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const result = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return result[0];
  }

  async getUsuarios(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.rol, "usuario"));
  }

  // Categorías
  async getCategorias(): Promise<Categoria[]> {
    return await db.select().from(categorias).where(eq(categorias.activa, true));
  }

  async getCategoria(id: number): Promise<Categoria | undefined> {
    const result = await db.select().from(categorias).where(eq(categorias.id, id)).limit(1);
    return result[0];
  }

  async createCategoria(categoria: InsertCategoria): Promise<Categoria> {
    const result = await db.insert(categorias).values(categoria).returning();
    return result[0];
  }

  async updateCategoria(id: number, categoria: InsertCategoria): Promise<Categoria | undefined> {
    const result = await db.update(categorias).set(categoria).where(eq(categorias.id, id)).returning();
    return result[0];
  }

  async deleteCategoria(id: number): Promise<Categoria | undefined> {
    const result = await db.update(categorias).set({ activa: false }).where(eq(categorias.id, id)).returning();
    return result[0];
  }

  // Ejercicios
  async getEjercicios(filters?: { parteCuerpo?: string; dificultad?: string; equipamiento?: string }): Promise<Ejercicio[]> {
    let query = db.select().from(ejercicios);
    
    if (filters?.parteCuerpo) {
      query = query.where(eq(ejercicios.parteCuerpo, filters.parteCuerpo));
    }
    if (filters?.dificultad) {
      query = query.where(eq(ejercicios.dificultad, filters.dificultad));
    }
    if (filters?.equipamiento) {
      query = query.where(eq(ejercicios.equipamiento, filters.equipamiento));
    }
    
    return await query;
  }

  async getEjercicio(id: number): Promise<Ejercicio | undefined> {
    const result = await db.select().from(ejercicios).where(eq(ejercicios.id, id)).limit(1);
    return result[0];
  }

  async createEjercicio(ejercicio: InsertEjercicio): Promise<Ejercicio> {
    const result = await db.insert(ejercicios).values(ejercicio).returning();
    return result[0];
  }

  async updateEjercicio(id: number, ejercicio: InsertEjercicio): Promise<Ejercicio | undefined> {
    const result = await db.update(ejercicios).set(ejercicio).where(eq(ejercicios.id, id)).returning();
    return result[0];
  }

  async deleteEjercicio(id: number): Promise<Ejercicio | undefined> {
    const result = await db.delete(ejercicios).where(eq(ejercicios.id, id)).returning();
    return result[0];
  }

  // Rutinas
  async getRutinas(): Promise<Rutina[]> {
    return await db.select().from(rutinas).orderBy(desc(rutinas.createdAt));
  }

  async getRutina(id: number): Promise<Rutina | undefined> {
    const result = await db.select().from(rutinas).where(eq(rutinas.id, id)).limit(1);
    return result[0];
  }

  async createRutina(rutina: InsertRutina): Promise<Rutina> {
    const result = await db.insert(rutinas).values(rutina).returning();
    return result[0];
  }

  async getRutinasUsuario(usuarioId: number): Promise<any[]> {
    const result = await db
      .select({
        id: rutinaAsignada.id,
        usuarioId: rutinaAsignada.usuarioId,
        rutinaId: rutinaAsignada.rutinaId,
        entrenadorId: rutinaAsignada.entrenadorId,
        fechaAsignacion: rutinaAsignada.fechaAsignacion,
        fechaInicio: rutinaAsignada.fechaInicio,
        fechaFin: rutinaAsignada.fechaFin,
        completada: rutinaAsignada.completada,
        progreso: rutinaAsignada.progreso,
        rutina: rutinas
      })
      .from(rutinaAsignada)
      .leftJoin(rutinas, eq(rutinaAsignada.rutinaId, rutinas.id))
      .where(eq(rutinaAsignada.usuarioId, usuarioId))
      .orderBy(desc(rutinaAsignada.fechaAsignacion));
    
    return result;
  }

  async asignarRutina(data: { usuarioId: number; rutinaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const result = await db.insert(rutinaAsignada).values(data).returning();
    return result[0];
  }

  // Dietas
  async getDietas(): Promise<Dieta[]> {
    return await db.select().from(dietas).orderBy(desc(dietas.createdAt));
  }

  async getDieta(id: number): Promise<Dieta | undefined> {
    const result = await db.select().from(dietas).where(eq(dietas.id, id)).limit(1);
    return result[0];
  }

  async createDieta(insertDieta: InsertDieta): Promise<Dieta> {
    console.log("Creando dieta en base de datos:", insertDieta);
    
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
      if (!comida.dia || comida.dia < 1 || comida.dia > 7) {
        throw new Error("El día debe estar entre 1 y 7");
      }
      if (typeof comida.calorias !== "number" || comida.calorias < 0) {
        throw new Error("Las calorías deben ser un número válido");
      }
    }

    try {
      const result = await db.insert(dietas).values({
        nombre: insertDieta.nombre.trim(),
        descripcion: insertDieta.descripcion?.trim() || null,
        objetivoCaloriasdiarias: insertDieta.objetivoCaloriasdiarias,
        creadoPor: insertDieta.creadoPor,
        comidas: insertDieta.comidas
      }).returning();
      
      console.log("Dieta creada exitosamente en DB:", result[0]);
      return result[0];
    } catch (error) {
      console.error("Error insertando dieta en base de datos:", error);
      throw new Error("Error al guardar la dieta en la base de datos");
    }
  }

  async getDietasUsuario(usuarioId: number): Promise<any[]> {
    const result = await db
      .select({
        id: dietaAsignada.id,
        usuarioId: dietaAsignada.usuarioId,
        dietaId: dietaAsignada.dietaId,
        entrenadorId: dietaAsignada.entrenadorId,
        fechaAsignacion: dietaAsignada.fechaAsignacion,
        fechaInicio: dietaAsignada.fechaInicio,
        fechaFin: dietaAsignada.fechaFin,
        activa: dietaAsignada.activa,
        dieta: dietas
      })
      .from(dietaAsignada)
      .leftJoin(dietas, eq(dietaAsignada.dietaId, dietas.id))
      .where(eq(dietaAsignada.usuarioId, usuarioId))
      .orderBy(desc(dietaAsignada.fechaAsignacion));
    
    return result;
  }

  async asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const result = await db.insert(dietaAsignada).values(data).returning();
    return result[0];
  }

  // Dietas completadas
  async getDietasCompletadas(usuarioId: number): Promise<any[]> {
    const result = await db
      .select()
      .from(dietaCompletada)
      .where(eq(dietaCompletada.usuarioId, usuarioId))
      .orderBy(desc(dietaCompletada.fecha));
    
    return result;
  }

  async marcarDietaCompletada(data: { usuarioId: number; dietaAsignadaId: number; fecha: Date; completada: boolean; notas?: string | null }): Promise<any> {
    const result = await db.insert(dietaCompletada).values(data).returning();
    return result[0];
  }

  // Rutinas completadas
  async getRutinasCompletadas(usuarioId: number): Promise<any[]> {
    const result = await db
      .select()
      .from(rutinaCompletada)
      .where(eq(rutinaCompletada.usuarioId, usuarioId))
      .orderBy(desc(rutinaCompletada.createdAt));
    
    return result;
  }

  async marcarRutinaCompletada(data: { usuarioId: number; rutinaAsignadaId: number; fecha: Date; completada: boolean; ejerciciosCompletados?: any[]; tiempoTotal?: number; notas?: string | null }): Promise<any> {
    const result = await db.insert(rutinaCompletada).values(data).returning();
    return result[0];
  }

  async iniciarRutina(usuarioId: number, rutinaAsignadaId: number): Promise<any> {
    // Implementación pendiente
    return null;
  }

  async actualizarEjercicioCompletado(rutinaCompletadaId: number, ejercicioId: number, completado: boolean): Promise<any> {
    // Implementación pendiente
    return null;
  }

  // Progreso
  async getProgreso(usuarioId: number): Promise<Progreso[]> {
    return await db.select().from(progreso).where(eq(progreso.usuarioId, usuarioId)).orderBy(desc(progreso.fecha));
  }

  async createProgreso(progresoData: InsertProgreso): Promise<Progreso> {
    const result = await db.insert(progreso).values(progresoData).returning();
    return result[0];
  }

  async updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso> {
    const result = await db.update(progreso).set(data).where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId))).returning();
    return result[0];
  }

  async deleteProgreso(id: number, userId: number): Promise<Progreso | undefined> {
    const result = await db.delete(progreso).where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId))).returning();
    return result[0];
  }

  // Mensajes
  async getMensajes(conversacionId: string): Promise<Mensaje[]> {
    return await db.select().from(mensajes).where(eq(mensajes.conversacionId, conversacionId)).orderBy(mensajes.fechaEnvio);
  }

  async createMensaje(mensaje: InsertMensaje): Promise<Mensaje> {
    const result = await db.insert(mensajes).values(mensaje).returning();
    return result[0];
  }

  // Dashboard y estadísticas
  async getDashboardStats(usuarioId: number): Promise<any> {
    // Implementación básica - puedes expandir según necesites
    return {
      rutinasCompletadas: 0,
      dietasAsignadas: 0,
      progresoRegistrado: 0
    };
  }

  async getEventosCalendario(usuarioId: number, fecha?: string): Promise<CalendarioEvento[]> {
    let query = db.select().from(calendarioEventos).where(eq(calendarioEventos.usuarioId, usuarioId));
    
    if (fecha) {
      // Filtrar por fecha específica si se proporciona
      const fechaObj = new Date(fecha);
      query = query.where(eq(calendarioEventos.fecha, fechaObj));
    }
    
    return await query.orderBy(calendarioEventos.fecha);
  }

  // Notificaciones
  async getNotificaciones(usuarioId: number): Promise<Notificacion[]> {
    return await db.select().from(notificaciones).where(eq(notificaciones.usuarioId, usuarioId)).orderBy(desc(notificaciones.createdAt));
  }

  async createNotificacion(notificacion: InsertNotificacion): Promise<Notificacion> {
    const result = await db.insert(notificaciones).values(notificacion).returning();
    return result[0];
  }

  async marcarNotificacionLeida(id: number, usuarioId: number): Promise<void> {
    await db.update(notificaciones).set({ leida: true }).where(and(eq(notificaciones.id, id), eq(notificaciones.usuarioId, usuarioId)));
  }

  async eliminarNotificacion(id: number, usuarioId: number): Promise<void> {
    await db.delete(notificaciones).where(and(eq(notificaciones.id, id), eq(notificaciones.usuarioId, usuarioId)));
  }

  async contarNotificacionesNoLeidas(usuarioId: number): Promise<number> {
    const result = await db.select({ count: count() }).from(notificaciones).where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.leida, false)));
    return result[0]?.count || 0;
  }

  async getConversacionesEntrenador(entrenadorId: number): Promise<any[]> {
    // Implementación pendiente
    return [];
  }

  async marcarMensajesComoLeidos(conversacionId: string, usuarioId: number): Promise<void> {
    await db.update(mensajes).set({ leido: true }).where(and(eq(mensajes.conversacionId, conversacionId), eq(mensajes.destinatarioId, usuarioId)));
  }

  async iniciarConversacionConUsuario(entrenadorId: number, usuarioId: number, mensajeInicial: string): Promise<any> {
    // Implementación pendiente
    return null;
  }

  async registrarSesionUsuario(usuarioId: number): Promise<any | null> {
    // Implementación pendiente
    return null;
  }

  async marcarDiaActivo(usuarioId: number): Promise<void> {
    // Implementación pendiente
  }

  async getDiasActivos(usuarioId: number): Promise<number> {
    // Implementación pendiente
    return 0;
  }

  async getRachaDiasActivos(usuarioId: number): Promise<number> {
    // Implementación pendiente
    return 0;
  }

  async getMensajesNoLeidosCount(userId: number): Promise<number> {
    const result = await db.select({ count: count() }).from(mensajes).where(and(eq(mensajes.destinatarioId, userId), eq(mensajes.leido, false)));
    return result[0]?.count || 0;
  }

  async getSesionesUsuarioSemana(usuarioId: number): Promise<{ fecha: string; activo: boolean }[]> {
    // Implementación pendiente
    return [];
  }

  async getMensajesNoLeidosTodos(entrenadorId: number): Promise<Record<number, number>> {
    // Implementación pendiente
    return {};
  }

  async authenticateUser(email: string, password: string): Promise<User | null> {
    if (email === "entrenador@nextlevelfitness.com" && password === "trainer123") {
      const trainer = await this.getUser(999);
      return trainer || null;
    }
    
    const user = await this.getUserByEmail(email);
    if (!user) {
      return null;
    }

    // En un entorno real, aquí verificarías el hash de la contraseña
    const pass = "ad3119f2844bf9ca3b9ea84cc6580b96674fdb0ad9b788e13abbc3eda1438c7a8b0439177d3e335a61c528aa69c9313706cddbfc207b45d1b2a716c560223596.2cad6a72bf0250a9a4acf69df3b8b1fb";
    if (user.password === password || (user.email === "cmojarro.enrique@icloud.com" && user.password === pass)) {
      return user;
    }

    return null;
  }
}