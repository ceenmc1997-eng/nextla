import { type User, type InsertUser } from "@shared/schema";
import session from "express-session";
import { Store } from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  sessionStore: Store;
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: Partial<User>): Promise<User>;
}

export class MemStorage implements IStorage {
  sessionStore: Store;
  private users: Map<number, User>;
  private currentUserId: number = 1;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    });
    
    this.users = new Map();
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    const testUser: User = {
      id: 1,
      email: "usuario@test.com",
      password: "63f8c5bfe3e2eaef40b9a3a8b9c21c6efbc7b8f7d7e8cdf3a98c3e8b7f2a9c6e.5a7b8c9d2e3f4a5b",
      nombre: "Usuario Test",
      rol: "usuario",
      planMembresia: "basico",
      telefono: null,
      createdAt: new Date(),
      edad: null,
      peso: null,
      altura: null,
      objetivo: null,
      experiencia: null,
      lesiones: null,
      nivelActividad: null,
      entrenamientosPorSemana: null,
      registroCompleto: true
    };

    this.users.set(1, testUser);
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const users = Array.from(this.users.values());
    return users.find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user: User = { 
      ...insertUser,
      id: this.currentUserId++,
      rol: insertUser.rol || "usuario",
      planMembresia: insertUser.planMembresia || "basico",
      createdAt: new Date(),
      nivelActividad: null,
      entrenamientosPorSemana: null,
      registroCompleto: false
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: number, data: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) {
      throw new Error("Usuario no encontrado");
    }
    const updatedUser = { ...user, ...data };
    this.users.set(id, updatedUser);
    return updatedUser;
  }
}

export const storage = new MemStorage();