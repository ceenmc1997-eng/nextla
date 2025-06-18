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
      <div className="relative flex items-center justify-between px-8 py-2">
        {/* Left side navigation items */}
        <div className="flex items-center space-x-12">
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
                  "flex flex-col items-center space-y-1 transition-all duration-200 p-2",
                  isActive 
                    ? "text-white" 
                    : "text-gray-500"
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-normal">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Center button - exactly like reference */}
        <div className="absolute left-1/2 transform -translate-x-1/2 -translate-y-4">
          <button
            onClick={() => setLocation("/user/assignments")}
            className="bg-purple-500 rounded-full p-4 shadow-lg transition-all duration-200 hover:bg-purple-600"
          >
            <Plus className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Right side navigation items */}
        <div className="flex items-center space-x-12">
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
                  "flex flex-col items-center space-y-1 transition-all duration-200 p-2",
                  isActive 
                    ? "text-white" 
                    : "text-gray-500"
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-xs font-normal">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}