import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useOnboarding } from "@/hooks/use-onboarding";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const { user, logoutMutation } = useAuth();
  const { hasSeenOnboarding } = useOnboarding();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Si hay un usuario autenticado, cerrar sesión automáticamente
    if (user) {
      console.log("404 Error: Cerrando sesión automáticamente por URL incorrecta");
      logoutMutation.mutate();
    }

    // Redirigir después de un breve delay
    const timeoutId = setTimeout(() => {
      if (hasSeenOnboarding) {
        setLocation("/auth");
      } else {
        setLocation("/onboarding");
      }
    }, 2000);

    return () => clearTimeout(timeoutId);
  }, [user, logoutMutation, hasSeenOnboarding, setLocation]);

  const handleManualRedirect = () => {
    if (hasSeenOnboarding) {
      setLocation("/auth");
    } else {
      setLocation("/onboarding");
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900">
      <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85" />
      
      <Card className="relative z-10 w-full max-w-md mx-4 bg-black/90 border-pink-500/40 backdrop-blur-md">
        <CardContent className="pt-6 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 rounded-full bg-red-500/20 border border-red-500/40">
              <AlertCircle className="h-8 w-8 text-red-400" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-white mb-2">Página No Encontrada</h1>
          
          <p className="text-gray-300 mb-6">
            La página que buscas no existe. {user ? "Cerrando sesión" : "Redirigiendo"} automáticamente...
          </p>

          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleManualRedirect}
              className="w-full bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white"
            >
              <Home className="w-4 h-4 mr-2" />
              Ir al Inicio
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
