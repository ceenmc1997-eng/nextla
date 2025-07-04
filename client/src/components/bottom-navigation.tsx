import { Home, Calendar, TrendingUp, Power, Plus, Users, Apple, BarChart3, Settings, Dumbbell } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

interface BottomNavigationProps {
  currentPath: string;
}

export default function BottomNavigation({ currentPath }: BottomNavigationProps) {
  const [, setLocation] = useLocation();
  const { logoutMutation } = useAuth();

  const handleLogout = async () => {
    try {
      console.log('Iniciando logout...');
      await logoutMutation.mutateAsync();
      console.log('Logout completado');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      // Redireccionar manualmente en caso de error
      window.location.href = '/onboarding';
    }
  };

  const leftNavItems = [
    { icon: Home, label: "Inicio", path: "/", action: null },
    { icon: Apple, label: "Dietas", path: "/user/assignments", action: null }
  ];

  const rightNavItems = [
    { icon: BarChart3, label: "Progreso", path: "/user/progress", action: null },
    { icon: Power, label: "Salir", path: null, action: handleLogout }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 mobile-safe-area z-40">
      <div className="relative flex items-center justify-center px-6 py-4">
        {/* Left side navigation items */}
        <div className="absolute left-6 flex items-center space-x-8">
          {leftNavItems.map(({ icon: Icon, label, path, action }) => {
            const isActive = currentPath === path;
            return (
              <button
                key={label}
                onClick={() => {
                  if (action) {
                    action();
                  } else if (path) {
                    setLocation(path);
                  }
                }}
                className={cn(
                  "flex flex-col items-center space-y-1 transition-colors duration-200 min-w-[60px]",
                  isActive 
                    ? "text-purple-600" 
                    : "text-gray-500 hover:text-gray-700"
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Center button - exactly like reference image */}
        <div className="flex items-center justify-center -mt-3">
          <div className="relative w-16 h-16">
            {/* Animated RGB effect ring - Alexa style */}
            <div className="absolute inset-0 rounded-full animate-spin-slow bg-gradient-to-r from-pink-500 via-purple-500 via-blue-500 via-cyan-500 to-pink-500 p-0.5 shadow-2xl">
              <div className="w-full h-full rounded-full bg-white"></div>
            </div>
            {/* Purple button content */}
            <div className="absolute inset-2 flex items-center justify-center">
              <button
                onClick={() => setLocation("/user/assignments")}
                className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-full w-12 h-12 flex items-center justify-center transition-all duration-200 hover:scale-105"
              >
                <Dumbbell className="w-6 h-6 text-white stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>

        {/* Right side navigation items */}
        <div className="absolute right-6 flex items-center space-x-8">
          {rightNavItems.map(({ icon: Icon, label, path, action }) => {
            const isActive = currentPath === path;
            return (
              <button
                key={label}
                onClick={() => {
                  if (action) {
                    action();
                  } else if (path) {
                    setLocation(path);
                  }
                }}
                className={cn(
                  "flex flex-col items-center space-y-1 transition-colors duration-200 min-w-[60px]",
                  isActive 
                    ? "text-purple-600" 
                    : "text-gray-500 hover:text-gray-700"
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}