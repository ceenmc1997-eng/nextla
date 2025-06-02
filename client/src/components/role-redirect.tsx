import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

export function RoleRedirect() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }

    if (!user.registroCompleto) {
      setLocation("/complete-registration");
      return;
    }

    // Redireccionar según el rol
    if (user.rol === "entrenador") {
      setLocation("/trainer");
    } else {
      setLocation("/user/dashboard");
    }
  }, [user, setLocation]);

  // Mostrar loading mientras se verifica la autenticación
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  return null;
}

export default RoleRedirect;