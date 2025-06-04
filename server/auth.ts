import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  console.log('=== PASSWORD COMPARISON DEBUG ===');
  console.log('Supplied password:', supplied);
  console.log('Stored hash:', stored);
  
  if (!stored || !stored.includes('.')) {
    console.log('Invalid stored password format');
    return false;
  }
  
  const [hashed, salt] = stored.split(".");
  console.log('Extracted hash:', hashed);
  console.log('Extracted salt:', salt);
  
  if (!hashed || !salt) {
    console.log('Missing hash or salt');
    return false;
  }
  
  try {
    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
    console.log('Generated hash from supplied password:', suppliedBuf.toString("hex"));
    const match = timingSafeEqual(hashedBuf, suppliedBuf);
    console.log('Password comparison result:', match);
    console.log('=== END PASSWORD DEBUG ===');
    return match;
  } catch (error) {
    console.error('Error comparing passwords:', error);
    return false;
  }
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "default-secret-key-for-development",
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: false, // Solo true en HTTPS
      httpOnly: false, // Cambiar a false para desarrollo
      maxAge: 24 * 60 * 60 * 1000, // 24 horas
      sameSite: 'lax' // Permitir cookies en solicitudes del mismo sitio
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy({ usernameField: 'email' }, async (email, password, done) => {
      console.log('=== LOGIN ATTEMPT ===');
      console.log('Email:', email);
      console.log('Password:', password);
      
      const user = await storage.getUserByEmail(email);
      console.log('User found:', user ? 'Yes' : 'No');
      
      if (user) {
        console.log('User ID:', user.id);
        console.log('User role:', user.rol);
        console.log('Stored password hash:', user.password);
        
        const passwordMatch = await comparePasswords(password, user.password);
        console.log('Final password match result:', passwordMatch);
        
        if (passwordMatch) {
          console.log('Authentication successful for user:', user.email);
          return done(null, user);
        } else {
          console.log('Authentication failed - password mismatch');
          return done(null, false);
        }
      } else {
        console.log('Authentication failed - user not found');
        return done(null, false);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    const user = await storage.getUser(id);
    done(null, user);
  });

  app.post("/api/register", async (req, res, next) => {
    const existingUser = await storage.getUserByEmail(req.body.email);
    if (existingUser) {
      return res.status(400).send("El email ya está registrado");
    }

    const user = await storage.createUser({
      ...req.body,
      password: await hashPassword(req.body.password),
    });

    req.login(user, (err) => {
      if (err) return next(err);
      res.status(201).json(user);
    });
  });

  app.post("/api/login", passport.authenticate("local"), async (req, res) => {
    // Crear notificación de bienvenida al iniciar sesión
    if (req.user) {
      const now = new Date();
      const hour = now.getHours();
      let greeting = "Buenos días";
      if (hour >= 12 && hour < 18) greeting = "Buenas tardes";
      else if (hour >= 18) greeting = "Buenas noches";

      await storage.createNotificacion({
        usuarioId: (req.user as any).id,
        tipo: "bienvenida",
        titulo: `${greeting}, ${(req.user as any).nombre.split(' ')[0]}!`,
        mensaje: "¡Bienvenido de vuelta! Revisa tus rutinas y mantén tu progreso activo.",
        leida: false
      });
    }
    
    res.status(200).json(req.user);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });
}
