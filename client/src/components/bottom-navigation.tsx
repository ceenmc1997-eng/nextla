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
    <nav className="fixed bottom-0 left-0 right-0 bg-black mobile-safe-area z-40">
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
                    ? "text-white" 
                    : "text-gray-400 hover:text-gray-300"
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
          <div className="relative">
            {/* Animated RGB effect ring - Alexa style */}
            <div className="absolute inset-0 rounded-full p-0.5 shadow-2xl animate-spin-slow">
              <div className="bg-gradient-to-r from-pink-500 via-purple-500 via-blue-500 via-cyan-500 to-pink-500 rounded-full w-full h-full">
                <div className="bg-white rounded-full w-full h-full m-0.5"></div>
              </div>
            </div>
            {/* Static white ring with content */}
            <div className="relative bg-white rounded-full p-2.5 shadow-2xl">
              <button
                onClick={() => setLocation("/user/assignments")}
                className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-full w-12 h-12 flex items-center justify-center transition-all duration-200 hover:scale-105"
              >
                <Plus className="w-6 h-6 text-white stroke-[2.5]" />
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
                    ? "text-white" 
                    : "text-gray-400 hover:text-gray-300"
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