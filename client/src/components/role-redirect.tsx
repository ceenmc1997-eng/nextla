import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Loader2 } from "lucide-react";

export default function RoleRedirect() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  // Si el usuario no ha completado el registro
  if (!user.registroCompleto) {
    return <Redirect to="/complete-registration" />;
  }

  // Redirección basada en rol - forzar usuario normal si no es entrenador específico
  if (user.rol === "entrenador" && user.email === "entrenador@nextlevelfitness.com") {
    return <Redirect to="/trainer" />;
  } else {
    // Todos los demás usuarios van al dashboard de usuario
    return <Redirect to="/user/dashboard" />;
  }
}