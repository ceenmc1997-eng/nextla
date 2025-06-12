import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs";
import ffmpeg from "fluent-ffmpeg";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertDietaSchema, insertProgresoSchema, insertMensajeSchema } from "@shared/schema";
import { z } from "zod";
import { fileURLToPath } from 'url';

// For ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function registerRoutes(app: Express): Promise<Server> {
  // Configurar autenticación
  setupAuth(app);

  // Configurar multer para subida de archivos
  const categoriesDir = path.join(process.cwd(), 'uploads', 'categories');
  const chatDir = path.join(process.cwd(), 'uploads', 'chat');

  if (!fs.existsSync(categoriesDir)) {
    fs.mkdirSync(categoriesDir, { recursive: true });
  }
  if (!fs.existsSync(chatDir)) {
    fs.mkdirSync(chatDir, { recursive: true });
  }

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

  const upload = multer({ 
    storage: storageConfig,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Solo se permiten archivos de imagen'));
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
    console.log('Trainer auth check - isAuthenticated:', req.isAuthenticated());
    console.log('Trainer auth check - user role:', req.user?.rol);

    if (!req.isAuthenticated() || !req.user || req.user.rol !== "entrenador") {
      console.log('Trainer authentication failed');
      return res.status(403).json({ message: "Acceso denegado. Se requiere rol de entrenador" });
    }
    next();
  };

  // Configuración de multer para ejercicios
  const exerciseStorage = multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadPath = path.join(__dirname, '../uploads/exercises');
      cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const extension = path.extname(file.originalname);
      cb(null, `exercise-${uniqueSuffix}${extension}`);
    }
  });

  const exerciseUpload = multer({ 
    storage: exerciseStorage,
    limits: {
      fileSize: 100 * 1024 * 1024 // 100MB
    },
    fileFilter: (req, file, cb) => {
      const allowedTypes = [
        // Imágenes
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/heic',
        // Videos
        'video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime',
        'video/3gpp', 'video/3gpp2', 'video/x-msvideo', 'video/m4v'
      ];

      // También verificar por extensión
      const extension = file.originalname.toLowerCase().split('.').pop();
      const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'mp4', 'mov', 'avi', 'webm', '3gp', 'm4v'];

      if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(extension || '')) {
        cb(null, true);
      } else {
        cb(new Error('Solo se permiten imágenes y videos'), false);
      }
    }
  });

  const storageMulter = multer.diskStorage({
    destination: function (req, file, cb) {
      const uploadPath = path.join(__dirname, '../uploads/chat');
      cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
      // Generar nombre único con timestamp y número aleatorio
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const extension = path.extname(file.originalname);
      cb(null, `chat-${uniqueSuffix}${extension}`);
    }
  });

  const uploadMulter = multer({ 
    storage: storageMulter,
    limits: {
      fileSize: 100 * 1024 * 1024 // 100MB
    },
    fileFilter: (req, file, cb) => {
      // Permitir más tipos de archivo para compatibilidad móvil
      const allowedTypes = [
        // Imágenes
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif',
        // Videos
        'video/mp4', 'video/mov', 'video/avi', 'video/webm', 'video/quicktime',
        'video/3gpp', 'video/3gpp2', 'video/x-msvideo', 'video/m4v', 'video/mp4v-es',
        // Audio
        'audio/mpeg', 'audio/wav', 'audio/m4a', 'audio/webm', 'audio/ogg', 'audio/mp3',
        // Documentos
        'application/pdf', 'text/plain', 
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];

      // También verificar por extensión para archivos móviles
      const extension = file.originalname.toLowerCase().split('.').pop();
      const allowedExtensions = [
        'jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif',
        'mp4', 'mov', 'avi', 'webm', '3gp', 'm4v',
        'mp3', 'wav', 'm4a', 'ogg',
        'pdf', 'txt', 'doc', 'docx', 'xls', 'xlsx'
      ];

      if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(extension || '')) {
        cb(null, true);
      } else {
        cb(new Error('Tipo de archivo no permitido'), false);
      }
    }
  });

  // File upload endpoint
  app.post("/api/chat/upload", uploadMulter.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No se recibió ningún archivo" });
      }

      // Obtener la URL completa del archivo
      const fileUrl = `/uploads/chat/${req.file.filename}`;

      console.log("Archivo subido:", {
        filename: req.file.filename,
        originalname: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        path: req.file.path,
        url: fileUrl
      });

      // Determinar el tipo basado en el mimetype y extensión
      let tipo = "documento";
      const extension = req.file.originalname.toLowerCase().split('.').pop();

      if (req.file.mimetype.startsWith("image/") || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic'].includes(extension || '')) {
        tipo = "imagen";
      } else if (req.file.mimetype.startsWith("video/") || ['mp4', 'mov', 'avi', 'webm', '3gp', 'm4v'].includes(extension || '')) {
        tipo = "video";
      } else if (req.file.mimetype.startsWith("audio/") || ['mp3', 'wav', 'm4a', 'webm', 'ogg'].includes(extension || '')) {
        tipo = "audio";
      }

      res.json({
        url: fileUrl,
        nombre: req.file.originalname,
        tamaño: req.file.size,
        tipo: tipo,
        message: "Archivo subido exitosamente"
      });

    } catch (error) {
      console.error("Error al subir archivo:", error);
      res.status(500).json({ 
        error: "Error interno del servidor",
        details: error instanceof Error ? error.message : "Error desconocido"
      });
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

  app.get("/api/dietas/usuario/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const dietas = await storage.getDietasUsuario(userId);
      res.json(dietas);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener dietas del usuario" });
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

      if (!req.body.objetivoCaloriasdiarias || req.body.objetivoCaloriasdiarias <= 0) {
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
        objetivoCaloriasdiarias: parseInt(req.body.objetivoCaloriasdiarias),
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
      const { usuarioId, dietaId, fechaInicio, fechaFin } = req.body;

      // Validaciones
      if (!usuarioId || !dietaId) {
        return res.status(400).json({ message: "usuarioId y dietaId son requeridos" });
      }

      // Verificar que la dieta existe
      const dieta = await storage.getDieta(dietaId);
      if (!dieta) {
        return res.status(404).json({ message: "Dieta no encontrada" });
      }

      // Verificar que el usuario existe y no es un entrenador
      const usuario = await storage.getUser(usuarioId);
      if (!usuario) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }
      if (usuario.rol === "entrenador") {
        return res.status(400).json({ message: "No se puede asignar dieta a un entrenador" });
      }

      console.log(`Attempting to assign diet ${dietaId} to user ${usuarioId} by trainer ${req.user.id}`);

      // Verificar si ya existe una asignación activa
      const asignacionExistente = await storage.getDietaAsignadaActiva(usuarioId, dietaId);
      if (asignacionExistente) {
        console.log(`Diet ${dietaId} already assigned to user ${usuarioId}, returning existing assignment`);
        return res.status(200).json({
          message: "El usuario ya tiene esta dieta asignada",
          asignacion: asignacionExistente
        });
      }

      const asignacion = await storage.asignarDieta({
        usuarioId,
        dietaId,
        entrenadorId: req.user.id,
        fechaInicio: fechaInicio ? new Date(fechaInicio) : undefined,
        fechaFin: fechaFin ? new Date(fechaFin) : undefined
      });

      console.log(`Successfully assigned diet ${dietaId} to user ${usuarioId}:`, asignacion);

      // Crear notificación para el usuario
      await storage.createNotificacion({
        usuarioId: usuarioId,
        tipo: "dieta_asignada",
        titulo: "Nueva dieta asignada",
        mensaje: `Tu entrenador te ha asignado el plan nutricional "${dieta.nombre}"`,
        leida: false
      });

      res.status(201).json(asignacion);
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

  app.put("/api/progreso/:id", requireAuth, async (req, res) => {
    try {
      const progresoId = parseInt(req.params.id);
      const progresoData = insertProgresoSchema.parse({
        ...req.body,
        usuarioId: req.user.id
      });
      const progreso = await storage.updateProgreso(progresoId, req.user.id, progresoData);
      res.json(progreso);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al actualizar progreso" });
      }
    }
  });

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
    } catch (error)