import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import fsSync from "fs";
import ffmpeg from "fluent-ffmpeg";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertDietaSchema, insertProgresoSchema, insertMensajeSchema } from "@shared/schema";
import { z } from "zod";
import { setupPaymentRoutes } from "./payment-routes";
import { saveSelectedPlan, getActiveSelection, cleanExpiredSelections } from "./plan-selection-routes";
import { getStripeStats, getRecentPayments, getSubscriptionStats } from "./stripe-stats-routes";

// Función para verificar y desactivar asignaciones expiradas
async function checkExpiredAssignments() {
  try {
    const now = new Date();

    // Verificar rutinas expiradas
    const rutinasAsignadas = await storage.getRutinasAsignaciones();
    for (const asignacion of rutinasAsignadas) {
      if (asignacion.activa && asignacion.fechaFin && new Date(asignacion.fechaFin) <= now) {
        console.log(`Desactivando rutina expirada: ${asignacion.id}`);
        await storage.desactivarRutinaAsignada(asignacion.id);

        // Crear notificación para el usuario
        await storage.createNotificacion({
          usuarioId: asignacion.usuarioId,
          tipo: "rutina_expirada",
          titulo: "Rutina completada",
          mensaje: "Tu rutina de entrenamiento ha finalizado. Tu entrenador puede asignarte una nueva.",
          leida: false
        });
      }
    }

    // Verificar dietas expiradas
    const dietasAsignadas = await storage.getDietasAsignaciones();
    for (const asignacion of dietasAsignadas) {
      if (asignacion.activa && asignacion.fechaFin && new Date(asignacion.fechaFin) <= now) {
        console.log(`Desactivando dieta expirada: ${asignacion.id}`);
        await storage.desactivarDietaAsignada(asignacion.id);

        // Crear notificación para el usuario
        await storage.createNotificacion({
          usuarioId: asignacion.usuarioId,
          tipo: "dieta_expirada",
          titulo: "Plan nutricional completado",
          mensaje: "Tu plan nutricional ha finalizado. Tu entrenador puede asignarte uno nuevo.",
          leida: false
        });
      }
    }
  } catch (error: any) {
    // Silently handle database connection errors during startup
    if (error?.code === 'XX000' && error?.message?.includes('endpoint has been disabled')) {
      // Database endpoint temporarily unavailable - will retry on next interval
      return;
    }
    console.error("Error checking expired assignments:", error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check endpoint for production deployment
  app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
  });

  // Configurar Express para manejar archivos grandes
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ 
    limit: '50mb', 
    extended: true,
    parameterLimit: 50000 
  }));

  // Configurar autenticación
  setupAuth(app);

  // Configurar rutas de pago
  setupPaymentRoutes(app, storage);

  // Verificar asignaciones expiradas cada hora
  setInterval(checkExpiredAssignments, 60 * 60 * 1000); // 1 hora

  // Verificar inmediatamente al iniciar
  checkExpiredAssignments();

  // Configurar multer para subida de archivos
  const categoriesDir = path.join(process.cwd(), 'uploads', 'categories');
  const chatDir = path.join(process.cwd(), 'uploads', 'chat');
  const exercisesDir = path.join(process.cwd(), 'uploads', 'exercises');
  const progressDir = path.join(process.cwd(), 'uploads', 'progress');

  if (!fsSync.existsSync(categoriesDir)) {
    fsSync.mkdirSync(categoriesDir, { recursive: true });
  }
  if (!fsSync.existsSync(chatDir)) {
    fsSync.mkdirSync(chatDir, { recursive: true });
  }
  if (!fsSync.existsSync(exercisesDir)) {
    fsSync.mkdirSync(exercisesDir, { recursive: true });
  }
  if (!fsSync.existsSync(progressDir)) {
    fsSync.mkdirSync(progressDir, { recursive: true });
  }

  // Servir archivos estáticos
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  const storageConfig = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, categoriesDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, 'category-' + uniqueSuffix + path.extname(file.originalname));
    }
  });

  const chatStorageConfig = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, chatDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, 'chat-' + uniqueSuffix + path.extname(file.originalname));
    }
  });

  const exerciseStorageConfig = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, exercisesDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const extension = path.extname(file.originalname);
      cb(null, 'exercise-' + uniqueSuffix + extension);
    }
  });

  const upload = multer({ 
    storage: storageConfig,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB para permitir videos
    fileFilter: (req, file, cb) => {
      const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const allowedVideoTypes = ['video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime'];

      if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Solo se permiten archivos de imagen o video'));
      }
    }
  });

  const chatUpload = multer({ 
    storage: chatStorageConfig,
    limits: { fileSize: 100 * 1024 * 1024 }, // 100MB para multimedia (especialmente videos)
    fileFilter: (req, file, cb) => {
      const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      const allowedVideoTypes = [
        'video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime',
        'video/x-msvideo', 'video/3gpp', 'video/3gpp2', 'video/x-ms-wmv',
        'video/mp2t', 'video/mpeg', 'video/ogg'
      ];
      const allowedAudioTypes = ['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/x-m4a', 'audio/mp4', 'audio/aac', 'audio/opus'];
      const allowedDocumentTypes = [
        'application/pdf', 
        'text/plain', 
        'application/msword', 
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];

      console.log('File type received:', file.mimetype, 'Original name:', file.originalname, 'Size:', file.size);

      // Verificar por tipo MIME
      const isValidType = allowedImageTypes.includes(file.mimetype) || 
                         allowedVideoTypes.includes(file.mimetype) || 
                         allowedAudioTypes.includes(file.mimetype) ||
                         allowedDocumentTypes.includes(file.mimetype);

      // También verificar por extensión como fallback
      const extension = file.originalname.toLowerCase().split('.').pop();
      const allowedExtensions = [
        'jpg', 'jpeg', 'png', 'gif', 'webp',
        'mp4', 'mov', 'avi', 'webm', '3gp',
        'mp3', 'wav', 'm4a', 'ogg',
        'pdf', 'txt', 'doc', 'docx', 'xls', 'xlsx'
      ];
      const isValidExtension = allowedExtensions.includes(extension || '');

      if (isValidType || isValidExtension) {
        cb(null, true);
      } else {
        console.error(`Tipo de archivo rechazado: ${file.mimetype}, extensión: ${extension}`);
        cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}. Solo se permiten archivos de imagen, video, audio y documentos (PDF, TXT, DOC, DOCX, XLS, XLSX).`));
      }
    }
  });

  const exerciseUpload = multer({
    storage: exerciseStorageConfig,
    limits: { 
      fileSize: 50 * 1024 * 1024, // 50MB para videos de ejercicios
      fieldSize: 50 * 1024 * 1024,
      parts: 1000,
      fields: 1000
    },
    fileFilter: (req, file, cb) => {
      const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      const allowedVideoTypes = ['video/mp4', 'video/mov', 'video/quicktime', 'video/avi', 'video/webm'];

      console.log('Exercise file type received:', file.mimetype, 'Original name:', file.originalname);

      if (allowedImageTypes.includes(file.mimetype) || allowedVideoTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        console.error(`Exercise file type rejected: ${file.mimetype}`);
        cb(new Error('Solo se permiten imágenes (JPG, PNG, WebP) y videos (MP4, MOV, AVI, WebM) para ejercicios'));
      }
    }
  });

  // Servir archivos estáticos
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    console.log('Auth check - isAuthenticated:', req.isAuthenticated());
    console.log('Auth check - user:', req.user);

    if (!req.isAuthenticated() || !req.user) {
      console.log('Authentication failed - redirecting to login');
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  const requireTrainer = (req: any, res: any, next: any) => {
    console.log('=== TRAINER AUTH CHECK ===');
    console.log('Request URL:', req.url);
    console.log('Request method:', req.method);
    console.log('Session ID:', req.sessionID);
    console.log('Session data:', req.session);
    console.log('isAuthenticated():', req.isAuthenticated());
    console.log('User object:', req.user);
    console.log('User role:', req.user?.rol);
    console.log('=== END TRAINER AUTH CHECK ===');

    if (!req.isAuthenticated()) {
      console.log('❌ Authentication failed - not authenticated');
      return res.status(403).json({ message: "Acceso denegado. Sesión no válida" });
    }

    if (!req.user) {
      console.log('❌ Authentication failed - no user object');
      return res.status(403).json({ message: "Acceso denegado. Usuario no encontrado" });
    }

    if (req.user.rol !== "entrenador") {
      console.log('❌ Authentication failed - wrong role:', req.user.rol);
      return res.status(403).json({ message: "Acceso denegado. Se requiere rol de entrenador" });
    }

    console.log('✅ Trainer authentication successful');
    next();
  };

  // Ruta para obtener usuario por ID
  app.get("/api/usuarios/:userId", requireTrainer, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      console.log(`Trainer ${req.user.id} requesting user by ID:`, userId);
      
      if (!userId || isNaN(userId)) {
        return res.status(400).json({ message: "ID de usuario inválido" });
      }

      const usuario = await storage.getUserById(userId);
      console.log("Usuario encontrado:", usuario);
      
      if (!usuario) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      res.json(usuario);
    } catch (error) {
      console.error("Error al obtener usuario por ID:", error);
      res.status(500).json({ message: "Error al obtener usuario" });
    }
  });







  // Rutas de dietas
  app.get("/api/dietas", requireTrainer, async (req, res) => {
    try {
      console.log(`Trainer ${req.user.id} requesting dietas list`);
      console.log("Trainer user object:", req.user);
      const dietas = await storage.getDietas();
      console.log(`Found ${Array.isArray(dietas) ? dietas.length : 0} dietas for trainer`);
      console.log("Dietas data:", dietas);
      res.json(Array.isArray(dietas) ? dietas : []);
    } catch (error) {
      console.error("Error al obtener dietas:", error);
      res.status(500).json({ message: "Error al obtener dietas", error: error instanceof Error ? error.message : String(error) });
    }
  });



  // Ruta para obtener dietas del usuario sin parámetro (usa el usuario autenticado)
  app.get("/api/dietas/usuario", requireAuth, async (req, res) => {
    try {
      const dietas = await storage.getDietasUsuario(req.user.id);
      res.json(Array.isArray(dietas) ? dietas : []);
    } catch (error) {
      console.error("Error obteniendo dietas del usuario:", error);
      res.status(500).json({ message: "Error al obtener dietas del usuario" });
    }
  });

  // Ruta para obtener dietas de un usuario específico (para entrenadores)
  app.get("/api/dietas/usuario/:userId", requireAuth, async (req, res) => {
    try {
      console.log(`=== GET /api/dietas/usuario/${req.params.userId} ===`);
      console.log("Request user:", req.user);
      console.log("Request params:", req.params);
      
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        console.log("Invalid userId:", req.params.userId);
        return res.status(400).json({ message: "ID de usuario inválido" });
      }
      
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        console.log(`Access denied: user ${req.user.id} (${req.user.rol}) trying to access data for user ${userId}`);
        return res.status(403).json({ message: "Acceso denegado" });
      }
      
      console.log(`Obteniendo dietas asignadas para usuario ${userId}`);
      const dietasAsignadas = await storage.getDietasAsignadasUsuario(userId);
      console.log(`Encontradas ${Array.isArray(dietasAsignadas) ? dietasAsignadas.length : 0} dietas asignadas para usuario ${userId}`);
      console.log("Dietas asignadas data:", dietasAsignadas);
      
      res.json(Array.isArray(dietasAsignadas) ? dietasAsignadas : []);
    } catch (error) {
      console.error("Error al obtener dietas del usuario:", error);
      res.status(500).json({ message: "Error al obtener dietas del usuario" });
    }
  });

  // Ruta para obtener todas las asignaciones de dietas (solo entrenadores)
  app.get("/api/dietas/asignaciones", requireTrainer, async (req, res) => {
    try {
      console.log(`Trainer ${req.user.id} requesting diet assignments`);
      const asignaciones = await storage.getDietasAsignaciones();
      console.log(`Found ${Array.isArray(asignaciones) ? asignaciones.length : 0} diet assignments`);
      res.json(Array.isArray(asignaciones) ? asignaciones : []);
    } catch (error) {
      console.error("Error al obtener asignaciones de dietas:", error);
      res.status(500).json({ message: "Error al obtener asignaciones de dietas", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Endpoint alternativo para compatibilidad con dashboard - solo asignaciones activas
  app.get("/api/dietas-asignadas", requireTrainer, async (req, res) => {
    try {
      console.log(`Trainer ${req.user.id} requesting diet assignments (dashboard endpoint)`);
      const asignaciones = await storage.getDietasAsignaciones();
      // Filtrar solo asignaciones activas
      const asignacionesActivas = Array.isArray(asignaciones) ? asignaciones.filter((a: any) => a.activa) : [];
      console.log(`Found ${asignacionesActivas.length} active diet assignments`);
      res.json(asignacionesActivas);
    } catch (error) {
      console.error("Error al obtener asignaciones de dietas:", error);
      res.status(500).json({ message: "Error al obtener asignaciones de dietas", error: error instanceof Error ? error.message : String(error) });
    }
  });

  app.post("/api/dietas", requireTrainer, async (req, res) => {
    try {
      console.log("Datos recibidos para crear dieta:", req.body);
      console.log("Usuario creador:", req.user.id);

      // Validar que el usuario esté autenticado
      if (!req.user || !req.user.id) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }

      // Validar datos básicos antes del procesamiento
      if (!req.body.nombre || req.body.nombre.trim() === "") {
        return res.status(400).json({ message: "El nombre de la dieta es requerido" });
      }

      // Las calorías ahora son opcionales
      if (req.body.objetivoCaloriasdiarias && req.body.objetivoCaloriasdiarias <= 0) {
        return res.status(400).json({ message: "El objetivo calórico debe ser mayor a 0" });
      }

      // Procesar las comidas - pueden venir como array o string
      let comidas = req.body.comidas;
      if (typeof comidas === 'string') {
        try {
          comidas = JSON.parse(comidas);
        } catch (parseError) {
          console.error("Error parseando comidas:", parseError);
          return res.status(400).json({ message: "Formato de comidas inválido" });
        }
      }

      // Validar que comidas sea un array
      if (!Array.isArray(comidas)) {
        return res.status(400).json({ message: "Las comidas deben ser un array" });
      }

      // Validar que haya al menos una comida
      if (comidas.length === 0) {
        return res.status(400).json({ message: "Debe incluir al menos una comida en el plan" });
      }

      // Preparar datos para validación con Zod
      const dietaData = {
        nombre: req.body.nombre.trim(),
        descripcion: req.body.descripcion?.trim() || "",
        objetivoCaloriasdiarias: req.body.objetivoCaloriasdiarias ? parseInt(req.body.objetivoCaloriasdiarias) : undefined,
        duracionDias: parseInt(req.body.duracionDias) || 15, // Default a 15 si no viene
        notasAdicionales: req.body.notasAdicionales ? req.body.notasAdicionales.trim() : null,
        comidas: comidas,
        creadoPor: req.user.id
      };

      console.log("=== DATOS RECIBIDOS EN SERVIDOR ===");
      console.log("Body completo:", req.body);
      console.log("Duración recibida:", req.body.duracionDias);
      console.log("Duración parseada:", parseInt(req.body.duracionDias));
      console.log("Datos preparados para validación:", dietaData);

      // Validar con schema de Zod
      const validatedData = insertDietaSchema.parse(dietaData);

      console.log("Datos validados con Zod:", validatedData);

      const dieta = await storage.createDieta(validatedData);
      console.log("Dieta creada exitosamente:", dieta);

      res.status(201).json(dieta);
    } catch (error) {
      console.error("Error creando dieta:", error);
      if (error instanceof z.ZodError) {
        console.log("Errores de validación Zod:", error.errors);
        res.status(400).json({ 
          message: "Datos inválidos", 
          errors: error.errors,
          details: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
        });
      } else if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Error desconocido al crear dieta" });
      }
    }
  });

  // Asignar dieta a usuario
  app.post("/api/dietas/asignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioIds, dietaId, fechaInicio, fechaFin } = req.body;
      
      // Sistema automático de asignación de fechas

      // Soporte para ambos formatos: múltiples usuarios y usuario único
      const userIds = usuarioIds || [req.body.usuarioId];

      // Validaciones
      if (!userIds || !Array.isArray(userIds) || userIds.length === 0 || !dietaId) {
        return res.status(400).json({ message: "usuarioIds (array) o usuarioId y dietaId son requeridos" });
      }

      // Verificar que la dieta existe
      const dieta = await storage.getDieta(dietaId);
      if (!dieta) {
        return res.status(404).json({ message: "Dieta no encontrada" });
      }

      // Cálculo automático de fechas con timezone de Guadalajara (GMT-6)
      const now = new Date();
      const guadalajaraOffset = -6; // GMT-6 para Guadalajara
      const guadalajaraTime = new Date(now.getTime() + (guadalajaraOffset * 60 * 60 * 1000) + (now.getTimezoneOffset() * 60 * 1000));
      
      const startDate = fechaInicio ? new Date(fechaInicio) : new Date(guadalajaraTime.getFullYear(), guadalajaraTime.getMonth(), guadalajaraTime.getDate());
      const endDate = fechaFin ? new Date(fechaFin) : (() => {
        const calculatedEnd = new Date(startDate);
        // Para 15 días: si inicio = 18 jun, fin = 2 jul (15 días total incluyendo inicio)
        calculatedEnd.setDate(startDate.getDate() + (dieta.duracionDias || 15) - 1);
        return calculatedEnd;
      })();
      
      console.log('🔍 Fechas procesadas por backend:', { 
        startDate: startDate.toISOString(), 
        endDate: endDate.toISOString() 
      });

      const asignaciones = [];

      for (const usuarioId of userIds) {
        // Verificar que el usuario existe y no es un entrenador
        const usuario = await storage.getUser(usuarioId);
        if (!usuario) {
          console.warn(`Usuario ${usuarioId} no encontrado, saltando`);
          continue;
        }
        if (usuario.rol === "entrenador") {
          console.warn(`No se puede asignar dieta a entrenador ${usuarioId}, saltando`);
          continue;
        }

        console.log(`Attempting to assign diet ${dietaId} to user ${usuarioId} by trainer ${req.user.id}`);

        // Desactivar TODAS las asignaciones activas anteriores de esta dieta para este usuario
        await storage.desactivarTodasDietasAsignadas(usuarioId, dietaId);

        const asignacion = await storage.asignarDieta({
          usuarioId,
          dietaId,
          entrenadorId: req.user.id,
          fechaInicio: startDate,
          fechaFin: endDate
        });

        console.log(`Successfully assigned diet ${dietaId} to user ${usuarioId}:`, asignacion);

        // Crear notificación para el usuario
        await storage.createNotificacion({
          usuarioId: usuarioId,
          tipo: "dieta_asignada",
          titulo: "Nueva dieta asignada",
          mensaje: `Tu entrenador te ha asignado el plan nutricional "${dieta.nombre}" del ${startDate.toLocaleDateString('es-ES')} al ${endDate.toLocaleDateString('es-ES')}`,
          leida: false
        });

        asignaciones.push(asignacion);
      }

      res.status(201).json({ 
        message: `Dieta asignada a ${asignaciones.length} usuario(s)`,
        asignaciones 
      });
    } catch (error) {
      console.error("Error assigning diet:", error);
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Error al asignar dieta" });
      }
    }
  });

  // Desasignar dieta de usuario
  app.post("/api/dietas/desasignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioId, dietaId } = req.body;

      console.log(`Unassigning diet ${dietaId} from user ${usuarioId} by trainer ${req.user.id}`);

      const result = await storage.desasignarDieta(usuarioId, dietaId);

      // Crear notificación para el usuario
      await storage.createNotificacion({
        usuarioId: usuarioId,
        tipo: "dieta_removida",
        titulo: "Dieta actualizada",
        mensaje: `Tu entrenador ha actualizado tu plan nutricional`,
        leida: false
      });

      res.json({ message: "Dieta desasignada exitosamente", result });
    } catch (error) {
      console.error("Error unassigning diet:", error);
      res.status(500).json({ message: "Error al desasignar dieta" });
    }
  });

  // Actualizar fechas de asignación de dieta
  app.put("/api/dietas/asignacion/:asignacionId", requireTrainer, async (req, res) => {
    try {
      const { asignacionId } = req.params;
      const { fechaInicio, fechaFin } = req.body;

      console.log(`Updating diet assignment ${asignacionId} dates by trainer ${req.user.id}`);

      if (!fechaInicio || !fechaFin) {
        return res.status(400).json({ message: "Fechas de inicio y fin son requeridas" });
      }

      const startDate = new Date(fechaInicio);
      const endDate = new Date(fechaFin);

      if (endDate <= startDate) {
        return res.status(400).json({ message: "La fecha de fin debe ser posterior a la fecha de inicio" });
      }

      const result = await storage.actualizarFechasAsignacionDieta(parseInt(asignacionId), {
        fechaInicio: startDate,
        fechaFin: endDate
      });

      res.json({ 
        message: "Fechas de asignación actualizadas exitosamente", 
        asignacion: result 
      });
    } catch (error) {
      console.error("Error updating diet assignment dates:", error);
      res.status(500).json({ message: "Error al actualizar fechas de asignación" });
    }
  });

  

  // Eliminar una asignacion de dieta
  app.delete("/api/dietas/asignar", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.body;

      const asignacion = await storage.eliminarDietaAsignada(asignacionId);

      res.status(201).json(asignacion);
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar asignacion de dieta" });
    }
  });

  // Desactivar una dieta asignada
  app.put("/api/dietas/desactivar/:asignacionId", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.params;

      await storage.desactivarDietaAsignada(parseInt(asignacionId));

      res.json({ message: "Dieta desactivada exitosamente" });
    } catch (error) {
      console.error("Error al desactivar dieta:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Activar una dieta asignada
  app.put("/api/dietas/activar/:asignacionId", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.params;

      await storage.activarDietaAsignada(parseInt(asignacionId));

      res.json({ message: "Dieta activada exitosamente" });
    } catch (error) {
      console.error("Error al activar dieta:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Rutas para dietas completadas
  app.get("/api/dietas/completadas/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const dietasCompletadas = await storage.getDietasCompletadas(userId);
      res.json(dietasCompletadas);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener dietas completadas" });
    }
  });

  // Ruta para obtener dietas completadas sin parámetro (usa el usuario autenticado)
  app.get("/api/dietas/completadas", requireAuth, async (req, res) => {
    try {
      const dietasCompletadas = await storage.getDietasCompletadas(req.user.id);
      res.json(Array.isArray(dietasCompletadas) ? dietasCompletadas : []);
    } catch (error) {
      console.error("Error obteniendo dietas completadas:", error);
      res.status(500).json({ message: "Error al obtener dietas completadas" });
    }
  });

  app.post("/api/dietas/completar", requireAuth, async (req, res) => {
    try {
      const { usuarioId, dietaAsignadaId, fecha, notas } = req.body;

      // Verificar que el usuario solo pueda marcar sus propias dietas
      if (req.user.id !== usuarioId) {
        return res.status(403).json({ message: "Solo puedes marcar tus propias dietas" });
      }

      const dietaCompletada = await storage.marcarDietaCompletada({
        usuarioId,
        dietaAsignadaId,
        fecha: new Date(fecha),
        completada: true,
        notas: notas || null
      });

      res.status(201).json(dietaCompletada);
    } catch (error) {
      res.status(500).json({ message: "Error al marcar dieta como completada" });
    }
  });

  // Rutas de progreso
  app.get("/api/progreso/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const progreso = await storage.getProgreso(userId);
      res.json(progreso);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener progreso" });
    }
  });

  app.post("/api/progreso", requireAuth, upload.array('fotos', 5), async (req, res) => {
    try {
      console.log("Datos recibidos para progreso:", req.body);
      console.log("Archivos recibidos:", req.files);
      console.log("Usuario ID:", req.user.id);

      // Procesar archivos subidos
      const fotosUrls: string[] = [];
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files) {
          const fileName = `progress_${req.user.id}_${Date.now()}_${file.originalname}`;
          const filePath = path.join('uploads', 'progress', fileName);
          
          // Crear directorio si no existe
          await fs.mkdir(path.dirname(filePath), { recursive: true });
          
          // Leer archivo temporal y moverlo a la ubicación correcta
          console.log(`Leyendo archivo temporal: ${file.path}`);
          const fileData = await fs.readFile(file.path);
          console.log(`Datos del archivo leídos, tamaño: ${fileData.length} bytes`);
          await fs.writeFile(filePath, fileData);
          
          // Eliminar archivo temporal
          try {
            await fs.unlink(file.path);
            console.log(`Archivo temporal eliminado: ${file.path}`);
          } catch (error) {
            console.log(`Error eliminando archivo temporal: ${error}`);
          }
          
          fotosUrls.push(`/uploads/progress/${fileName}`);
          
          console.log(`Foto guardada: ${filePath}`);
        }
      }

      // Parsear medidas si viene como string JSON
      const bodyData = { ...req.body };
      if (bodyData.medidas && typeof bodyData.medidas === 'string') {
        try {
          bodyData.medidas = JSON.parse(bodyData.medidas);
        } catch (error) {
          console.log("Error parseando medidas JSON:", error);
          bodyData.medidas = null;
        }
      }

      const progresoData = insertProgresoSchema.parse({
        ...bodyData,
        usuarioId: req.user.id,
        fotos: fotosUrls
      });

      console.log("Datos validados:", progresoData);

      const progreso = await storage.createProgreso(progresoData);

      // Crear notificación de progreso
      await storage.createNotificacion({
        usuarioId: req.user!.id,
        tipo: "progreso",
        titulo: "Progreso registrado",
        mensaje: `Has registrado un nuevo progreso con peso ${progresoData.peso}kg${fotosUrls.length > 0 ? ` y ${fotosUrls.length} foto${fotosUrls.length > 1 ? 's' : ''}` : ''}. ¡Excelente trabajo!`,
        leida: false
      });

      res.status(201).json(progreso);
    } catch (error) {
      console.error("Error al crear progreso:", error);
      if (error instanceof z.ZodError) {
        console.log("Errores de validación Zod:", error.errors);
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al registrar progreso" });
      }
    }
  });

  const updateProgressHandler = async (req: Request, res: Response) => {
    try {
      const progresoId = parseInt(req.params.id);
      
      console.log(`=== ACTUALIZANDO PROGRESO ${progresoId} ===`);
      console.log("Datos recibidos:", req.body);
      console.log("Archivos recibidos:", req.files ? req.files.length : 0);

      // Procesar archivos subidos
      const fotosUrls: string[] = [];
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files) {
          const fileName = `progress_${req.user.id}_${Date.now()}_${file.originalname}`;
          const filePath = path.join('uploads', 'progress', fileName);
          
          // Crear directorio si no existe
          await fs.mkdir(path.dirname(filePath), { recursive: true });
          
          // Leer archivo temporal y moverlo a la ubicación correcta
          console.log(`Procesando archivo: ${file.path}`);
          const fileData = await fs.readFile(file.path);
          console.log(`Archivo leído, tamaño: ${fileData.length} bytes`);
          await fs.writeFile(filePath, fileData);
          
          // Eliminar archivo temporal
          try {
            await fs.unlink(file.path);
            console.log(`Archivo temporal eliminado: ${file.path}`);
          } catch (error) {
            console.log(`Error eliminando archivo temporal: ${error}`);
          }
          
          fotosUrls.push(`/uploads/progress/${fileName}`);
          
          console.log(`Foto actualizada guardada: ${filePath}`);
        }
      }

      // Si hay fotos nuevas, las incluimos; si no, mantenemos las existentes
      const updateData = fotosUrls.length > 0 
        ? { ...req.body, fotos: fotosUrls }
        : req.body;

      // Parsear medidas si viene como string JSON
      if (updateData.medidas && typeof updateData.medidas === 'string') {
        try {
          updateData.medidas = JSON.parse(updateData.medidas);
        } catch (error) {
          console.log("Error parseando medidas JSON:", error);
          updateData.medidas = null;
        }
      }

      const progresoData = insertProgresoSchema.parse({
        ...updateData,
        usuarioId: req.user.id
      });

      const progreso = await storage.updateProgreso(progresoId, req.user.id, progresoData);
      console.log(`Progreso ${progresoId} actualizado exitosamente`);
      res.json(progreso);
    } catch (error) {
      console.error("Error al actualizar progreso:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al actualizar progreso" });
      }
    }
  };

  // Usar el mismo handler para PUT y PATCH
  app.put("/api/progreso/:id", requireAuth, upload.array('fotos', 5), updateProgressHandler);
  app.patch("/api/progreso/:id", requireAuth, upload.array('fotos', 5), updateProgressHandler);

  app.delete("/api/progreso/:id", requireAuth, async (req, res) => {
    try {
      const progresoId = parseInt(req.params.id);
      const deleted = await storage.deleteProgreso(progresoId, req.user.id);
      res.json(deleted);
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar progreso" });
    }
  });

  // Rutas de mensajes
  app.get("/api/mensajes", requireAuth, async (req, res) => {
    try {
      const userId = req.user.id;
      let conversacionId = req.query.conversacionId as string;

      // Si no se proporciona conversationId, crear uno automático con el entrenador
      if (!conversacionId) {
        const entrenadorId = 999; // ID del entrenador por defecto
        conversacionId = `${userId}-${entrenadorId}`;
      }

      const [usuarioId, entrenadorId] = conversacionId.split("-").map(Number);

      if (req.user.id !== usuarioId && req.user.id !== entrenadorId) {
        return res.status(403).json({ message: "Acceso denegado" });
      }

      const mensajes = await storage.getMensajes(conversacionId);
      console.log(`Retornando ${mensajes.length} mensajes para conversación ${conversacionId}`);
      res.json(mensajes);
    } catch (error) {
      console.error("Error al obtener mensajes:", error);
      res.status(500).json({ message: "Error al obtener mensajes" });
    }
  });

  // Ruta para obtener lista de conversaciones del entrenador
  app.get("/api/conversaciones", requireTrainer, async (req, res) => {
    try {
      const conversaciones = await storage.getConversacionesEntrenador(req.user.id);
      res.json(conversaciones);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener conversaciones" });
    }
  });

  // Ruta para que el entrenador inicie conversación con un usuario
  app.post("/api/conversaciones/iniciar", requireTrainer, async (req, res) => {
    try {
      const { usuarioId, mensaje } = req.body;

      if (!usuarioId || !mensaje) {
        return res.status(400).json({ message: "Usuario ID y mensaje son requeridos" });
      }

      const nuevoMensaje = await storage.iniciarConversacionConUsuario(
        req.user.id, 
        usuarioId, 
        mensaje
      );

      // Crear notificación para el usuario
      await storage.createNotificacion({
        usuarioId: usuarioId,
        tipo: "mensaje_entrenador",
        titulo: "Nuevo mensaje de tu entrenador",
        mensaje: `Tu entrenador te ha enviado un mensaje`,
        leida: false,
        accionUrl: `/coach?conversation=${usuarioId}-${req.user.id}`
      });

      // Notificar via WebSocket
      if (clients.has(usuarioId)) {
        const clientWs = clients.get(usuarioId);
        if (clientWs && clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({
            type: "new_message",
            mensaje: nuevoMensaje,
            conversacion: `${usuarioId}-${req.user.id}`
          }));
        }
      }

      res.status(201).json(nuevoMensaje);
    } catch (error) {
      console.error("Error iniciando conversación:", error);
      res.status(500).json({ message: "Error al iniciar conversación" });
    }
  });

  // Ruta para subir archivos al chat
  app.post("/api/chat/upload", requireAuth, (req, res) => {
    chatUpload.single('file')(req, res, (err) => {
      if (err) {
        console.error("Error en upload de archivo:", err.message);
        return res.status(400).json({ 
          message: err.message || "Error al subir archivo",
          details: err.toString()
        });
      }

      if (!req.file) {
        return res.status(400).json({ message: "No se proporcionó archivo" });
      }

      console.log("Archivo subido exitosamente:", {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      });

      const processAudioConversion = async () => {
        let finalFileName = req.file!.filename;
        let finalFilePath = `/uploads/chat/${req.file!.filename}`;
        let tipo = 'archivo';

        if (req.file!.mimetype.startsWith('image/')) {
          tipo = 'imagen';
        } else if (req.file!.mimetype.startsWith('video/')) {
          tipo = 'video';
        } else if (req.file!.mimetype.startsWith('audio/') || req.file!.originalname.includes('grabacion-')) {
          tipo = 'audio';

          // Convertir WebM a MP3 para mejor compatibilidad móvil
          if (req.file!.mimetype === 'audio/webm' || req.file!.originalname.includes('.webm')) {
            console.log("🔄 Convirtiendo archivo WebM a MP3 para compatibilidad móvil...");

            try {
              const inputPath = path.join(chatDir, req.file!.filename);
              const mp3FileName = req.file!.filename.replace(/\.(webm|wav|ogg)$/i, '.mp3');
              const outputPath = path.join(chatDir, mp3FileName);

              await new Promise<void>((resolve, reject) => {
                ffmpeg(inputPath)
                  .toFormat('mp3')
                  .audioBitrate(128)
                  .audioCodec('libmp3lame')
                  .on('end', () => {
                    console.log("✅ Conversión a MP3 completada");
                    // Eliminar archivo WebM original
                    try {
                      fsSync.unlinkSync(inputPath);
                    } catch (unlinkError) {
                      console.log("Archivo original ya eliminado o no encontrado");
                    }
                    resolve();
                  })
                  .on('error', (error) => {
                    console.error("❌ Error en conversión a MP3:", error);
                    reject(error);
                  })
                  .save(outputPath);
              });

              finalFileName = mp3FileName;
              finalFilePath = `/uploads/chat/${mp3FileName}`;

            } catch (conversionError) {
              console.error("Error convirtiendo a MP3:", conversionError);
              // Si falla la conversión, mantener el archivo original
            }
          }
        } else if (req.file!.mimetype === 'application/pdf' || 
                   req.file!.mimetype === 'text/plain' || 
                   req.file!.mimetype === 'application/msword' || 
                   req.file!.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                   req.file!.mimetype === 'application/vnd.ms-excel' ||
                   req.file!.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
          tipo = 'documento';
        }

        // Detectar audio por extensión si el MIME type no es claro
        const audioExtensions = /\.(mp3|wav|m4a|webm|ogg|aac|opus)$/i;
        if (audioExtensions.test(req.file!.originalname)) {
          tipo = 'audio';
        }

        const response = { 
          url: finalFilePath,
          tipo: tipo,
          nombre: req.file!.originalname,
          tamaño: req.file!.size
        };

        console.log("Enviando respuesta de upload:", response);
        res.json(response);
      };

      processAudioConversion().catch(error => {
        console.error("Error procesando archivo:", error);
        res.status(500).json({ 
          message: "Error al procesar archivo",
          error: error instanceof Error ? error.message : String(error)
        });
      });
    });
  });

  // Crear mensaje
  app.post("/api/mensajes", requireAuth, async (req: any, res) => {
    try {
      const { conversacionId, destinatarioId, mensaje, tipo = "texto", archivoUrl, nombreArchivo, tamañoArchivo } = req.body;
      const userId = req.user.id;

      console.log("Creating message:", { conversacionId, destinatarioId, mensaje, tipo, userId });

      if (!userId || !conversacionId || !destinatarioId) {
        return res.status(400).json({ error: "Datos requeridos faltantes" });
      }

      if (!mensaje && !archivoUrl) {
        return res.status(400).json({ error: "El mensaje debe contener texto o archivo" });
      }

      const nuevoMensaje = await storage.createMensaje({
        conversacionId,
        remitenteId: userId,
        destinatarioId,
        mensaje: mensaje || null,
        tipo,
        archivoUrl: archivoUrl || null,
        nombreArchivo: nombreArchivo || null,
        tamañoArchivo: tamañoArchivo || null
      });

      console.log("Message created:", nuevoMensaje);

      // Crear notificación según el tipo de usuario
      const remitente = await storage.getUser(userId);
      const destinatario = await storage.getUser(destinatarioId);

      if (remitente && destinatario) {
        if (remitente.rol === "entrenador") {
          // Entrenador enviando mensaje a usuario
          await storage.createNotificacion({
            usuarioId: destinatarioId,
            tipo: "mensaje_entrenador",
            titulo: "Nuevo mensaje de tu entrenador",
            mensaje: `${remitente.nombre} te ha enviado un nuevo mensaje`,
            leida: false,
            accionUrl: `/coach?conversation=${conversacionId}`
          });
        } else if (destinatario.rol === "entrenador") {
          // Usuario enviando mensaje a entrenador
          await storage.createNotificacion({
            usuarioId: destinatarioId,
            tipo: "mensaje_usuario",
            titulo: "Nuevo mensaje de cliente",
            mensaje: `${remitente.nombre} te ha enviado un nuevo mensaje`,
            leida: false,
            accionUrl: `/coach?conversation=${conversacionId}`
          });
        }
      }

      // Notificar via WebSocket al destinatario
      if (clients.has(destinatarioId)) {
        const clientWs = clients.get(destinatarioId);
        if (destinatarioWs && destinatarioWs.readyState === WebSocket.OPEN) {
          console.log(`Enviando notificación WebSocket al destinatario ${destinatarioId}`);
          clientWs.send(JSON.stringify({
            type: "new_message",
            mensaje: nuevoMensaje,
            conversacion: conversacionId
          }));
        }
      } else {
        console.log(`Destinatario ${destinatarioId} no está conectado via WebSocket`);
      }

      // Notificar via WebSocket al remitente para confirmar
      if (clients.has(userId)) {
        const clientWs = clients.get(userId);
        if (clientWs && clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({
            type: "message_sent",
            mensaje: nuevoMensaje
          }));
        }
      }

      res.status(201).json(nuevoMensaje);
    } catch (error) {
      console.error("Error creating message:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Ruta para marcar mensajes como leídos
  app.put("/api/mensajes/:conversacionId/leer", requireAuth, async (req, res) => {
    try {
      const conversacionId = req.params.conversacionId;
      await storage.marcarMensajesComoLeidos(conversacionId, req.user.id);
      res.json({ message: "Mensajes marcados como leídos" });
    } catch (error) {
      res.status(500).json({ message: "Error al marcar mensajes como leídos" });
    }
  });

  // Ruta para completar registro extendido
  app.put("/api/user/complete-registration", requireAuth, async (req, res) => {
    try {
      const userData = {
        ...req.body,
        registroCompleto: true
      };
      const updatedUser = await storage.updateUser(req.user.id, userData);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Error al completar registro" });
    }
  });

  // Ruta para cambiar plan de membresía
  app.patch("/api/users/:userId/membership", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const { planMembresia } = req.body;

      // Verificar que el usuario solo pueda cambiar su propia membresía
      if (req.user!.id !== userId) {
        return res.status(403).json({ message: "No autorizado para cambiar esta membresía" });
      }

      // Validar plan de membresía
      const validPlans = ["mensual", "trimestral", "semestral"];
      if (!validPlans.includes(planMembresia)) {
        return res.status(400).json({ message: "Plan de membresía inválido" });
      }

      console.log(`Cambiando plan de membresía para usuario ${userId} a: ${planMembresia}`);

      const updatedUser = await storage.updateUser(userId, { 
        planMembresia,
        estadoPago: "pendiente" // Resetear estado de pago al cambiar plan
      });

      res.json(updatedUser);
    } catch (error) {
      console.error("Error al cambiar plan de membresía:", error);
      res.status(500).json({ message: "Error al cambiar el plan de membresía" });
    }
  });

  // Ruta para obtener usuarios (solo entrenadores)
  app.get("/api/usuarios", requireTrainer, async (req, res) => {
    try {
      const usuarios = await storage.getUsuarios();
      
      // Enriquecer con información de última conexión
      const usuariosConConexion = usuarios.map(usuario => ({
        ...usuario,
        ultimaConexion: userStatus.get(usuario.id)?.lastSeen || usuario.createdAt
      }));
      
      res.json(usuariosConConexion);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener usuarios" });
    }
  });

  // Ruta para eliminar usuario (solo entrenadores)
  app.delete("/api/usuarios/:id", requireTrainer, async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "ID de usuario inválido" });
      }

      // Verificar que el usuario a eliminar no sea un entrenador
      const userToDelete = await storage.getUserById(userId);
      if (!userToDelete) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      if (userToDelete.rol === "entrenador") {
        return res.status(403).json({ message: "No se puede eliminar la cuenta de un entrenador" });
      }

      // Eliminar usuario y todos sus datos asociados
      await storage.deleteUser(userId);
      
      res.json({ message: "Usuario eliminado exitosamente" });
    } catch (error) {
      console.error("Error al eliminar usuario:", error);
      res.status(500).json({ message: "Error al eliminar usuario" });
    }
  });

  // Endpoint para obtener estadísticas del entrenador
  app.get("/api/trainer/stats", requireAuth, async (req, res) => {
    try {
      if (req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }

      // Usar funciones existentes en lugar de las que no existen
      const usuarios = await storage.getUsuarios();
      const conversaciones = await storage.getConversacionesEntrenador(req.user.id);

      // Contar rutinas y dietas
      let rutinasCount = 0;
      let dietasCount = 0;

      try {
        const rutinas = await storage.getRutinas();
        rutinasCount = rutinas.length;
      } catch (error) {
        console.log("No se pudieron obtener rutinas:", error);
      }

      // Contar mensajes no leídos totales
      let mensajesNoLeidos = 0;
      try {
        const unreadCounts = await storage.getMensajesNoLeidosTodos(req.user.id);
        mensajesNoLeidos = unreadCounts.reduce((total, user) => total + user.unreadCount, 0);
      } catch (error) {
        console.log("No se pudieron obtener mensajes no leídos:", error);
      }

      const stats = {
        rutinasCreadas: rutinasCount,
        dietasCreadas: dietasCount,
        mensajesHoy: mensajesNoLeidos,
        clientesActivos: usuarios.filter(u => u.registroCompleto && u.rol === 'usuario').length
      };

      res.json(stats);
    } catch (error) {
      console.error("Error getting trainer stats:", error);
      res.status(500).json({ message: "Error al obtener estadísticas del entrenador" });
    }
  });

  // Ruta para obtener estadísticas del dashboard
  app.get("/api/dashboard/stats/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const stats = await storage.getDashboardStats(userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener estadísticas" });
    }
  });

  // Ruta para obtener estadísticas del dashboard sin parámetro (usa el usuario autenticado)
  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats(req.user.id);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener estadísticas" });
    }
  });

  // Ruta para obtener sesiones de login de la semana
  app.get("/api/sesiones/semana/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const sesiones = await storage.getSesionesUsuarioSemana(userId);
      res.json(sesiones);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener sesiones" });
    }
  });

  // Ruta para obtener eventos del calendario
  app.get("/api/calendario/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const { fecha } = req.query;
      const eventos = await storage.getEventosCalendario(userId, fecha as string);
      res.json(eventos);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener eventos del calendario" });
    }
  });

  // Ruta para obtener eventos del calendario sin parámetro (usa el usuario autenticado)
  app.get("/api/calendario", requireAuth, async (req, res) => {
    try {
      const { fecha } = req.query;
      const eventos = await storage.getEventosCalendario(req.user.id, fecha as string);
      res.json(eventos);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener eventos del calendario" });
    }
  });

  // Routine functionality removed - nutrition-only focus

  // Authentication route modification to track session and active days
  app.post("/api/auth/login", async (req: any, res) => {
    const { email, password } = req.body;

    try {
      const user = await storage.authenticateUser(email, password);
      if (!user) {
        return res.status(401).json({ message: "Credenciales inválidas" });
      }

      req.login(user, async (err: any) => {
        if (err) {
          console.error("Login error:", err);
          return res.status(500).json({ message: "Error al iniciar sesión" });
        }

        // Crear notificación de login
        await storage.createNotificacion({
          usuarioId: user.id,
          tipo: "login",
          titulo: "¡Bienvenido de vuelta!",
          mensaje: "Has iniciado sesión exitosamente en tu cuenta",
          leida: false
        });

        // Registrar sesión de usuario
        await storage.registrarSesionUsuario(user.id);

        // Programar marcar día activo después de 1 minuto
        setTimeout(async () => {
          try {
            await storage.marcarDiaActivo(user.id);
            console.log(`Día marcado como activo para usuario ${user.id}`);
          } catch (error) {
            console.error(`Error marcando día activo para usuario ${user.id}:`, error);
          }
        }, 60000); // 60 segundos

        console.log(`Authentication successful for user: ${email}`);
        res.json({ id: user.id, email: user.email, nombre: user.nombre, rol: user.rol, planMembresia: user.planMembresia, registroCompleto: user.registroCompleto });
      });
    } catch (error) {
      console.error("Authentication error:", error);
      res.status(500).json({ message: "Error al autenticar usuario" });
    }
  });

  const httpServer = createServer(app);

  // Configurar WebSocket para chat en tiempo real
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  const clients = new Map<number, WebSocket>();
  const userStatus = new Map<number, { online: boolean; lastSeen: Date }>();

  wss.on("connection", (ws, req) => {
    let userId: number | null = null;

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString());

        if (message.type === "authenticate") {
          userId = message.userId;
          clients.set(userId, ws);
          userStatus.set(userId, { online: true, lastSeen: new Date() });
          console.log(`Usuario ${userId} conectado al chat`);

          // Notificar a otros usuarios que este usuario está online
          broadcastUserStatus(userId, true);
        }

        if (message.type === "chat_message" && userId) {
          // Solo notificar sobre mensaje existente, no crear uno nuevo
          const destinatarioWs = clients.get(message.destinatarioId);
          if (destinatarioWs && destinatarioWs.readyState === WebSocket.OPEN) {
            destinatarioWs.send(JSON.stringify({
              type: "new_message",
              mensaje: message.mensaje
            }));
          }

          // Confirmar recepción al remitente
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: "message_received",
              conversacionId: message.conversacionId
            }));
          }
        }
      } catch (error) {
        console.error("Error procesando mensaje WebSocket:", error);
      }
    });

    ws.on("close", () => {
      if (userId) {
        clients.delete(userId);
        userStatus.set(userId, { online: false, lastSeen: new Date() });
        console.log(`Usuario ${userId} desconectado del chat`);

        // Notificar a otros usuarios que este usuario está offline
        broadcastUserStatus(userId, false);
      }
    });
  });

  // Función para notificar cambios de estado de usuario
  function broadcastUserStatus(userId: number, online: boolean) {
    const statusMessage = {
      type: "user_status_change",
      userId: userId,
      online: online,
      lastSeen: userStatus.get(userId)?.lastSeen
    };

    clients.forEach((ws, clientUserId) => {
      if (clientUserId !== userId && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(statusMessage));
      }
    });
  }

  // Ruta para obtener estado de usuario
  app.get("/api/user/status/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const status = userStatus.get(userId) || { online: false, lastSeen: null };
      res.json(status);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener estado del usuario" });
    }
  });

  // Rutas de notificaciones
  app.get("/api/notificaciones", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      const notificaciones = await storage.getNotificaciones(req.user.id);
      res.json(notificaciones);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener notificaciones" });
    }
  });

  app.post("/api/notificaciones", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      const notificacion = await storage.createNotificacion(req.body);
      res.json(notificacion);
    } catch (error) {
      res.status(500).json({ message: "Error al crear notificación" });
    }
  });

  app.patch("/api/notificaciones/:id/leida", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      const id = parseInt(req.params.id);
      await storage.marcarNotificacionLeida(id, req.user.id);
      res.json({ message: "Notificación marcada como leída" });
    } catch (error) {
      res.status(500).json({ message: "Error al marcar notificación como leída" });
    }
  });

  app.delete("/api/notificaciones/:id", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      const id = parseInt(req.params.id);
      await storage.eliminarNotificacion(id, req.user.id);
      res.json({ message: "Notificación eliminada" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar notificación" });
    }
  });

  app.get("/api/notificaciones/count", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      const count = await storage.contarNotificacionesNoLeidas(req.user.id);
      res.json({ count });
    } catch (error) {
      res.status(500).json({ message: "Error al contar notificaciones no leídas" });
    }
  });

  // Rutas para seguimiento de actividad semanal
  app.get("/api/sesiones/semana/:usuarioId", requireAuth, async (req, res) => {
    try {
      const usuarioId = parseInt(req.params.usuarioId);
      console.log(`Obteniendo actividad semanal para usuario ${usuarioId}`);
      const sesiones = await storage.getSesionesSemanales(usuarioId);
      res.json(sesiones);
    } catch (error) {
      console.error("Error al obtener sesiones semanales:", error);
      res.status(500).json({ message: "Error al obtener sesiones semanales" });
    }
  });

  app.post("/api/sesiones/actividad", requireAuth, async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }
      
      await storage.marcarDiaActivo(req.user.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error al registrar actividad:", error);
      res.status(500).json({ message: "Error al registrar actividad" });
    }
  });

  // Ruta para obtener mensajes de una conversación
  app.get("/api/mensajes/:conversacionId", requireAuth, async (req, res) => {
    try {
      const { conversacionId } = req.params;
      const mensajes = await storage.getMensajes(conversacionId);
      res.json(mensajes);
    } catch (error) {
      console.error("Error obteniendo mensajes:", error);
      res.status(500).json({ message: "Error al obtener mensajes" });
    }
  });

  // Ruta para obtener mensajes usando query parameter
  app.get("/api/mensajes", requireAuth, async (req, res) => {
    try {
      const { conversacionId } = req.query;
      if (!conversacionId) {
        return res.status(400).json({ message: "conversacionId es requerido" });
      }
      const mensajes = await storage.getMensajes(conversacionId as string);
      res.json(mensajes);
    } catch (error) {
      console.error("Error obteniendo mensajes:", error);
      res.status(500).json({ message: "Error al obtener mensajes" });
    }
  });

  // Ruta para obtener conversaciones del entrenador
  app.get("/api/conversaciones", requireTrainer, async (req, res) => {
    try {
      const conversaciones = await storage.getConversacionesEntrenador(req.user.id);
      res.json(conversaciones);
    } catch (error) {
      console.error("Error obteniendo conversaciones:", error);
      res.status(500).json({ message: "Error al obtener conversaciones" });
    }
  });

  // Ruta para obtener el conteo de mensajes no leídos de un usuario
  app.get("/api/mensajes/no-leidos/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);

      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "No autorizado" });
      }

      // Chat system disabled for users - return 0 count
      res.json({ count: 0 });
    } catch (error) {
      console.error("Error obteniendo conteo de mensajes no leídos:", error);
      res.status(500).json({ message: "Error al obtener conteo" });
    }
  });

  // Ruta para obtener mensajes no leídos de todos los usuarios (solo entrenadores)
  app.get("/api/mensajes/no-leidos-todos", requireTrainer, async (req, res) => {
    try {
      const unreadCounts = await storage.getMensajesNoLeidosTodos(req.user.id);
      res.json(unreadCounts);
    } catch (error) {
      console.error("Error obteniendo conteos de mensajes no leídos:", error);
      res.status(500).json({ message: "Error al obtener conteos" });
    }
  });

  // Crear nuevo progreso
  app.post("/api/progreso", requireAuth, async (req, res) => {
    try {
      console.log("Datos recibidos para progreso:", req.body);
      console.log("Usuario ID:", req.user.id);

      const progresoData = insertProgresoSchema.parse({
        ...req.body,
        usuarioId: req.user.id
      });

      console.log("Datos validados:", progresoData);

      const progreso = await storage.createProgreso(progresoData);

      // Crear notificación de progreso
      await storage.createNotificacion({
        usuarioId: req.user!.id,
        tipo: "progreso",
        titulo: "Progreso registrado",
        mensaje: `Has registrado un nuevo progreso con peso ${progresoData.peso}kg. ¡Excelente trabajo!`,
        leida: false
      });

      // Notificar via WebSocket a TODOS los clientes conectados sobre la actualización de progreso
      const progressUpdateMessage = {
        type: "progress_updated",
        userId: req.user.id,
        data: progreso,
        timestamp: new Date().toISOString()
      };

      console.log("Enviando notificación WebSocket de progreso actualizado:", progressUpdateMessage);

      // Notificar a todos los usuarios conectados (especialmente entrenadores)
      clients.forEach((ws, clientUserId) => {
        if (ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify(progressUpdateMessage));
            console.log(`Notificación de progreso enviada al usuario ${clientUserId}`);
          } catch (error) {
            console.error(`Error enviando notificación WebSocket al usuario ${clientUserId}:`, error);
          }
        }
      });

      res.status(201).json(progreso);
    } catch (error) {
      console.error("Error al crear progreso:", error);
      if (error instanceof z.ZodError) {
        console.log("Errores de validación Zod:", error.errors);
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al registrar progreso" });
      }
    }
  });





  // Desactivar una dieta asignada
  app.put("/api/dietas/desactivar/:asignacionId", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.params;

      await storage.desactivarDietaAsignada(parseInt(asignacionId));

      res.json({ message: "Dieta desactivada exitosamente" });
    } catch (error) {
      console.error("Error al desactivar dieta:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Activar una dieta asignada
  app.put("/api/dietas/activar/:asignacionId", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.params;

      await storage.activarDietaAsignada(parseInt(asignacionId));

      res.json({ message: "Dieta activada exitosamente" });
    } catch (error) {
      console.error("Error al activar dieta:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Eliminar una dieta asignada
  app.delete("/api/dietas/asignacion/:asignacionId", requireAuth, async (req, res) => {
    try {
      const { asignacionId } = req.params;

      await storage.eliminarDietaAsignada(parseInt(asignacionId));

      res.json({ message: "Asignación de dieta eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar asignación de dieta:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Eliminar una dieta
  app.delete("/api/dietas/:dietaId", requireTrainer, async (req, res) => {
    try {
      const { dietaId } = req.params;
      const dietaIdNumber = parseInt(dietaId);

      console.log(`Entrenador ${req.user.id} solicitando eliminación de dieta ${dietaIdNumber}`);

      // Verificar que la dieta existe
      const dietaExistente = await storage.getDieta(dietaIdNumber);
      if (!dietaExistente) {
        return res.status(404).json({ message: "Dieta no encontrada" });
      }

      // Eliminar la dieta (esto automáticamente eliminará las asignaciones)
      await storage.eliminarDieta(dietaIdNumber);

      console.log(`Dieta ${dietaIdNumber} eliminada exitosamente por entrenador ${req.user.id}`);
      res.json({ message: "Dieta eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar dieta:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // === RUTAS PARA EJERCICIOS ===

  // Obtener todos los ejercicios
  app.get("/api/ejercicios", requireTrainer, async (req, res) => {
    try {
      const ejercicios = await storage.getEjercicios();
      res.json(ejercicios);
    } catch (error) {
      console.error("Error al obtener ejercicios:", error);
      res.status(500).json({ message: "Error al obtener ejercicios" });
    }
  });

  // Upload de archivos multimedia para ejercicios
  app.post("/api/ejercicios/upload", requireTrainer, exerciseUpload.single('media'), async (req, res) => {
    try {
      console.log("=== EXERCISE UPLOAD REQUEST ===");
      console.log("Headers:", req.headers);
      console.log("Body:", req.body);
      console.log("File:", req.file);

      if (!req.file) {
        console.log("ERROR: No file provided in request");
        return res.status(400).json({ message: "No se ha proporcionado ningún archivo" });
      }

      // Validar duración del video si es video
      if (req.file.mimetype.startsWith('video/')) {
        // Para videos, validaremos la duración en el frontend
        console.log("Video file detected, duration validation will be done on frontend");
      }

      // Construir URL relativa para que funcione tanto en desarrollo como producción
      const fileUrl = `/uploads/exercises/${req.file.filename}`;

      console.log("Exercise file uploaded successfully:");
      console.log("- File URL:", fileUrl);
      console.log("- Original name:", req.file.originalname);
      console.log("- Size:", req.file.size);
      console.log("- Mimetype:", req.file.mimetype);
      console.log("- Stored at:", req.file.path);

      res.json({
        success: true,
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        type: req.file.mimetype.startsWith('video/') ? 'video' : 'image'
      });
    } catch (error) {
      console.error("Error uploading exercise file:", error);
      res.status(500).json({ 
        success: false,
        message: "Error al subir el archivo",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Crear nuevo ejercicio
  app.post("/api/ejercicios", requireTrainer, async (req, res) => {
    try {
      console.log("Datos recibidos para crear ejercicio:", req.body);
      console.log("Usuario creador:", req.user.id);

      // Validar que el usuario esté autenticado
      if (!req.user || !req.user.id) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }

      // Preparar datos del ejercicio
      const ejercicioData = {
        nombre: req.body.nombre,
        descripcion: req.body.descripcion || null,
        categoria: req.body.categoria,
        tipoEjercicio: req.body.tipoEjercicio || "fuerza",
        instrucciones: req.body.instrucciones,
        nivelDificultad: req.body.nivelDificultad,
        videoUrl: req.body.videoUrl || null,
        imagenUrl: req.body.imagenUrl || null,
        creadoPor: req.user.id,
        equipoNecesario: req.body.equipoNecesario || [],
        musculosPrimarios: req.body.musculosPrimarios || [],
        musculosSecundarios: req.body.musculosSecundarios || [],
        activo: true
      };

      console.log("Datos preparados para crear ejercicio:", ejercicioData);

      const ejercicio = await storage.createEjercicio(ejercicioData);
      console.log("Ejercicio creado exitosamente:", ejercicio);

      res.status(201).json(ejercicio);
    } catch (error) {
      console.error("Error creando ejercicio:", error);
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Error al crear ejercicio" });
      }
    }
  });

  // Obtener ejercicio específico
  app.get("/api/ejercicios/:id", requireAuth, async (req, res) => {
    try {
      const ejercicioId = parseInt(req.params.id);
      const ejercicio = await storage.getEjercicio(ejercicioId);

      if (!ejercicio) {
        return res.status(404).json({ message: "Ejercicio no encontrado" });
      }

      res.json(ejercicio);
    } catch (error) {
      console.error("Error al obtener ejercicio:", error);
      res.status(500).json({ message: "Error al obtener ejercicio" });
    }
  });

  // Actualizar ejercicio
  app.put("/api/ejercicios/:id", requireTrainer, async (req, res) => {
    try {
      const ejercicioId = parseInt(req.params.id);
      const ejercicio = await storage.updateEjercicio(ejercicioId, req.body);
      res.json(ejercicio);
    } catch (error) {
      console.error("Error al actualizar ejercicio:", error);
      res.status(500).json({ message: "Error al actualizar ejercicio" });
    }
  });

  // Eliminar ejercicio
  app.delete("/api/ejercicios/:id", requireTrainer, async (req, res) => {
    try {
      const ejercicioId = parseInt(req.params.id);
      await storage.deleteEjercicio(ejercicioId);
      res.json({ message: "Ejercicio eliminado exitosamente" });
    } catch (error) {
      console.error("Error al eliminar ejercicio:", error);
      res.status(500).json({ message: "Error al eliminar ejercicio" });
    }
  });

  // === RUTAS PARA RUTINAS ===

  // Obtener todas las rutinas
  app.get("/api/rutinas", requireTrainer, async (req, res) => {
    try {
      const rutinas = await storage.getRutinas();
      res.json(rutinas);
    } catch (error) {
      console.error("Error al obtener rutinas:", error);
      res.status(500).json({ message: "Error al obtener rutinas" });
    }
  });

  // Crear nueva rutina
  app.post("/api/rutinas", requireTrainer, async (req, res) => {
    try {
      console.log("Datos recibidos para crear rutina:", req.body);

      const rutinaData = {
        ...req.body,
        creadoPor: req.user.id
      };

      const rutina = await storage.createRutina(rutinaData);
      res.status(201).json(rutina);
    } catch (error) {
      console.error("Error creando rutina:", error);
      res.status(500).json({ message: "Error al crear rutina" });
    }
  });

  // Actualizar rutina existente
  app.put("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      console.log("Actualizando rutina:", rutinaId, req.body);

      // Obtener la rutina actual para comparar duración
      const rutinaActual = await storage.getRutina(rutinaId);
      if (!rutinaActual) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      const updateData = req.body;
      const rutina = await storage.updateRutina(rutinaId, updateData);

      // Verificar si cambió la duración para actualizar fechas automáticamente
      if (rutinaActual.duracionDias !== updateData.duracionDias) {
        console.log(`🔄 Duración cambió de ${rutinaActual.duracionDias} a ${updateData.duracionDias} días`);
        
        // Obtener todas las asignaciones activas de esta rutina
        const asignacionesActivas = await storage.getRutinasAsignaciones();
        const asignacionesRutina = asignacionesActivas.filter(
          (asignacion: any) => asignacion.rutinaId === rutinaId && asignacion.activa === true
        );
        
        console.log(`📋 Actualizando ${asignacionesRutina.length} asignaciones activas`);
        
        // Actualizar cada asignación con la nueva duración
        for (const asignacion of asignacionesRutina) {
          const fechaInicio = new Date(asignacion.fechaInicio);
          const fechaFin = new Date(fechaInicio);
          fechaFin.setDate(fechaInicio.getDate() + updateData.duracionDias - 1);
          
          console.log(`📅 Asignación ${asignacion.id}: ${fechaInicio.toISOString().split('T')[0]} → ${fechaFin.toISOString().split('T')[0]}`);
          
          await storage.actualizarFechasAsignacionRutina(asignacion.id, {
            fechaInicio: fechaInicio,
            fechaFin: fechaFin
          });
        }
        
        console.log("✅ Todas las fechas de asignación actualizadas");
      }

      console.log("Rutina actualizada exitosamente:", rutina);
      res.json({ message: "Rutina actualizada exitosamente", rutina });
    } catch (error) {
      console.error("Error actualizando rutina:", error);
      res.status(500).json({ message: "Error al actualizar rutina" });
    }
  });

  // Eliminar rutina
  app.delete("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      console.log("Eliminando rutina:", rutinaId);

      await storage.deleteRutina(rutinaId);
      res.json({ message: "Rutina eliminada exitosamente" });
    } catch (error) {
      console.error("Error eliminando rutina:", error);
      res.status(500).json({ message: "Error al eliminar rutina" });
    }
  });

  // === RUTAS PARA ASIGNACIÓN DE RUTINAS ===
  // NOTA: Las rutas específicas deben ir antes de las rutas con parámetros

  // Obtener todas las asignaciones de rutinas (solo entrenadores)
  app.get("/api/rutinas/asignaciones", requireTrainer, async (req, res) => {
    try {
      console.log(`Trainer ${req.user.id} requesting routine assignments`);
      const asignaciones = await storage.getRutinasAsignaciones();
      console.log(`Found ${Array.isArray(asignaciones) ? asignaciones.length : 0} routine assignments`);
      res.json(Array.isArray(asignaciones) ? asignaciones : []);
    } catch (error) {
      console.error("Error al obtener asignaciones de rutinas:", error);
      res.status(500).json({ message: "Error al obtener asignaciones de rutinas", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Endpoint alternativo para compatibilidad con dashboard
  app.get("/api/rutinas-asignadas", requireTrainer, async (req, res) => {
    try {
      console.log(`Trainer ${req.user.id} requesting routine assignments (dashboard endpoint)`);
      const asignaciones = await storage.getRutinasAsignaciones();
      // Filtrar solo asignaciones activas
      const asignacionesActivas = Array.isArray(asignaciones) ? asignaciones.filter((a: any) => a.activa) : [];
      console.log(`Found ${asignacionesActivas.length} active routine assignments`);
      res.json(asignacionesActivas);
    } catch (error) {
      console.error("Error al obtener asignaciones de rutinas:", error);
      res.status(500).json({ message: "Error al obtener asignaciones de rutinas", error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Obtener rutinas del usuario autenticado (debe ir antes de /api/rutinas/:id)
  app.get("/api/rutinas/usuario", requireAuth, async (req, res) => {
    try {
      const rutinas = await storage.getRutinasUsuario(req.user.id);
      res.json(rutinas);
    } catch (error) {
      console.error("Error obteniendo rutinas del usuario:", error);
      res.status(500).json({ message: "Error al obtener rutinas del usuario" });
    }
  });

  // Obtener rutina específica
  app.get("/api/rutinas/:id", requireAuth, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      const rutina = await storage.getRutina(rutinaId);

      if (!rutina) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      res.json(rutina);
    } catch (error) {
      console.error("Error al obtener rutina:", error);
      res.status(500).json({ message: "Error al obtener rutina" });
    }
  });

  // Actualizar rutina
  app.put("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      const rutina = await storage.updateRutina(rutinaId, req.body);
      res.json(rutina);
    } catch (error) {
      console.error("Error al actualizar rutina:", error);
      res.status(500).json({ message: "Error al actualizar rutina" });
    }
  });

  // Eliminar rutina
  app.delete("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      await storage.deleteRutina(rutinaId);
      res.json({ message: "Rutina eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar rutina:", error);
      res.status(500).json({ message: "Error al eliminar rutina" });
    }
  });

  // Asignar rutina a usuario
  app.post("/api/rutinas/asignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioIds, rutinaId, fechaInicio, fechaFin } = req.body;

      // Validaciones
      if (!usuarioIds || !Array.isArray(usuarioIds) || usuarioIds.length === 0 || !rutinaId) {
        return res.status(400).json({ message: "usuarioIds (array) y rutinaId son requeridos" });
      }

      // Verificar que la rutina existe
      const rutina = await storage.getRutina(rutinaId);
      if (!rutina) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      // Calcular fechas automáticamente usando timezone de Guadalajara, México
      const now = new Date();
      const guadalajaraOffset = -6; // GMT-6 para Guadalajara
      const guadalajaraTime = new Date(now.getTime() + (guadalajaraOffset * 60 * 60 * 1000) + (now.getTimezoneOffset() * 60 * 1000));
      
      const startDate = fechaInicio ? new Date(fechaInicio) : new Date(guadalajaraTime.getFullYear(), guadalajaraTime.getMonth(), guadalajaraTime.getDate());
      const endDate = fechaFin ? new Date(fechaFin) : (() => {
        const calculatedEndDate = new Date(startDate);
        // For exact duration: start day + (duration - 1) days = exact duration period
        calculatedEndDate.setDate(startDate.getDate() + (rutina.duracionDias || 15) - 1);
        return calculatedEndDate;
      })();

      console.log('🔍 Fechas procesadas por backend:', {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        duracionDias: rutina.duracionDias
      });

      const asignaciones = [];

      for (const usuarioId of usuarioIds) {
        // Verificar que el usuario existe
        const usuario = await storage.getUser(usuarioId);
        if (!usuario) {
          console.warn(`Usuario ${usuarioId} no encontrado, saltando`);
          continue;
        }

        // Desactivar TODAS las asignaciones activas anteriores de esta rutina para este usuario
        await storage.desactivarTodasRutinasAsignadas(usuarioId, rutinaId);

        const asignacion = await storage.asignarRutina({
          usuarioId,
          rutinaId,
          entrenadorId: req.user.id,
          fechaInicio: startDate,
          fechaFin: endDate
        });

        // Crear notificación
        await storage.createNotificacion({
          usuarioId: usuarioId,
          tipo: "rutina_asignada",
          titulo: "Nueva rutina asignada",
          mensaje: `Tu entrenador te ha asignado la rutina "${rutina.nombre}" del ${startDate.toLocaleDateString('es-ES')} al ${endDate.toLocaleDateString('es-ES')}`,
          leida: false
        });

        asignaciones.push(asignacion);
      }

      res.status(201).json({ 
        message: `Rutina asignada a ${asignaciones.length} usuario(s)`,
        asignaciones 
      });
    } catch (error) {
      console.error("Error assigning rutina:", error);
      res.status(500).json({ message: "Error al asignar rutina" });
    }
  });

  // Actualizar fechas de asignaciones automáticamente cuando cambia la duración de la rutina
  app.put("/api/rutinas/:id/actualizar-fechas", requireTrainer, async (req, res) => {
    try {
      const rutinaId = parseInt(req.params.id);
      const { duracionDias } = req.body;

      if (!duracionDias || (duracionDias !== 15 && duracionDias !== 30)) {
        return res.status(400).json({ message: "duracionDias debe ser 15 o 30" });
      }

      // Obtener todas las asignaciones activas de esta rutina
      const asignaciones = await storage.getRutinaAsignaciones(rutinaId);
      const asignacionesActivas = asignaciones.filter((a: any) => a.activa);

      let actualizadas = 0;
      for (const asignacion of asignacionesActivas) {
        try {
          // Calcular nueva fecha fin basada en la fecha inicio existente
          const fechaInicio = new Date(asignacion.fechaInicio);
          const nuevaFechaFin = new Date(fechaInicio);
          nuevaFechaFin.setDate(fechaInicio.getDate() + duracionDias - 1);

          // Actualizar la asignación
          await storage.updateRutinaAsignacion(asignacion.id, {
            fechaFin: nuevaFechaFin
          });

          actualizadas++;
        } catch (error) {
          console.error(`Error actualizando asignación ${asignacion.id}:`, error);
        }
      }

      res.json({ 
        message: `Fechas actualizadas para ${actualizadas} asignaciones`,
        actualizadas 
      });
    } catch (error) {
      console.error("Error actualizando fechas de asignaciones:", error);
      res.status(500).json({ message: "Error al actualizar fechas de asignaciones" });
    }
  });

  // Obtener rutinas de usuario específico
  app.get("/api/rutinas/usuario/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      
      console.log(`Obteniendo rutinas para usuario ${userId}`);
      const rutinas = await storage.getRutinasUsuario(userId);
      console.log(`Encontradas ${Array.isArray(rutinas) ? rutinas.length : 0} rutinas para usuario ${userId}`);
      
      res.json(Array.isArray(rutinas) ? rutinas : []);
    } catch (error) {
      console.error("Error al obtener rutinas del usuario:", error);
      res.status(500).json({ message: "Error al obtener rutinas del usuario" });
    }
  });



  // Desasignar rutina
  app.post("/api/rutinas/desasignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioId, rutinaId } = req.body;
      const result = await storage.desasignarRutina(usuarioId, rutinaId);

      // Crear notificación
      await storage.createNotificacion({
        usuarioId: usuarioId,
        tipo: "rutina_removida",
        titulo: "Rutina actualizada",
        mensaje: "Tu entrenador ha actualizado tu plan de entrenamiento",
        leida: false
      });

      res.json({ message: "Rutina desasignada exitosamente", result });
    } catch (error) {
      console.error("Error unassigning rutina:", error);
      res.status(500).json({ message: "Error al desasignar rutina" });
    }
  });

  // Editar una dieta
  app.put("/api/dietas/:dietaId", requireTrainer, async (req, res) => {
    try {
      console.log("Actualizando dieta con ID:", req.params.dietaId);
      console.log("Datos recibidos:", req.body);
      console.log("Usuario que actualiza:", req.user.id);

      const { dietaId } = req.params;
      const { nombre, descripcion, objetivoCaloriasdiarias, duracionDias, notasAdicionales, comidas } = req.body;

      console.log("=== DATOS ESPECÍFICOS RECIBIDOS ===");
      console.log("Nombre:", nombre);
      console.log("Descripción:", descripcion);
      console.log("Notas adicionales:", notasAdicionales);
      console.log("Objetivo calórico:", objetivoCaloriasdiarias);
      console.log("Duración días:", duracionDias);

      // Validar que el usuario esté autenticado
      if (!req.user || !req.user.id) {
        return res.status(401).json({ message: "Usuario no autenticado" });
      }

      // Validar datos básicos antes del procesamiento
      if (!nombre || nombre.trim() === "") {
        return res.status(400).json({ message: "El nombre de la dieta es requerido" });
      }

      if (!objetivoCaloriasdiarias || objetivoCaloriasdiarias <= 0) {
        return res.status(400).json({ message: "El objetivo calórico debe ser mayor a 0" });
      }

      // Procesar las comidas - pueden venir como array o string
      let comidasParsed = comidas;
      if (typeof comidas === 'string') {
        try {
          comidasParsed = JSON.parse(comidas);
        } catch (parseError) {
          console.error("Error parseando comidas:", parseError);
          return res.status(400).json({ message: "Formato de comidas inválido" });
        }
      }

      // Validar que comidas sea un array
      if (!Array.isArray(comidasParsed)) {
        return res.status(400).json({ message: "Las comidas deben ser un array" });
      }

      // Validar que haya al menos una comida
      if (comidasParsed.length === 0) {
        return res.status(400).json({ message: "Debe incluir al menos una comida en el plan" });
      }

      const updateData = {
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || "",
        objetivoCaloriasdiarias: parseInt(objetivoCaloriasdiarias),
        duracionDias: duracionDias ? parseInt(duracionDias) : undefined,
        notasAdicionales: notasAdicionales !== undefined ? (notasAdicionales ? notasAdicionales.trim() : null) : undefined,
        comidas: comidasParsed
      };

      console.log("=== NOTAS ADICIONALES EN UPDATE ===");
      console.log("Notas recibidas:", notasAdicionales);
      console.log("Notas procesadas:", updateData.notasAdicionales);

      console.log("=== DATOS PREPARADOS PARA ACTUALIZACIÓN ===");
      console.log("Update data:", updateData);

      // Obtener la dieta original para comparar duración
      const dietaOriginal = await storage.getDieta(parseInt(dietaId));
      
      const updatedDieta = await storage.actualizarDieta(parseInt(dietaId), updateData);

      // Si cambió la duración, actualizar fechas de asignaciones activas
      if (dietaOriginal && updateData.duracionDias && dietaOriginal.duracionDias !== updateData.duracionDias) {
        console.log(`🔄 Duración cambió de ${dietaOriginal.duracionDias} a ${updateData.duracionDias} días`);
        
        // Obtener todas las asignaciones activas de esta dieta
        const asignaciones = await storage.getDietasAsignaciones();
        const asignacionesActivas = asignaciones.filter((a: any) => 
          a.dietaId === parseInt(dietaId) && a.activa
        );
        
        console.log(`📋 Actualizando ${asignacionesActivas.length} asignaciones activas`);
        
        // Actualizar cada asignación con la nueva duración
        for (const asignacion of asignacionesActivas) {
          const fechaInicio = new Date(asignacion.fechaInicio);
          const fechaFin = new Date(fechaInicio);
          fechaFin.setDate(fechaInicio.getDate() + updateData.duracionDias - 1);
          
          console.log(`📅 Asignación ${asignacion.id}: ${fechaInicio.toISOString().split('T')[0]} → ${fechaFin.toISOString().split('T')[0]}`);
          
          await storage.actualizarFechasAsignacionDieta(asignacion.id, {
            fechaInicio: fechaInicio,
            fechaFin: fechaFin
          });
        }
        
        console.log("✅ Todas las fechas de asignación actualizadas");
      }

      console.log("Dieta actualizada exitosamente:", updatedDieta);

      res.json({ 
        message: "Dieta actualizada exitosamente",
        dieta: updatedDieta 
      });
    } catch (error) {
      console.error("Error al actualizar dieta:", error);
      if (error instanceof Error) {
        res.status(500).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Error interno del servidor" });
      }
    }
  });

  // Upload endpoint
  app.post("/api/upload", requireAuth, upload.single("file"), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No se recibió ningún archivo" });
    }

    try {
      const uploadType = req.body.type || 'chat';
      let fileUrl: string;

      if (uploadType === 'exercise-media') {
        // Para archivos de ejercicios, usar una carpeta específica
        const fileExtension = req.file.originalname.split('.').pop()?.toLowerCase() || '';
        const exerciseFileName = `exercise-${Date.now()}-${Math.floor(Math.random() * 1000000)}.${fileExtension}`;
        const exercisePath = path.join(process.cwd(), 'uploads', 'exercises');

        // Crear directorio si no existe
        if (!fsSync.existsSync(exercisePath)) {
          fsSync.mkdirSync(exercisePath, { recursive: true });
        }

        // Mover archivo a la carpeta de ejercicios
        const oldPath = req.file.path;
        const newPath = path.join(exercisePath, exerciseFileName);

        // Verificar que el archivo original existe antes de moverlo
        if (fsSync.existsSync(oldPath)) {
          fsSync.renameSync(oldPath, newPath);
          fileUrl = `/uploads/exercises/${exerciseFileName}`;
        } else {
          throw new Error('El archivo temporal no fue encontrado');
        }
      } else {
        fileUrl = `/uploads/categories/${req.file.filename}`;
      }

      console.log(`Archivo subido exitosamente: ${req.file.originalname} -> ${fileUrl} (tipo: ${uploadType})`);

      res.json({ 
        url: fileUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype
      });
    } catch (error) {
      console.error("Error processing uploaded file:", error);

      // Limpiar archivo temporal si existe
      if (req.file && fsSync.existsSync(req.file.path)) {
        try {
          fsSync.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error cleaning up temporary file:", unlinkError);
        }
      }

      res.status(500).json({ 
        message: "Error al procesar el archivo subido",
        error: error instanceof Error ? error.message : "Error desconocido"
      });
    }
  });

  // Las rutas de pago ya están configuradas con setupPaymentRoutes arriba

  // Rutas para selección de planes en tiempo real
  app.post("/api/plan-selection/save", requireAuth, saveSelectedPlan);
  app.get("/api/plan-selection/active", requireAuth, getActiveSelection);
  app.post("/api/plan-selection/clean-expired", requireAuth, cleanExpiredSelections);

  // === RUTAS DE PRECIOS PERSONALIZADOS ===
  // Schema de validación para precios personalizados
  const customPricingSchema = z.object({
    precioMensualPersonalizado: z.number().nullable().optional(),
    precioTrimestralPersonalizado: z.number().nullable().optional(),
    precioSemestralPersonalizado: z.number().nullable().optional()
  });

  // Actualizar precios personalizados de un usuario
  app.put("/api/usuarios/:userId/pricing", requireTrainer, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "ID de usuario inválido" });
      }

      const validatedData = customPricingSchema.parse(req.body);
      
      const updatedUser = await storage.updateUserCustomPricing(userId, validatedData);
      
      res.json({ 
        message: "Precios personalizados actualizados exitosamente",
        user: updatedUser 
      });
    } catch (error) {
      console.error("Error updating custom pricing:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Datos de precios inválidos", errors: error.errors });
      }
      res.status(500).json({ message: "Error al actualizar precios personalizados" });
    }
  });

  // Obtener precios personalizados de un usuario
  app.get("/api/usuarios/:userId/pricing", requireTrainer, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "ID de usuario inválido" });
      }

      const customPricing = await storage.getUserCustomPricing(userId);
      
      if (!customPricing) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      res.json(customPricing);
    } catch (error) {
      console.error("Error getting custom pricing:", error);
      res.status(500).json({ message: "Error al obtener precios personalizados" });
    }
  });

  // Ruta para obtener precios dinámicos de un usuario (aplica precios personalizados si existen)
  app.get("/api/usuarios/:userId/precios-dinamicos", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      
      if (isNaN(userId)) {
        return res.status(400).json({ message: "ID de usuario inválido" });
      }

      const user = await storage.getUsuario(userId);
      
      if (!user) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      // Precios base por defecto
      const preciosBase = {
        mensual: 799,
        trimestral: 1800,
        semestral: 2400
      };

      // Aplicar precios personalizados si existen
      const preciosDinamicos = {
        mensual: user.precioMensualPersonalizado ? 
          parseFloat(user.precioMensualPersonalizado) : preciosBase.mensual,
        trimestral: user.precioTrimestralPersonalizado ? 
          parseFloat(user.precioTrimestralPersonalizado) : preciosBase.trimestral,
        semestral: user.precioSemestralPersonalizado ? 
          parseFloat(user.precioSemestralPersonalizado) : preciosBase.semestral,
        tienePersonalizados: !!(user.precioMensualPersonalizado || 
          user.precioTrimestralPersonalizado || user.precioSemestralPersonalizado)
      };

      res.json(preciosDinamicos);
    } catch (error) {
      console.error("Error obteniendo precios dinámicos:", error);
      res.status(500).json({ message: "Error al obtener precios dinámicos" });
    }
  });

  // === RUTAS DE ESTADÍSTICAS DE STRIPE ===
  app.get("/api/stripe/stats", requireTrainer, getStripeStats);
  app.get("/api/stripe/payments/recent", requireTrainer, getRecentPayments);
  app.get("/api/stripe/subscriptions/stats", requireTrainer, getSubscriptionStats);

  return httpServer;
}