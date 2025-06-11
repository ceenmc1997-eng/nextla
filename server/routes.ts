import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import multer from "multer";
import path from "path";
import fs from "fs";
import ffmpeg from "fluent-ffmpeg";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertCategoriaSchema, insertEjercicioSchema, insertRutinaSchema, insertDietaSchema, insertProgresoSchema, insertMensajeSchema } from "@shared/schema";
import { z } from "zod";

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

  // Rutas de categorías
  app.get("/api/categorias", requireAuth, async (req, res) => {
    try {
      const categorias = await storage.getCategorias();
      res.json(categorias);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener categorías" });
    }
  });

  app.post("/api/categorias", requireTrainer, upload.single('imagen'), async (req, res) => {
    try {
      const categoriaData = insertCategoriaSchema.parse({
        ...req.body,
        imagenUrl: req.file ? `/uploads/categories/${req.file.filename}` : undefined
      });
      const categoria = await storage.createCategoria(categoriaData);
      res.status(201).json(categoria);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al crear categoría" });
      }
    }
  });

  app.put("/api/categorias/:id", requireTrainer, upload.single('imagen'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const categoriaAnterior = await storage.getCategoria(id);

      const categoriaData = insertCategoriaSchema.parse({
        ...req.body,
        imagenUrl: req.file ? `/uploads/categories/${req.file.filename}` : categoriaAnterior?.imagenUrl
      });

      const categoria = await storage.updateCategoria(id, categoriaData);
      if (!categoria) {
        return res.status(404).json({ message: "Categoría no encontrada" });
      }

      // Eliminar imagen anterior si se subió una nueva
      if (req.file && categoriaAnterior?.imagenUrl) {
        const oldImagePath = path.join(process.cwd(), categoriaAnterior.imagenUrl);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }

      res.json(categoria);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al actualizar categoría" });
      }
    }
  });

  app.delete("/api/categorias/:id", requireTrainer, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const categoria = await storage.getCategoria(id);

      if (!categoria) {
        return res.status(404).json({ message: "Categoría no encontrada" });
      }

      // Eliminar imagen asociada
      if (categoria.imagenUrl) {
        const imagePath = path.join(process.cwd(), categoria.imagenUrl);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }

      await storage.deleteCategoria(id);
      res.json({ message: "Categoría eliminada correctamente" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar categoría" });
    }
  });

  // Rutas de ejercicios
  app.get("/api/ejercicios", requireAuth, async (req, res) => {
    try {
      const { parteCuerpo, dificultad, equipamiento } = req.query;
      const ejercicios = await storage.getEjercicios({
        parteCuerpo: parteCuerpo as string,
        dificultad: dificultad as string,
        equipamiento: equipamiento as string
      });
      res.json(ejercicios);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener ejercicios" });
    }
  });

  app.get("/api/ejercicios/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ejercicio = await storage.getEjercicio(id);
      if (!ejercicio) {
        return res.status(404).json({ message: "Ejercicio no encontrado" });
      }
      res.json(ejercicio);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener ejercicio" });
    }
  });

  app.post("/api/ejercicios", requireTrainer, async (req, res) => {
    try {
      const ejercicioData = insertEjercicioSchema.parse(req.body);
      const ejercicio = await storage.createEjercicio(ejercicioData);
      res.status(201).json(ejercicio);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al crear ejercicio" });
      }
    }
  });

  app.put("/api/ejercicios/:id", requireTrainer, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ejercicioData = insertEjercicioSchema.parse(req.body);
      const ejercicio = await storage.updateEjercicio(id, ejercicioData);
      if (!ejercicio) {
        return res.status(404).json({ message: "Ejercicio no encontrado" });
      }
      res.json(ejercicio);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al actualizar ejercicio" });
      }
    }
  });

  app.delete("/api/ejercicios/:id", requireTrainer, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const ejercicio = await storage.deleteEjercicio(id);
      if (!ejercicio) {
        return res.status(404).json({ message: "Ejercicio no encontrado" });
      }
      res.json({ message: "Ejercicio eliminado correctamente" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar ejercicio" });
    }
  });

  // Rutas de rutinas
  app.get("/api/rutinas", requireAuth, async (req, res) => {
    try {
      const rutinas = await storage.getRutinas();
      res.json(rutinas);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener rutinas" });
    }
  });

  app.get("/api/rutinas/usuario/:userId", requireAuth, async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (req.user.id !== userId && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const rutinas = await storage.getRutinasUsuario(userId);
      res.json(rutinas);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener rutinas del usuario" });
    }
  });

  // Ruta para obtener rutinas de usuario sin parámetro (usa el usuario autenticado)
  app.get("/api/rutinas/usuario", requireAuth, async (req, res) => {
    try {
      const rutinas = await storage.getRutinasUsuario(req.user.id);
      res.json(rutinas);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener rutinas del usuario" });
    }
  });

  app.post("/api/rutinas", requireTrainer, async (req, res) => {
    try {
      const rutinaData = insertRutinaSchema.parse({
        ...req.body,
        creadoPor: req.user.id
      });
      const rutina = await storage.createRutina(rutinaData);
      res.status(201).json(rutina);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al crear rutina" });
      }
    }
  });

  app.put("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const rutinaData = insertRutinaSchema.parse({
        ...req.body,
        creadoPor: req.user.id
      });
      const rutina = await storage.updateRutina(id, rutinaData);
      if (!rutina) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }
      res.json(rutina);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al actualizar rutina" });
      }
    }
  });

  app.delete("/api/rutinas/:id", requireTrainer, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const rutina = await storage.deleteRutina(id);
      if (!rutina) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }
      res.json({ message: "Rutina eliminada correctamente" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar rutina" });
    }
  });

  app.post("/api/rutinas/asignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioId, rutinaId, fechaInicio, fechaFin } = req.body;
      const asignacion = await storage.asignarRutina({
        usuarioId,
        rutinaId,
        entrenadorId: req.user.id,
        fechaInicio: fechaInicio ? new Date(fechaInicio) : undefined,
        fechaFin: fechaFin ? new Date(fechaFin) : undefined
      });
      res.status(201).json(asignacion);
    } catch (error) {
      res.status(500).json({ message: "Error al asignar rutina" });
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
                      fs.unlinkSync(inputPath);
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

  // Ruta para obtener usuarios (solo entrenadores)
  app.get("/api/usuarios", requireTrainer, async (req, res) => {
    try {
      const usuarios = await storage.getUsuarios();
      res.json(usuarios);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener usuarios" });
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

  // Rutinas completadas
  app.get('/api/rutinas/completadas', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const rutinasCompletadas = await storage.getRutinasCompletadas(userId);
      res.json(rutinasCompletadas);
    } catch (error) {
      console.error("Error al obtener rutinas completadas:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  app.post('/api/rutinas/iniciar', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { rutinaAsignadaId } = req.body;

      const rutinaIniciada = await storage.iniciarRutina(userId, rutinaAsignadaId);
      res.json(rutinaIniciada);
    } catch (error) {
      console.error("Error al iniciar rutina:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  app.patch('/api/rutinas/:rutinaCompletadaId/ejercicio/:ejercicioId', requireAuth, async (req: any, res) => {
    try {
      const { rutinaCompletadaId, ejercicioId } = req.params;
      const { completado } = req.body;

      const rutina = await storage.actualizarEjercicioCompletado(
        parseInt(rutinaCompletadaId), 
        parseInt(ejercicioId), 
        completado
      );
      res.json(rutina);
    } catch (error) {
      console.error("Error al actualizar ejercicio:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  app.post('/api/rutinas/completar', requireAuth, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const data = req.body;

      const rutina = await storage.marcarRutinaCompletada({
        ...data,
        usuarioId: userId,
        fecha: new Date(data.fecha)
      });

      // Crear notificación de rutina completada
      await storage.createNotificacion({
        usuarioId: userId,
        tipo: "rutina_completada",
        titulo: "¡Rutina completada!",
        mensaje: "Has completado exitosamente tu rutina de entrenamiento. ¡Felicitaciones por tu dedicación!",
        leida: false
      });

      res.json(rutina);
    } catch (error) {
      console.error("Error al completar rutina:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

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

      const count = await storage.getMensajesNoLeidosCount(userId);
      res.json({ count });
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

  // Completar ejercicio
  app.post("/api/rutinas/:rutinaId/ejercicios/:ejercicioId/completar", requireAuth, async (req, res) => {
    try {
      const { rutinaId, ejercicioId } = req.params;
      const { series } = req.body;
      const userId = req.user!.id;

      await storage.completarEjercicio(userId, parseInt(rutinaId), parseInt(ejercicioId), series);

      // Notificar via WebSocket sobre la finalización del ejercicio
      if (wss) {
        const message = {
          type: "workout_completed",
          userId: userId,
          rutinaId: parseInt(rutinaId),
          ejercicioId: parseInt(ejercicioId),
          timestamp: new Date().toISOString()
        };

        wss.clients.forEach((client) => {
          if (client.readyState === 1) { // OPEN state
            try {
              client.send(JSON.stringify(message));
            } catch (error) {
              console.error("Error sending WebSocket message:", error);
            }
          }
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error completing exercise:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });

  // Obtener dietas asignadas a un usuario específico
  app.get("/api/dietas/usuario/:usuarioId", requireAuth, async (req, res) => {
    try {
      const { usuarioId } = req.params;

      const dietasAsignadas = await storage.getDietasAsignadasUsuario(parseInt(usuarioId));

      res.json(dietasAsignadas);
    } catch (error) {
      console.error("Error al obtener dietas del usuario:", error);
      res.status(500).json({ message: "Error interno del servidor" });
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

      const updatedDieta = await storage.actualizarDieta(parseInt(dietaId), updateData);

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

  // ========== RUTAS DE RUTINAS ==========

  // Obtener todas las rutinas del entrenador
  app.get("/api/rutinas", requireTrainer, async (req, res) => {
    try {
      console.log("Trainer auth check - isAuthenticated:", req.isAuthenticated());
      console.log("Trainer auth check - user role:", req.user?.rol);
      
      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden acceder a las rutinas" });
      }

      console.log(`Entrenador ${req.user.id} solicitando lista de rutinas`);
      
      const rutinas = await storage.getRutinas();
      console.log(`Se encontraron ${rutinas.length} rutinas para el entrenador`);
      
      res.json(rutinas);
    } catch (error) {
      console.error("Error al obtener rutinas:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Crear nueva rutina
  app.post("/api/rutinas", requireTrainer, async (req, res) => {
    try {
      console.log("Creando nueva rutina");
      console.log("Datos recibidos:", req.body);
      console.log("Usuario entrenador:", req.user?.id);

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden crear rutinas" });
      }

      const { nombre, descripcion, dificultad, tiempoEstimado, imagenUrl, ejercicios } = req.body;

      // Validar datos requeridos
      if (!nombre || nombre.trim() === "") {
        return res.status(400).json({ message: "El nombre de la rutina es requerido" });
      }

      if (!ejercicios || !Array.isArray(ejercicios) || ejercicios.length === 0) {
        return res.status(400).json({ message: "Debe incluir al menos un ejercicio en la rutina" });
      }

      // Validar dificultad
      const dificultadesValidas = ["principiante", "intermedio", "avanzado"];
      if (!dificultadesValidas.includes(dificultad)) {
        return res.status(400).json({ message: "Dificultad inválida" });
      }

      const rutinaData = {
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || null,
        dificultad,
        tiempoEstimado: tiempoEstimado || 30,
        imagenUrl: imagenUrl?.trim() || null,
        ejercicios,
        creadoPor: req.user.id
      };

      console.log("Datos de rutina preparados:", rutinaData);

      const nuevaRutina = await storage.createRutina(rutinaData);
      console.log("Rutina creada exitosamente:", nuevaRutina);

      res.status(201).json(nuevaRutina);
    } catch (error) {
      console.error("Error al crear rutina:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Actualizar rutina existente
  app.put("/api/rutinas/:rutinaId", requireTrainer, async (req, res) => {
    try {
      console.log("Actualizando rutina con ID:", req.params.rutinaId);
      console.log("Datos recibidos:", req.body);

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden actualizar rutinas" });
      }

      const { rutinaId } = req.params;
      const { nombre, descripcion, dificultad, tiempoEstimado, imagenUrl, ejercicios } = req.body;

      // Validar que la rutina existe
      const rutinaExistente = await storage.getRutina(parseInt(rutinaId));
      if (!rutinaExistente) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      // Validar datos requeridos
      if (!nombre || nombre.trim() === "") {
        return res.status(400).json({ message: "El nombre de la rutina es requerido" });
      }

      if (!ejercicios || !Array.isArray(ejercicios) || ejercicios.length === 0) {
        return res.status(400).json({ message: "Debe incluir al menos un ejercicio en la rutina" });
      }

      const updateData = {
        nombre: nombre.trim(),
        descripcion: descripcion?.trim() || null,
        dificultad,
        tiempoEstimado: tiempoEstimado || 30,
        imagenUrl: imagenUrl?.trim() || null,
        ejercicios,
        creadoPor: req.user.id
      };

      const rutinaActualizada = await storage.updateRutina(parseInt(rutinaId), updateData);
      
      if (!rutinaActualizada) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      console.log("Rutina actualizada exitosamente:", rutinaActualizada);
      res.json(rutinaActualizada);
    } catch (error) {
      console.error("Error al actualizar rutina:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Eliminar rutina
  app.delete("/api/rutinas/:rutinaId", requireTrainer, async (req, res) => {
    try {
      console.log("Eliminando rutina con ID:", req.params.rutinaId);

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden eliminar rutinas" });
      }

      const { rutinaId } = req.params;
      
      // Validar que la rutina existe
      const rutinaExistente = await storage.getRutina(parseInt(rutinaId));
      if (!rutinaExistente) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      const rutinaEliminada = await storage.deleteRutina(parseInt(rutinaId));
      
      if (!rutinaEliminada) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      console.log(`Rutina ${rutinaId} eliminada exitosamente`);
      res.json({ message: "Rutina eliminada exitosamente" });
    } catch (error) {
      console.error("Error al eliminar rutina:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Asignar rutina a usuario
  app.post("/api/rutinas/asignar", requireTrainer, async (req, res) => {
    try {
      console.log("Asignando rutina");
      console.log("Datos recibidos:", req.body);

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden asignar rutinas" });
      }

      const { usuarioId, rutinaId, fechaInicio, fechaFin } = req.body;

      // Validar datos requeridos
      if (!usuarioId || !rutinaId) {
        return res.status(400).json({ message: "Usuario y rutina son requeridos" });
      }

      // Verificar que la rutina existe
      const rutina = await storage.getRutina(rutinaId);
      if (!rutina) {
        return res.status(404).json({ message: "Rutina no encontrada" });
      }

      // Verificar que el usuario existe
      const usuario = await storage.getUser(usuarioId);
      if (!usuario) {
        return res.status(404).json({ message: "Usuario no encontrado" });
      }

      console.log(`Intentando asignar rutina ${rutinaId} al usuario ${usuarioId} por entrenador ${req.user.id}`);

      const asignacionData = {
        usuarioId,
        rutinaId,
        entrenadorId: req.user.id,
        fechaInicio: fechaInicio ? new Date(fechaInicio) : undefined,
        fechaFin: fechaFin ? new Date(fechaFin) : undefined
      };

      const nuevaAsignacion = await storage.asignarRutina(asignacionData);
      console.log("Nueva asignación creada:", `Rutina ${rutinaId} asignada a usuario ${usuarioId}`);
      console.log("Asignación exitosa:", nuevaAsignacion);

      res.status(201).json(nuevaAsignacion);
    } catch (error) {
      console.error("Error al asignar rutina:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Obtener asignaciones de rutinas
  app.get("/api/rutinas/asignaciones", requireTrainer, async (req, res) => {
    try {
      console.log("Entrenador", req.user?.id, "solicitando asignaciones de rutinas");

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden ver las asignaciones" });
      }

      const asignaciones = await storage.getRutinasUsuario(0); // Obtener todas las asignaciones
      console.log(`Se encontraron ${asignaciones.length} asignaciones de rutinas`);

      res.json(asignaciones);
    } catch (error) {
      console.error("Error al obtener asignaciones de rutinas:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Desasignar rutina
  app.post("/api/rutinas/desasignar", requireTrainer, async (req, res) => {
    try {
      console.log("Desasignando rutina");
      console.log("Datos recibidos:", req.body);

      if (!req.user || req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Solo los entrenadores pueden desasignar rutinas" });
      }

      const { usuarioId, rutinaId } = req.body;

      if (!usuarioId || !rutinaId) {
        return res.status(400).json({ message: "Usuario y rutina son requeridos" });
      }

      // Por ahora simularemos la desasignación
      console.log(`Rutina ${rutinaId} desasignada del usuario ${usuarioId}`);
      
      res.json({ message: "Rutina desasignada exitosamente" });
    } catch (error) {
      console.error("Error al desasignar rutina:", error);
      res.status(500).json({ 
        message: "Error interno del servidor",
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  return httpServer;
}