import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { insertUserSchema, User as SelectUser, InsertUser } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: SelectUser | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<SelectUser, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<SelectUser, Error, InsertUser>;
};

type LoginData = Pick<InsertUser, "email" | "password">;

export const AuthContext = createContext<AuthContextType | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const {
    data: user,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/user"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/user", {
          credentials: "include",
        });
        if (!res.ok) {
          if (res.status === 401) {
            return null;
          }
          throw new Error(`Error fetching user: ${res.status}`);
        }
        return res.json();
      } catch (error) {
        if (error instanceof TypeError && error.message === "Failed to fetch") {
          console.warn("Network error fetching user, returning null");
          return null;
        }
        throw error;
      }
    },
    retry: (failureCount, error) => {
      // Solo reintentar para errores de red
      if (error instanceof TypeError && error.message === "Failed to fetch") {
        return failureCount < 2;
      }
      return false;
    },
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000,
    onError: (error) => {
      console.error("Auth error:", error);
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      try {
        console.log("Attempting login with credentials:", { email: credentials.email });
        
        const res = await fetch("/api/login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(credentials),
        });

        console.log("Login response status:", res.status);
        
        if (!res.ok) {
          const errorText = await res.text();
          console.error("Login failed:", errorText);
          throw new Error(errorText || "Error de autenticación");
        }
        
        const userData = await res.json();
        console.log("Login successful:", userData);
        return userData;
      } catch (error) {
        console.error("Login error:", error);
        throw error;
      }
    },
    onSuccess: (user: SelectUser) => {
      console.log("Setting user data in query cache:", user);
      queryClient.setQueryData(["/api/user"], user);
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
    onError: (error: Error) => {
      console.error("Login mutation error:", error);
      toast({
        title: "Error de inicio de sesión",
        description: error.message || "No se pudo iniciar sesión",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (credentials: InsertUser) => {
      const res = await apiRequest("POST", "/api/register", credentials);
      return await res.json();
    },
    onSuccess: (user: SelectUser) => {
      queryClient.setQueryData(["/api/user"], user);
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      console.log("Starting logout process...");
      await apiRequest("POST", "/api/logout");
    },
    onSuccess: () => {
      console.log("Logout successful - clearing all client data");
      
      // Limpiar todos los datos del usuario en el caché
      queryClient.setQueryData(["/api/user"], null);
      
      // Invalidar y limpiar todo el caché de queries
      queryClient.clear();
      
      // Limpiar localStorage si hay datos almacenados
      try {
        localStorage.removeItem('onboarding-completed');
        localStorage.removeItem('auth-token');
        // Limpiar cualquier otro dato de sesión local
      } catch (error) {
        console.warn("Error clearing localStorage:", error);
      }
      
      console.log("Client cleanup complete - user will be redirected");
    },
    onError: (error: Error) => {
      console.error("Logout error:", error);
      toast({
        title: "Error al cerrar sesión",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}