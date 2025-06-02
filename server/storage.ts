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
import { eq, and, desc, count, sql, gte, lte, like, or } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

export interface IStorage {
  sessionStore: session.SessionStore;

  // Usuarios
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
  getUsuarios(): Promise<User[]>;
  authenticateUser(email: string, password: string): Promise<User | null>;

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
  completarEjercicio(rutinaCompletadaId: number, ejercicioId: number): Promise<any>;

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
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    const pgStore = connectPg(session);
    this.sessionStore = new pgStore({
      conString: process.env.DATABASE_URL!,
      createTableIfMissing: true,
      ttl: 7 * 24 * 60 * 60, // 7 days
    });
  }

  // Usuarios
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async authenticateUser(email: string, password: string): Promise<User | null> {
    const user = await this.getUserByEmail(email);
    if (user && user.password === password) {
      return user;
    }
    return null;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  async getUsuarios(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Categorías
  async getCategorias(): Promise<Categoria[]> {
    return await db.select().from(categorias).where(eq(categorias.activa, true)).orderBy(categorias.nombre);
  }

  async getCategoria(id: number): Promise<Categoria | undefined> {
    const [categoria] = await db.select().from(categorias).where(eq(categorias.id, id));
    return categoria;
  }

  async createCategoria(insertCategoria: InsertCategoria): Promise<Categoria> {
    const [categoria] = await db.insert(categorias).values(insertCategoria).returning();
    return categoria;
  }

  async updateCategoria(id: number, data: InsertCategoria): Promise<Categoria | undefined> {
    const [categoria] = await db.update(categorias).set(data).where(eq(categorias.id, id)).returning();
    return categoria;
  }

  async deleteCategoria(id: number): Promise<Categoria | undefined> {
    const [categoria] = await db.update(categorias).set({ activa: false }).where(eq(categorias.id, id)).returning();
    return categoria;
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

    return await query.orderBy(ejercicios.nombre);
  }

  async getEjercicio(id: number): Promise<Ejercicio | undefined> {
    const [ejercicio] = await db.select().from(ejercicios).where(eq(ejercicios.id, id));
    return ejercicio;
  }

  async createEjercicio(insertEjercicio: InsertEjercicio): Promise<Ejercicio> {
    const [ejercicio] = await db.insert(ejercicios).values(insertEjercicio).returning();
    return ejercicio;
  }

  async updateEjercicio(id: number, data: InsertEjercicio): Promise<Ejercicio | undefined> {
    const [ejercicio] = await db.update(ejercicios).set(data).where(eq(ejercicios.id, id)).returning();
    return ejercicio;
  }

  async deleteEjercicio(id: number): Promise<Ejercicio | undefined> {
    const [ejercicio] = await db.delete(ejercicios).where(eq(ejercicios.id, id)).returning();
    return ejercicio;
  }

  // Rutinas
  async getRutinas(): Promise<Rutina[]> {
    return await db.select().from(rutinas).orderBy(desc(rutinas.createdAt));
  }

  async getRutina(id: number): Promise<Rutina | undefined> {
    const [rutina] = await db.select().from(rutinas).where(eq(rutinas.id, id));
    return rutina;
  }

  async createRutina(insertRutina: InsertRutina): Promise<Rutina> {
    const [rutina] = await db.insert(rutinas).values(insertRutina).returning();
    return rutina;
  }

  async getRutinasUsuario(usuarioId: number): Promise<any[]> {
    const result = await db
      .select({
        id: rutinaAsignada.id,
        rutina: rutinas,
        fechaAsignacion: rutinaAsignada.fechaAsignacion,
        fechaInicio: rutinaAsignada.fechaInicio,
        fechaFin: rutinaAsignada.fechaFin,
        completada: rutinaAsignada.completada,
        progreso: rutinaAsignada.progreso
      })
      .from(rutinaAsignada)
      .innerJoin(rutinas, eq(rutinaAsignada.rutinaId, rutinas.id))
      .where(eq(rutinaAsignada.usuarioId, usuarioId))
      .orderBy(desc(rutinaAsignada.fechaAsignacion));

    return result;
  }

  async asignarRutina(data: { usuarioId: number; rutinaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const [asignacion] = await db.insert(rutinaAsignada).values(data).returning();
    return asignacion;
  }

  // Dietas
  async getDietas(): Promise<Dieta[]> {
    return await db.select().from(dietas).orderBy(desc(dietas.createdAt));
  }

  async getDieta(id: number): Promise<Dieta | undefined> {
    const [dieta] = await db.select().from(dietas).where(eq(dietas.id, id));
    return dieta;
  }

  async createDieta(insertDieta: InsertDieta): Promise<Dieta> {
    const [dieta] = await db.insert(dietas).values(insertDieta).returning();
    return dieta;
  }

  async getDietasUsuario(usuarioId: number): Promise<any[]> {
    const result = await db
      .select({
        id: dietaAsignada.id,
        dieta: dietas,
        fechaAsignacion: dietaAsignada.fechaAsignacion,
        fechaInicio: dietaAsignada.fechaInicio,
        fechaFin: dietaAsignada.fechaFin,
        activa: dietaAsignada.activa
      })
      .from(dietaAsignada)
      .innerJoin(dietas, eq(dietaAsignada.dietaId, dietas.id))
      .where(eq(dietaAsignada.usuarioId, usuarioId))
      .orderBy(desc(dietaAsignada.fechaAsignacion));

    return result;
  }

  async asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const [asignacion] = await db.insert(dietaAsignada).values(data).returning();
    return asignacion;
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
    const [completada] = await db.insert(dietaCompletada).values(data).returning();
    return completada;
  }

  // Rutinas completadas
  async getRutinasCompletadas(usuarioId: number): Promise<any[]> {
    const result = await db
      .select()
      .from(rutinaCompletada)
      .where(eq(rutinaCompletada.usuarioId, usuarioId))
      .orderBy(desc(rutinaCompletada.fecha));

    return result;
  }

  async marcarRutinaCompletada(data: { usuarioId: number; rutinaAsignadaId: number; fecha: Date; completada: boolean; ejerciciosCompletados?: any[]; tiempoTotal?: number; notas?: string | null }): Promise<any> {
    const [completada] = await db.insert(rutinaCompletada).values(data).returning();
    return completada;
  }

  async iniciarRutina(usuarioId: number, rutinaAsignadaId: number): Promise<any> {
    const fecha = new Date();
    const [rutina] = await db.insert(rutinaCompletada).values({
      usuarioId,
      rutinaAsignadaId,
      fecha,
      completada: false,
      ejerciciosCompletados: [],
      tiempoTotal: 0
    }).returning();
    return rutina;
  }

  async actualizarEjercicioCompletado(rutinaCompletadaId: number, ejercicioId: number, completado: boolean): Promise<any> {
    return { success: true };
  }

  async completarEjercicio(rutinaCompletadaId: number, ejercicioId: number): Promise<any> {
    return { success: true };
  }

  // Progreso
  async getProgreso(usuarioId: number): Promise<Progreso[]> {
    return await db.select().from(progreso).where(eq(progreso.usuarioId, usuarioId)).orderBy(desc(progreso.fecha));
  }

  async createProgreso(insertProgreso: InsertProgreso): Promise<Progreso> {
    const progresoData = {
      ...insertProgreso,
      fotos: []
    };
    const [nuevoProgreso] = await db.insert(progreso).values(progresoData).returning();
    return nuevoProgreso;
  }

  async updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso> {
    const [actualizado] = await db.update(progreso).set(data).where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId))).returning();
    return actualizado;
  }

  async deleteProgreso(id: number, userId: number): Promise<Progreso | undefined> {
    const [eliminado] = await db.delete(progreso).where(and(eq(progreso.id, id), eq(progreso.usuarioId, userId))).returning();
    return eliminado;
  }

  // Mensajes
  async getMensajes(conversacionId: string): Promise<Mensaje[]> {
    return await db.select().from(mensajes).where(eq(mensajes.conversacionId, conversacionId)).orderBy(mensajes.fechaEnvio);
  }

  async createMensaje(insertMensaje: InsertMensaje): Promise<Mensaje> {
    const [mensaje] = await db.insert(mensajes).values(insertMensaje).returning();
    return mensaje;
  }

  async getConversacionesEntrenador(entrenadorId: number): Promise<any[]> {
    const conversaciones = await db
      .select({
        conversacionId: mensajes.conversacionId,
        usuario: {
          id: users.id,
          nombre: users.nombre,
          email: users.email
        },
        ultimoMensaje: {
          mensaje: mensajes.mensaje,
          fecha: mensajes.fechaEnvio,
          leido: mensajes.leido
        }
      })
      .from(mensajes)
      .innerJoin(users, eq(mensajes.remitenteId, users.id))
      .where(eq(mensajes.destinatarioId, entrenadorId))
      .orderBy(desc(mensajes.fechaEnvio))
      .groupBy(mensajes.conversacionId, users.id, mensajes.mensaje, mensajes.fechaEnvio, mensajes.leido);

    return conversaciones;
  }

  async iniciarConversacionConUsuario(entrenadorId: number, usuarioId: number, mensajeInicial: string): Promise<any> {
    const conversacionId = `${Math.min(entrenadorId, usuarioId)}-${Math.max(entrenadorId, usuarioId)}`;
    
    const mensaje = await this.createMensaje({
      conversacionId,
      remitenteId: entrenadorId,
      destinatarioId: usuarioId,
      mensaje: mensajeInicial,
      tipo: "texto" as const,
      leido: false
    });

    return { conversacionId, mensaje };
  }

  async marcarMensajesComoLeidos(conversacionId: string, usuarioId: number): Promise<void> {
    await db.update(mensajes)
      .set({ leido: true })
      .where(and(
        eq(mensajes.conversacionId, conversacionId),
        eq(mensajes.destinatarioId, usuarioId)
      ));
  }

  // Dashboard y estadísticas
  async getDashboardStats(usuarioId: number): Promise<any> {
    const rutinasCount = await db.select({ count: count() }).from(rutinas).where(eq(rutinas.creadoPor, usuarioId));
    const dietasCount = await db.select({ count: count() }).from(dietas).where(eq(dietas.creadoPor, usuarioId));
    
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy);
    manana.setDate(manana.getDate() + 1);

    const mensajesHoyCount = await db.select({ count: count() })
      .from(mensajes)
      .where(and(
        eq(mensajes.remitenteId, usuarioId),
        gte(mensajes.fechaEnvio, hoy),
        lte(mensajes.fechaEnvio, manana)
      ));

    return {
      rutinasCreadas: rutinasCount[0].count,
      dietasCreadas: dietasCount[0].count,
      mensajesHoy: mensajesHoyCount[0].count,
      progresosRegistrados: 0
    };
  }

  async getEventosCalendario(usuarioId: number, fecha?: string): Promise<CalendarioEvento[]> {
    let query = db.select().from(calendarioEventos).where(eq(calendarioEventos.usuarioId, usuarioId));
    
    if (fecha) {
      const fechaInicio = new Date(fecha);
      const fechaFin = new Date(fecha);
      fechaFin.setDate(fechaFin.getDate() + 1);
      
      query = query.where(and(
        eq(calendarioEventos.usuarioId, usuarioId),
        gte(calendarioEventos.fecha, fechaInicio),
        lte(calendarioEventos.fecha, fechaFin)
      ));
    }

    return await query.orderBy(calendarioEventos.fecha);
  }

  // Notificaciones
  async getNotificaciones(usuarioId: number): Promise<Notificacion[]> {
    return await db.select().from(notificaciones).where(eq(notificaciones.usuarioId, usuarioId)).orderBy(desc(notificaciones.createdAt));
  }

  async createNotificacion(insertNotificacion: InsertNotificacion): Promise<Notificacion> {
    const [notificacion] = await db.insert(notificaciones).values(insertNotificacion).returning();
    return notificacion;
  }

  async marcarNotificacionLeida(id: number, usuarioId: number): Promise<void> {
    await db.update(notificaciones)
      .set({ leida: true })
      .where(and(eq(notificaciones.id, id), eq(notificaciones.usuarioId, usuarioId)));
  }

  async eliminarNotificacion(id: number, usuarioId: number): Promise<void> {
    await db.delete(notificaciones)
      .where(and(eq(notificaciones.id, id), eq(notificaciones.usuarioId, usuarioId)));
  }

  async contarNotificacionesNoLeidas(usuarioId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(notificaciones)
      .where(and(eq(notificaciones.usuarioId, usuarioId), eq(notificaciones.leida, false)));
    
    return result.count;
  }

  async registrarSesionUsuario(usuarioId: number): Promise<any | null> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const [sesion] = await db.insert(sesionesUsuario).values({
      usuarioId,
      fecha: hoy,
      diaActivo: false,
      tiempoEnSesion: 0
    }).onConflictDoUpdate({
      target: [sesionesUsuario.usuarioId, sesionesUsuario.fecha],
      set: {
        ultimaActividad: new Date()
      }
    }).returning();

    return sesion;
  }

  async marcarDiaActivo(usuarioId: number): Promise<void> {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    await db.update(sesionesUsuario)
      .set({ diaActivo: true })
      .where(and(eq(sesionesUsuario.usuarioId, usuarioId), eq(sesionesUsuario.fecha, hoy)));
  }

  async getDiasActivos(usuarioId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(sesionesUsuario)
      .where(and(eq(sesionesUsuario.usuarioId, usuarioId), eq(sesionesUsuario.diaActivo, true)));
    
    return result.count;
  }

  async getRachaDiasActivos(usuarioId: number): Promise<number> {
    return 0;
  }

  async getMensajesNoLeidosCount(userId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(mensajes)
      .where(and(eq(mensajes.destinatarioId, userId), eq(mensajes.leido, false)));
    
    return result.count;
  }
}

export const storage = new DatabaseStorage();