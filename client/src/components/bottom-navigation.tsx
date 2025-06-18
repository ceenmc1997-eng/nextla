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

  const navItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Calendar, label: "Journal", path: "/user/progress" },
    { icon: TrendingUp, label: "Browse", path: "/user/progress" },
    { icon: LogOut, label: "Profile", path: null, action: handleLogout }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 px-6 py-3 mobile-safe-area z-40">
      <div className="flex items-center justify-between">
        {navItems.map(({ icon: Icon, label, path, action }, index) => {
          const isActive = currentPath === path;
          const isCenter = index === 2; // Center button for assignments
          
          if (isCenter) {
            return (
              <button
                key={label}
                onClick={() => setLocation("/user/assignments")}
                className="relative bg-purple-500 rounded-full p-4 shadow-lg hover:bg-purple-600 transition-colors"
              >
                <Plus className="w-6 h-6 text-white" />
              </button>
            );
          }
          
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
                "flex flex-col items-center space-y-1 py-2 px-3 transition-all duration-200 min-w-[50px]",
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
    </nav>
  );
}