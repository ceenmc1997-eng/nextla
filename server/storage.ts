import { 
  users, categorias, ejercicios, rutinas, rutinaAsignada, dietas, dietaAsignada, 
  progreso, mensajes, calendarioEventos,
  type User, type InsertUser, type Categoria, type InsertCategoria,
  type Ejercicio, type InsertEjercicio, type Rutina, type InsertRutina, 
  type Dieta, type InsertDieta, type Progreso, type InsertProgreso, 
  type Mensaje, type InsertMensaje, type CalendarioEvento
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  sessionStore: session.SessionStore;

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
}

export class MemStorage implements IStorage {
  sessionStore: session.SessionStore;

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

    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Crear cuenta de entrenador por defecto
    // Contraseña: trainer123 (será hasheada correctamente)
    const trainerUser: User = {
      id: 999,
      email: "entrenador@nextlevelfitness.com",
      password: "2882b5c39f1243abe7eed6254146600c2ab03cb5c201c14417f09da1fc18bf1189cbc1f5131cc1daa882c21a81df1b952441bbdfeac43be8da285fe3c920b4a1.bc6bac903ac02433bc4724f1b43483bc", // hash de "trainer123"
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
        nombre: "Strength",
        descripcion: "Ejercicios de fuerza y resistencia",
        icono: "💪",
        imagenUrl: null,
        color: "bg-indigo-100 text-indigo-800"
      },
      {
        nombre: "Flexible", 
        descripcion: "Ejercicios de flexibilidad y movilidad",
        icono: "🧘",
        imagenUrl: null,
        color: "bg-green-100 text-green-800"
      },
      {
        nombre: "Cardio",
        descripcion: "Ejercicios cardiovasculares",
        icono: "🏃",
        imagenUrl: null,
        color: "bg-red-100 text-red-800"
      },
      {
        nombre: "Balance",
        descripcion: "Ejercicios de equilibrio y estabilidad",
        icono: "⚖️",
        imagenUrl: null,
        color: "bg-purple-100 text-purple-800"
      },
      {
        nombre: "Pecho",
        descripcion: "Ejercicios para fortalecer el pecho",
        icono: "💪",
        imagenUrl: null,
        color: "bg-yellow-100 text-yellow-800"
      }
    ];

    categoriasDefault.forEach(categoria => {
      this.createCategoria(categoria);
    });

    // Crear ejercicios predeterminados
    const ejerciciosDefault = [
      {
        nombre: "Flexiones de Pecho",
        descripcion: "Ejercicio básico para fortalecer pecho, hombros y tríceps",
        instrucciones: "Colócate en posición de plancha, baja el pecho hasta casi tocar el suelo y empuja hacia arriba",
        categoriaId: 1,
        parteCuerpo: "pecho",
        dificultad: "principiante",
        equipamiento: "casa",
        duracion: 30,
        repeticiones: 15,
        series: 3,
        descanso: 60,
        calorias: 50,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Plancha",
        descripcion: "Ejercicio isométrico para fortalecer el core",
        instrucciones: "Mantén el cuerpo recto desde la cabeza hasta los pies, apoyado en antebrazos y puntas de los pies",
        categoriaId: 2,
        parteCuerpo: "core",
        dificultad: "principiante",
        equipamiento: "casa",
        duracion: 60,
        repeticiones: null,
        series: 3,
        descanso: 30,
        calorias: 30,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Burpees",
        descripcion: "Ejercicio completo que combina fuerza y cardio",
        instrucciones: "Desde posición de pie, baja a cuclillas, coloca las manos en el suelo, salta hacia atrás, haz una flexión, vuelve a cuclillas y salta arriba",
        categoriaId: 3,
        parteCuerpo: "cardio",
        dificultad: "intermedio",
        equipamiento: "casa",
        duracion: 45,
        repeticiones: 10,
        series: 3,
        descanso: 60,
        calorias: 80,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Yoga Tree Pose",
        descripcion: "Postura de equilibrio para mejorar balance y flexibilidad",
        instrucciones: "De pie, coloca un pie en la parte interior del muslo contrario, mantén el equilibrio con las manos en posición de oración",
        categoriaId: 4,
        parteCuerpo: "core",
        dificultad: "principiante",
        equipamiento: "casa",
        duracion: 30,
        repeticiones: null,
        series: 2,
        descanso: 15,
        calorias: 20,
        imagenUrl: null,
        videoUrl: null
      },
      {
        nombre: "Press de Pecho",
        descripcion: "Ejercicio para desarrollar fuerza en pecho y brazos",
        instrucciones: "Acostado en banco, empuja la barra desde el pecho hacia arriba manteniendo control",
        categoriaId: 5,
        parteCuerpo: "pecho",
        dificultad: "intermedio",
        equipamiento: "gimnasio",
        duracion: 45,
        repeticiones: 12,
        series: 4,
        descanso: 90,
        calorias: 60,
        imagenUrl: null,
        videoUrl: null
      }
    ];

    ejerciciosDefault.forEach(ejercicio => {
      this.createEjercicio(ejercicio);
    });
  }

  // Implementación de métodos de usuarios
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }
        equipamiento: "gimnasio",
        duracion: 120,
        repeticiones: 10,
        series: 4,
        descanso: 120,
        calorias: 100,
        imagenUrl: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400"
      },
      {
        nombre: "Peso Muerto",
        descripcion: "Ejercicio compuesto para todo el cuerpo",
        instrucciones: "Levanta la barra desde el suelo manteniendo la espalda recta",
        categoriaId: 2,
        parteCuerpo: "espalda",
        dificultad: "avanzado",
        equipamiento: "gimnasio",
        duracion: 150,
        repeticiones: 8,
        series: 4,
        descanso: 180,
        calorias: 150,
        imagenUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400"
      },
      {
        nombre: "Burpees",
        descripcion: "Ejercicio de cuerpo completo de alta intensidad",
        instrucciones: "Combina sentadilla, plancha, flexión y salto",
        categoriaId: 7,
        parteCuerpo: "cardio",
        dificultad: "intermedio",
        equipamiento: "casa",
        duracion: 30,
        repeticiones: 10,
        series: 3,
        descanso: 90,
        calorias: 120,
        imagenUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400"
      }
    ];

    ejerciciosDefault.forEach(ejercicio => {
      this.createEjercicio(ejercicio);
    });

    // Crear rutinas predeterminadas
    const rutinasDefault = [
      {
        nombre: "Fuerza Completa",
        descripcion: "Rutina de fuerza para todo el cuerpo",
        dificultad: "intermedio",
        duracionTotal: 45,
        caloriasTotal: 320,
        imagenUrl: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400",
        creadoPor: null,
        esPublica: true,
        ejercicios: [
          { ejercicioId: 1, orden: 1, series: 3, repeticiones: 15, duracion: 30, descanso: 60 },
          { ejercicioId: 2, orden: 2, series: 3, repeticiones: 20, duracion: 45, descanso: 90 },
          { ejercicioId: 3, orden: 3, series: 3, repeticiones: 1, duracion: 60, descanso: 60 }
        ]
      },
      {
        nombre: "Cardio HIIT",
        descripcion: "Entrenamiento de alta intensidad",
        dificultad: "avanzado",
        duracionTotal: 30,
        caloriasTotal: 450,
        imagenUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400",
        creadoPor: null,
        esPublica: true,
        ejercicios: [
          { ejercicioId: 6, orden: 1, series: 4, repeticiones: 10, duracion: 30, descanso: 30 },
          { ejercicioId: 2, orden: 2, series: 4, repeticiones: 15, duracion: 30, descanso: 30 }
        ]
      }
    ];

    rutinasDefault.forEach(rutina => {
      this.createRutina(rutina);
    });

    // Crear dietas predeterminadas
    const dietasDefault = [
      {
        nombre: "Plan Balanceado",
        descripcion: "Dieta equilibrada para mantenimiento",
        objetivoCaloriasdiarias: 2000,
        creadoPor: null,
        comidas: [
          {
            tipo: "desayuno" as const,
            nombre: "Avena con frutas",
            calorias: 350,
            proteinas: 12,
            carbohidratos: 60,
            grasas: 8,
            ingredientes: ["Avena", "Plátano", "Arándanos", "Leche de almendras"],
            instrucciones: "Cocinar la avena con leche de almendras y agregar frutas"
          },
          {
            tipo: "almuerzo" as const,
            nombre: "Pollo con quinoa",
            calorias: 600,
            proteinas: 45,
            carbohidratos: 55,
            grasas: 15,
            ingredientes: ["Pechuga de pollo", "Quinoa", "Verduras mixtas"],
            instrucciones: "Cocinar el pollo a la plancha y acompañar con quinoa y verduras"
          },
          {
            tipo: "cena" as const,
            nombre: "Salmón con verduras",
            calorias: 450,
            proteinas: 35,
            carbohidratos: 20,
            grasas: 25,
            ingredientes: ["Salmón", "Brócoli", "Espárragos"],
            instrucciones: "Hornear el salmón con verduras al vapor"
          }
        ]
      }
    ];

    dietasDefault.forEach(dieta => {
      this.createDieta(dieta);
    });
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
      rol: "usuario", // Por defecto todos son usuarios (clientes)
      planMembresia: "gratuito", // Plan gratuito por defecto
      telefono: insertUser.telefono || null, // Asegurar que telefono sea null si está undefined
      edad: null,
      peso: null,
      altura: null,
      nivelActividad: null,
      objetivo: null,
      experiencia: null,
      entrenamientosPorSemana: null,
      lesiones: null,
      registroCompleto: false
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("Usuario no encontrado");
    const updatedUser = { ...user, ...data };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getUsuarios(): Promise<User[]> {
    return Array.from(this.users.values()).filter(user => user.rol === "usuario");
  }

  // Implementación de métodos de categorías
  async getCategorias(): Promise<Categoria[]> {
    return Array.from(this.categorias.values()).filter(cat => cat.activa);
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
      ejercicios = ejercicios.filter(e => e.equipamiento === filters.equipamiento || e.equipamiento === "ambos");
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

  // Implementación de métodos de rutinas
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

  async getRutinasUsuario(usuarioId: number): Promise<any[]> {
    const asignaciones = Array.from(this.rutinasAsignadas.values())
      .filter(asignacion => asignacion.usuarioId === usuarioId);

    return Promise.all(asignaciones.map(async asignacion => {
      const rutina = await this.getRutina(asignacion.rutinaId);
      return { ...asignacion, rutina };
    }));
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

  // Implementación de métodos de dietas
  async getDietas(): Promise<Dieta[]> {
    return Array.from(this.dietas.values());
  }

  async getDieta(id: number): Promise<Dieta | undefined> {
    return this.dietas.get(id);
  }

  async createDieta(insertDieta: InsertDieta): Promise<Dieta> {
    const id = this.currentDietaId++;
    const dieta: Dieta = { 
      ...insertDieta, 
      id,
      createdAt: new Date()
    };
    this.dietas.set(id, dieta);
    return dieta;
  }

  async getDietasUsuario(usuarioId: number): Promise<any[]> {
    const asignaciones = Array.from(this.dietasAsignadas.values())
      .filter(asignacion => asignacion.usuarioId === usuarioId && asignacion.activa);

    return Promise.all(asignaciones.map(async asignacion => {
      const dieta = await this.getDieta(asignacion.dietaId);
      return { ...asignacion, dieta };
    }));
  }

  async asignarDieta(data: { usuarioId: number; dietaId: number; entrenadorId: number; fechaInicio?: Date; fechaFin?: Date }): Promise<any> {
    const id = this.currentDietaAsignadaId++;
    const asignacion = {
      id,
      ...data,
      fechaAsignacion: new Date(),
      activa: true
    };
    this.dietasAsignadas.set(id, asignacion);
    return asignacion;
  }

  // Implementación de métodos de progreso
  async getProgreso(usuarioId: number): Promise<Progreso[]> {
    return Array.from(this.progresos.values())
      .filter(progreso => progreso.usuarioId === usuarioId)
      .sort((a, b) => {
        const fechaA = a.fecha ? new Date(a.fecha).getTime() : 0;
        const fechaB = b.fecha ? new Date(b.fecha).getTime() : 0;
        return fechaB - fechaA;
      });
  }

  async createProgreso(insertProgreso: InsertProgreso): Promise<Progreso> {
    console.log("Creando progreso con datos:", insertProgreso);
    
    const id = this.currentProgresoId++;
    const progreso: Progreso = { 
      id,
      usuarioId: insertProgreso.usuarioId,
      fecha: insertProgreso.fecha ? new Date(insertProgreso.fecha) : new Date(),
      peso: insertProgreso.peso || null,
      porcentajeGrasa: insertProgreso.porcentajeGrasa || null,
      masa_muscular: insertProgreso.masa_muscular || null,
      notas: insertProgreso.notas || null,
      fotos: null,
      medidas: insertProgreso.medidas || null
    };
    
    this.progresos.set(id, progreso);
    console.log("Progreso guardado exitosamente:", progreso);
    return progreso;
  }

  async updateProgreso(id: number, userId: number, data: InsertProgreso): Promise<Progreso> {
    const progresoToUpdate = this.progresos.get(id);

    if (!progresoToUpdate || progresoToUpdate.usuarioId !== userId) {
      throw new Error("Progreso no encontrado o no autorizado");
    }

    const updatedProgreso = {
      ...progresoToUpdate,
      ...data
    };

    this.progresos.set(id, updatedProgreso);
    return updatedProgreso;
  }

  async deleteProgreso(id: number, userId: number): Promise<Progreso | undefined> {
    const progresoToDelete = this.progresos.get(id);

    if (!progresoToDelete || progresoToDelete.usuarioId !== userId) {
      return undefined;
    }

    this.progresos.delete(id);
    return progresoToDelete;
  }

  // Implementación de métodos de mensajes
  async getMensajes(conversacionId: string): Promise<Mensaje[]> {
    return Array.from(this.mensajes.values())
      .filter(mensaje => mensaje.conversacionId === conversacionId)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  async createMensaje(insertMensaje: InsertMensaje): Promise<Mensaje> {
    const id = this.currentMensajeId++;
    const mensaje: Mensaje = { 
      ...insertMensaje, 
      id,
      timestamp: new Date(),
      leido: false
    };
    this.mensajes.set(id, mensaje);
    return mensaje;
  }

  // Métodos de dashboard y estadísticas
  async getDashboardStats(usuarioId: number): Promise<any> {
    const progreso = await this.getProgreso(usuarioId);
    const rutinasAsignadas = await this.getRutinasUsuario(usuarioId);

    const pesoActual = progreso.length > 0 ? progreso[0].peso : null;
    const rutinasCompletadas = rutinasAsignadas.filter(r => r.completada).length;
    const totalRutinas = rutinasAsignadas.length;

    return {
      pesoActual,
      rutinasCompletadas,
      totalRutinas,
      caloriasQuemadas: 2350,
      tiempoActivo: "4h 25m",
      racha: 12
    };
  }

  async getEventosCalendario(usuarioId: number, fecha?: string): Promise<CalendarioEvento[]> {
    let eventos = Array.from(this.eventos.values())
      .filter(evento => evento.usuarioId === usuarioId);

    if (fecha) {
      const fechaObj = new Date(fecha);
      eventos = eventos.filter(evento => {
        const eventoFecha = new Date(evento.fecha);
        return eventoFecha.toDateString() === fechaObj.toDateString();
      });
    }

    return eventos.sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
  }

  // Implementación de métodos de dietas completadas
  async getDietasCompletadas(usuarioId: number): Promise<any[]> {
    return Array.from(this.dietasCompletadas.values())
      .filter(completada => completada.usuarioId === usuarioId);
  }

  async marcarDietaCompletada(data: { usuarioId: number; dietaAsignadaId: number; fecha: Date; completada: boolean; notas?: string | null }): Promise<any> {
    const id = this.currentDietaCompletadaId++;
    const dietaCompletada = {
      id,
      ...data,
      fechaCompletado: new Date()
    };
    this.dietasCompletadas.set(id, dietaCompletada);
    return dietaCompletada;
  }

  async getRutinasCompletadas(usuarioId: number): Promise<any[]> {
    return Array.from(this.rutinasCompletadas.values())
      .filter((rutina: any) => rutina.usuarioId === usuarioId);
  }

  async marcarRutinaCompletada(data: { usuarioId: number; rutinaAsignadaId: number; fecha: Date; completada: boolean; ejerciciosCompletados?: any[]; tiempoTotal?: number; notas?: string | null }): Promise<any> {
    const id = this.currentRutinaCompletadaId++;
    const rutinaCompletada = {
      id,
      ...data,
      createdAt: new Date()
    };
    this.rutinasCompletadas.set(id, rutinaCompletada);
    return rutinaCompletada;
  }

  async iniciarRutina(usuarioId: number, rutinaAsignadaId: number): Promise<any> {
    const today = new Date();
    const existing = Array.from(this.rutinasCompletadas.values())
      .find((r: any) => r.usuarioId === usuarioId && r.rutinaAsignadaId === rutinaAsignadaId && 
             new Date(r.fecha).toDateString() === today.toDateString());
    
    if (existing) {
      return existing;
    }

    const rutinaAsignada = this.rutinasAsignadas.get(rutinaAsignadaId);
    if (!rutinaAsignada) throw new Error('Rutina asignada no encontrada');

    const rutina = this.rutinas.get(rutinaAsignada.rutinaId);
    if (!rutina || !rutina.ejercicios) throw new Error('Rutina no encontrada');

    const ejerciciosCompletados = rutina.ejercicios.map((ej: any) => ({
      ejercicioId: ej.ejercicioId,
      completado: false,
      series: ej.series,
      repeticiones: ej.repeticiones
    }));

    return this.marcarRutinaCompletada({
      usuarioId,
      rutinaAsignadaId,
      fecha: today,
      completada: false,
      ejerciciosCompletados,
      tiempoTotal: 0,
      notas: null
    });
  }

  async actualizarEjercicioCompletado(rutinaCompletadaId: number, ejercicioId: number, completado: boolean): Promise<any> {
    const rutinaCompletada = this.rutinasCompletadas.get(rutinaCompletadaId);
    if (!rutinaCompletada) throw new Error('Rutina completada no encontrada');

    if (rutinaCompletada.ejerciciosCompletados) {
      const ejercicio = rutinaCompletada.ejerciciosCompletados.find((ej: any) => ej.ejercicioId === ejercicioId);
      if (ejercicio) {
        ejercicio.completado = completado;
      }

      // Verificar si todos los ejercicios están completados
      const todosCompletados = rutinaCompletada.ejerciciosCompletados.every((ej: any) => ej.completado);
      rutinaCompletada.completada = todosCompletados;
    }

    this.rutinasCompletadas.set(rutinaCompletadaId, rutinaCompletada);
    return rutinaCompletada;
  }
}

export const storage = new MemStorage();