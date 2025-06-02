import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect } from "react";
import TrainerIntercomChat from "@/components/trainer-intercom-chat";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

export default function TrainerChat() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  // Verificar autenticación y rol
  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }
    
    if (user.rol !== "entrenador") {
      setLocation("/coach"); // Redirigir a la página de chat normal para usuarios
      return;
    }
  }, [user, setLocation]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (user.rol !== "entrenador") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Acceso denegado. Solo entrenadores pueden acceder a esta página.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Chat del Entrenador</h2>
          <p className="text-gray-600 mb-8">
            Usa el widget flotante de chat para gestionar todas tus conversaciones con los usuarios
          </p>
        </div>
      </div>
      <TrainerIntercomChat />
      <TrainerBottomNavigation currentPath="/trainer-chat" />
    </div>
  );
}