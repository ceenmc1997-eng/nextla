import express, { type Request, Response, NextFunction } from "express";
import { createServer } from "http";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Rutas básicas para testing
app.get("/api/user", (req, res) => {
  res.json({ id: 1, nombre: "Usuario Test", email: "test@test.com", rol: "usuario" });
});

app.post("/api/login", (req, res) => {
  res.json({ id: 1, nombre: "Usuario Test", email: "test@test.com", rol: "usuario" });
});

app.post("/api/logout", (req, res) => {
  res.json({ message: "Sesión cerrada" });
});

app.post("/api/register", (req, res) => {
  res.json({ id: 1, nombre: "Usuario Test", email: "test@test.com", rol: "usuario" });
});

const httpServer = createServer(app);

(async () => {
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
  });

  if (app.get("env") === "development") {
    await setupVite(app, httpServer);
  } else {
    serveStatic(app);
  }

  const port = 5000;
  httpServer.listen(port, "0.0.0.0", () => {
    log(`serving on port ${port}`);
  });
})();