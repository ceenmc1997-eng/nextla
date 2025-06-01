import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import passport from "passport";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertEjercicioSchema, insertRutinaSchema, insertDietaSchema, insertProgresoSchema, insertMensajeSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Configurar autenticación
  setupAuth(app);

  // Rutas de autenticación
  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Error del servidor" });
      }
      if (!user) {
        return res.status(400).json({ message: info?.message || "Credenciales inválidas" });
      }
      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Error al iniciar sesión" });
        }
        return res.json(user);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Error al cerrar sesión" });
      }
      res.json({ message: "Sesión cerrada correctamente" });
    });
  });

  app.post("/api/register", async (req, res) => {
    try {
      const userData = req.body;
      // Verificar si el email ya existe
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: "El email ya está registrado" });
      }
      
      const newUser = await storage.createUser(userData);
      req.logIn(newUser, (err) => {
        if (err) {
          return res.status(500).json({ message: "Error al iniciar sesión después del registro" });
        }
        return res.json(newUser);
      });
    } catch (error) {
      res.status(500).json({ message: "Error al crear usuario" });
    }
  });

  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  const requireTrainer = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated() || req.user.rol !== "entrenador") {
      return res.status(403).json({ message: "Acceso denegado. Se requiere rol de entrenador" });
    }
    next();
  };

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

  app.post("/api/dietas", requireTrainer, async (req, res) => {
    try {
      const dietaData = insertDietaSchema.parse({
        ...req.body,
        creadoPor: req.user.id
      });
      const dieta = await storage.createDieta(dietaData);
      res.status(201).json(dieta);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al crear dieta" });
      }
    }
  });

  app.post("/api/dietas/asignar", requireTrainer, async (req, res) => {
    try {
      const { usuarioId, dietaId, fechaInicio, fechaFin } = req.body;
      const asignacion = await storage.asignarDieta({
        usuarioId,
        dietaId,
        entrenadorId: req.user.id,
        fechaInicio: fechaInicio ? new Date(fechaInicio) : undefined,
        fechaFin: fechaFin ? new Date(fechaFin) : undefined
      });
      res.status(201).json(asignacion);
    } catch (error) {
      res.status(500).json({ message: "Error al asignar dieta" });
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
  app.get("/api/mensajes/:conversacionId", requireAuth, async (req, res) => {
    try {
      const conversacionId = req.params.conversacionId;
      const [usuarioId, entrenadorId] = conversacionId.split("-").map(Number);
      
      if (req.user.id !== usuarioId && req.user.id !== entrenadorId) {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      
      const mensajes = await storage.getMensajes(conversacionId);
      res.json(mensajes);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener mensajes" });
    }
  });

  app.post("/api/mensajes", requireAuth, async (req, res) => {
    try {
      const mensajeData = insertMensajeSchema.parse({
        ...req.body,
        remitenteId: req.user.id
      });
      const mensaje = await storage.createMensaje(mensajeData);
      res.status(201).json(mensaje);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Datos inválidos", errors: error.errors });
      } else {
        res.status(500).json({ message: "Error al enviar mensaje" });
      }
    }
  });

  // Ruta para obtener usuario actual
  app.get("/api/user", (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json({ message: "No autorizado" });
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

  // Ruta simplificada para estadísticas del dashboard (sin userId en params)
  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const { userId } = req.query;
      const userIdNum = userId ? parseInt(userId as string) : req.user.id;
      
      if (req.user.id !== userIdNum && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const stats = await storage.getDashboardStats(userIdNum);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener estadísticas" });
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

  // Ruta simplificada para calendario
  app.get("/api/calendario", requireAuth, async (req, res) => {
    try {
      const { userId, fecha } = req.query;
      const userIdNum = userId ? parseInt(userId as string) : req.user.id;
      
      if (req.user.id !== userIdNum && req.user.rol !== "entrenador") {
        return res.status(403).json({ message: "Acceso denegado" });
      }
      const eventos = await storage.getEventosCalendario(userIdNum, fecha as string);
      res.json(eventos);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener eventos del calendario" });
    }
  });

  const httpServer = createServer(app);

  // Configurar WebSocket para chat en tiempo real
  const wss = new WebSocketServer({ 
    server: httpServer, 
    path: "/ws",
    verifyClient: () => true // Permitir todas las conexiones por ahora
  });
  
  const clients = new Map<number, WebSocket>();

  wss.on("connection", (ws, req) => {
    let userId: number | null = null;
    console.log('Nueva conexión WebSocket establecida');

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === "authenticate") {
          userId = message.userId;
          if (userId) {
            clients.set(userId, ws);
            console.log(`Usuario ${userId} conectado al chat`);
            // Confirmar autenticación
            ws.send(JSON.stringify({
              type: "authenticated",
              userId: userId
            }));
          }
        }
        
        if (message.type === "chat_message" && userId) {
          // Guardar mensaje en base de datos
          const mensajeData = {
            conversacionId: message.conversacionId,
            remitenteId: userId,
            destinatarioId: message.destinatarioId,
            mensaje: message.mensaje
          };
          
          const nuevoMensaje = await storage.createMensaje(mensajeData);
          
          // Enviar mensaje al destinatario si está conectado
          const destinatarioWs = clients.get(message.destinatarioId);
          if (destinatarioWs && destinatarioWs.readyState === WebSocket.OPEN) {
            destinatarioWs.send(JSON.stringify({
              type: "new_message",
              mensaje: nuevoMensaje
            }));
          }
          
          // Confirmar envío al remitente
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: "message_sent",
              mensaje: nuevoMensaje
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
        console.log(`Usuario ${userId} desconectado del chat`);
      }
    });
  });

  return httpServer;
}
