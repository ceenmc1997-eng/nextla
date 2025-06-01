import { Bell, LogOut, User as UserIcon, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@shared/schema";

interface MobileHeaderProps {
  user: User;
}

// Función para obtener el saludo según la hora del día
const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 18) return "Buenas tardes";
  return "Buenas noches";
};

// Función para obtener el primer nombre
const getFirstName = (fullName: string) => {
  return fullName.split(' ')[0];
};

export default function MobileHeader({ user }: MobileHeaderProps) {
  const { logoutMutation } = useAuth();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <header className="bg-gray-900/95 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-50 shadow-sm mb-2">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center space-x-4">
          <Avatar className="h-12 w-12 border-2 border-yellow-500">
            <AvatarImage 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.nombre}`} 
              alt={user.nombre} 
            />
            <AvatarFallback className="bg-gray-800 text-white text-lg font-semibold">
              {user.nombre.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold text-white">Hi, {getFirstName(user.nombre)}!</h1>
            <p className="text-sm text-gray-400">
              Ready for a delicious day?
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            className="relative h-10 w-10 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300"
          >
            <Bell className="w-5 h-5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-xl bg-gray-800 hover:bg-gray-700">
                <Settings className="w-5 h-5 text-gray-300" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-gray-800 border-gray-700" align="end" forceMount>
              <div className="flex items-center justify-start gap-2 p-3">
                <div className="flex flex-col space-y-1 leading-none">
                  <p className="font-medium text-white">{user.nombre}</p>
                  <p className="w-[200px] truncate text-sm text-gray-400">
                    {user.email}
                  </p>
                  <Badge variant="outline" className="w-fit text-xs border-yellow-500 text-yellow-500">
                    Plan {user.planMembresia || 'Gratuito'}
                  </Badge>
                </div>
              </div>
              <DropdownMenuSeparator className="bg-gray-700" />
              <DropdownMenuItem className="cursor-pointer text-gray-300 hover:bg-gray-700 focus:bg-gray-700">
                <UserIcon className="mr-2 h-4 w-4" />
                <span>Perfil</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer text-gray-300 hover:bg-gray-700 focus:bg-gray-700">
                <Settings className="mr-2 h-4 w-4" />
                <span>Configuración</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-gray-700" />
              <DropdownMenuItem 
                className="cursor-pointer text-red-400 hover:bg-gray-700 focus:bg-gray-700 focus:text-red-400"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}