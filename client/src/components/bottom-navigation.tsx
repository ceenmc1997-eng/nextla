import { Home, Calendar, TrendingUp, LogOut, Plus } from "lucide-react";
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
      await logoutMutation.mutateAsync();
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const leftNavItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Calendar, label: "Journal", path: "/user/progress" }
  ];

  const rightNavItems = [
    { icon: TrendingUp, label: "Browse", path: "/user/progress" },
    { icon: LogOut, label: "Profile", path: null, action: handleLogout }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 mobile-safe-area z-40">
      <div className="relative flex items-center justify-between px-6 py-3">
        {/* Left side navigation items */}
        <div className="flex items-center space-x-8">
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
                  "flex flex-col items-center space-y-1 transition-all duration-200",
                  isActive 
                    ? "text-white" 
                    : "text-gray-400 hover:text-gray-300"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Center button - elevated and professional */}
        <div className="absolute left-1/2 transform -translate-x-1/2 -translate-y-8">
          <div className="relative">
            {/* Outer glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-400 to-purple-600 rounded-full blur-md opacity-60 scale-110"></div>
            
            {/* Main button */}
            <button
              onClick={() => setLocation("/user/assignments")}
              className="relative bg-gradient-to-br from-purple-500 via-purple-600 to-purple-700 rounded-full p-5 shadow-2xl hover:shadow-purple-500/30 transition-all duration-300 transform hover:scale-105 hover:-translate-y-1 group"
            >
              {/* Inner highlight */}
              <div className="absolute inset-1 bg-gradient-to-br from-white/20 to-transparent rounded-full opacity-80"></div>
              
              {/* Icon with subtle animation */}
              <Plus className="relative w-7 h-7 text-white group-hover:rotate-90 transition-transform duration-300" />
              
              {/* Ripple effect on hover */}
              <div className="absolute inset-0 rounded-full bg-white/10 scale-0 group-hover:scale-110 transition-transform duration-300"></div>
            </button>
            
            {/* Bottom shadow for depth */}
            <div className="absolute top-6 left-2 right-2 h-3 bg-black/10 rounded-full blur-sm"></div>
          </div>
        </div>

        {/* Right side navigation items */}
        <div className="flex items-center space-x-8">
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
                  "flex flex-col items-center space-y-1 transition-all duration-200",
                  isActive 
                    ? "text-white" 
                    : "text-gray-400 hover:text-gray-300"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}