import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import dotenv from "dotenv";
import { obfuscateHtmlMiddleware, obfuscateJavaScript } from "./obfuscation";

// Load environment variables
dotenv.config();

const app = express();

// Enhanced health check endpoint for deployment monitoring
app.get("/health", async (req, res) => {
  try {
    const healthCheck = {
      status: "OK",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: process.version,
      host: "0.0.0.0:5000",
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
        external: Math.round(process.memoryUsage().external / 1024 / 1024 * 100) / 100
      },
      services: {
        database: !!process.env.DATABASE_URL,
        session: !!process.env.SESSION_SECRET,
        stripe: !!process.env.STRIPE_SECRET_KEY
      }
    };

    // Test database connectivity if available
    try {
      if (process.env.DATABASE_URL) {
        // Import db to test connection
        const { db } = await import("./db");
        await db.execute("SELECT 1");
        healthCheck.services.database = true;
      }
    } catch (dbError) {
      healthCheck.services.database = false;
      log(`⚠️ Database health check failed: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`);
    }

    res.status(200).json(healthCheck);
    
    // Log health check requests in development
    if (process.env.NODE_ENV === 'development') {
      log(`💓 Health check completed - Status: ${healthCheck.status}, Uptime: ${Math.round(healthCheck.uptime)}s`);
    }
  } catch (error) {
    const errorResponse = {
      status: "ERROR",
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Health check failed',
      uptime: process.uptime()
    };
    
    log(`❌ Health check failed: ${errorResponse.error}`);
    res.status(500).json(errorResponse);
  }
});

// Deployment readiness check endpoint
app.get("/ready", (req, res) => {
  const requiredEnvVars = ['SESSION_SECRET'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    res.status(503).json({ 
      ready: false, 
      missing_variables: missingVars,
      timestamp: new Date().toISOString()
    });
    return;
  }
  
  res.status(200).json({ 
    ready: true, 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Security middleware - Remove Replit headers and hide metadata
app.use((req, res, next) => {
  // Remover headers de Replit que podrían revelar la plataforma
  res.removeHeader('X-Replit');
  res.removeHeader('X-Replit-User');
  res.removeHeader('X-Powered-By');
  
  // Agregar headers de seguridad
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  
  // Ocultar información del servidor
  res.setHeader('Server', 'Application');
  
  // Interceptar respuestas HTML y JS para ofuscación
  const originalSend = res.send;
  res.send = function(data: any) {
    const contentType = res.getHeader('content-type') as string || '';
    
    if (typeof data === 'string') {
      if (contentType.includes('text/html')) {
        data = obfuscateHtmlMiddleware(res, data);
      } else if (contentType.includes('application/javascript') || contentType.includes('text/javascript')) {
        data = obfuscateJavaScript(data);
      }
    }
    
    return originalSend.call(this, data);
  };
  
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Validate critical environment variables
    log("🔧 Validating environment configuration...");
    
    const requiredEnvVars = ['SESSION_SECRET'];
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      log(`❌ Missing required environment variables: ${missingVars.join(', ')}`);
      process.exit(1);
    }
    
    log("✅ Environment validation passed");

    // Initialize server routes with error handling
    log("🚀 Initializing server routes...");
    const server = await registerRoutes(app);
    log("✅ Server routes initialized successfully");

    // Global error handler
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      
      log(`❌ Server error: ${status} - ${message}`);
      log(`Error stack: ${err.stack || 'No stack trace available'}`);

      res.status(status).json({ 
        message,
        timestamp: new Date().toISOString(),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
      });
    });

    // Setup development/production environment
    log("🔧 Setting up application environment...");
    if (app.get("env") === "development") {
      log("📦 Setting up development environment with Vite...");
      await setupVite(app, server);
      log("✅ Development environment ready");
    } else {
      log("📦 Setting up production environment...");
      serveStatic(app);
      log("✅ Production environment ready");
    }

    // Start server with enhanced error handling
    const port = 5000;
    const host = "0.0.0.0";
    
    log(`🚀 Starting server on ${host}:${port}...`);
    
    server.listen(port, host, () => {
      log(`🎉 Server successfully started!`);
      log(`🌐 Server URL: http://${host}:${port}`);
      log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      log(`🔐 Session secret configured: ${!!process.env.SESSION_SECRET}`);
      log(`💳 Stripe configured: ${!!process.env.STRIPE_SECRET_KEY}`);
      log(`🗄️ Database configured: ${!!process.env.DATABASE_URL}`);
      log(`⚡ Server ready to accept connections`);
    });

    // Handle server errors
    server.on('error', (error: any) => {
      log(`❌ Server error occurred: ${error.message}`);
      if (error.code === 'EADDRINUSE') {
        log(`❌ Port ${port} is already in use. Please free the port and restart.`);
      } else if (error.code === 'EACCES') {
        log(`❌ Permission denied to bind to port ${port}. Try running with elevated privileges.`);
      }
      log(`Error details: ${error.stack || 'No additional details'}`);
      process.exit(1);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      log(`❌ Uncaught exception: ${error.message}`);
      log(`Stack trace: ${error.stack}`);
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      log(`❌ Unhandled promise rejection at: ${promise}`);
      log(`Reason: ${reason}`);
      process.exit(1);
    });

    // Graceful shutdown handling
    process.on('SIGTERM', () => {
      log('🛑 SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        log('✅ Server closed. Process terminating.');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      log('🛑 SIGINT received. Shutting down gracefully...');
      server.close(() => {
        log('✅ Server closed. Process terminating.');
        process.exit(0);
      });
    });

  } catch (error) {
    log(`❌ Failed to start server: ${error instanceof Error ? error.message : 'Unknown error'}`);
    log(`Error details: ${error instanceof Error ? error.stack : 'No stack trace available'}`);
    process.exit(1);
  }
})();
