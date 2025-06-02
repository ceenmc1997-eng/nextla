import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";

export function RoleRedirect() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      console.log("RoleRedirect - Usuario detectado:", { 
        id: user.id, 
        email: user.email, 
        rol: user.rol, 
        registroCompleto: user.registroCompleto 
      });

      try {
        if (!user.registroCompleto) {
          console.log("Redirigiendo a complete-registration");
          setLocation("/complete-registration");
        } else if (user.rol === "entrenador") {
          console.log("Redirigiendo a dashboard de entrenador");
          setLocation("/trainer");
        } else {
          console.log("Redirigiendo a dashboard de usuario");
          setLocation("/user/dashboard");
        }
      } catch (error) {
        console.error("Error en redirección:", error);
        // En caso de error, redirigir a auth
        setLocation("/auth");
      }
    } else if (!isLoading && !user) {
      console.log("No hay usuario, redirigiendo a auth");
      setLocation("/auth");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirigiendo...</p>
      </div>
    </div>
  );
}