import { Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@shared/schema";

interface MobileHeaderProps {
  user: User;
}

// Función para obtener el saludo según la hora del día
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return "Buenos días";
  if (hour >= 12 && hour < 19) return "Buenas tardes";
  return "Buenas noches";
};

// Función para obtener el primer nombre
const getFirstName = (fullName: string) => {
  return fullName.split(' ')[0];
};

export default function MobileHeader({ user }: MobileHeaderProps) {
  const { logoutMutation } = useAuth();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      // La redirección se maneja automáticamente en el AuthContext
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  return (
    <header className="bg-white sticky top-0 z-40 border-b border-gray-100 shadow-sm">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center space-x-4">
          <Avatar className="h-12 w-12 border-2 border-blue-100">
            <AvatarFallback className="bg-blue-500 text-white text-lg font-semibold">
              {user.nombre.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Hola, {getFirstName(user.nombre)}!</h1>
            <p className="text-sm text-gray-500">
              {getGreeting()}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Button 
            variant="ghost" 
            className="relative h-10 w-10 rounded-full bg-red-50 hover:bg-red-100 transition-colors"
            onClick={handleLogout}
            title="Cerrar sesión"
            disabled={logoutMutation.isPending}
          >
            <Power className="w-5 h-5 text-red-600" />
          </Button>
        </div>
      </div>
    </header>
  );
}