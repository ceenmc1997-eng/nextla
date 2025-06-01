import type { Express } from "express";
import { createServer, type Server } from "http";
import passport from "passport";
import { setupAuth } from "./auth";
import { storage } from "./storage-simple";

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

  // Ruta para obtener usuario actual
  app.get("/api/user", (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(401).json({ message: "No autorizado" });
    }
  });

  // Middleware para verificar autenticación
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "No autorizado" });
    }
    next();
  };

  // Ruta para completar registro extendido
  app.put("/api/user/complete-registration", requireAuth, async (req, res) => {
    try {
      const userData = {
        ...req.body,
        registroCompleto: true
      };
      const updatedUser = await storage.updateUser(req.user!.id, userData);
      res.json(updatedUser);
    } catch (error) {
      res.status(500).json({ message: "Error al completar registro" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}