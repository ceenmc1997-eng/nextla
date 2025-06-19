
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function RoleRedirect() {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      setLocation("/onboarding");
      return;
    }

    if (!user.registroCompleto) {
      setLocation("/complete-registration");
      return;
    }

    // Redirigir según el rol
    if (user.rol === "usuario") {
      setLocation("/user/dashboard");
    } else if (user.rol === "entrenador") {
      setLocation("/trainer");
    } else {
      setLocation("/auth");
    }
  }, [user, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return null;
}
