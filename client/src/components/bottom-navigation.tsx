import { Home, Dumbbell, Apple, TrendingUp, User, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ChatNotificationBadge } from "@/components/chat-notification-badge";

interface BottomNavigationProps {
  currentPath: string;
}

export default function BottomNavigation({ currentPath }: BottomNavigationProps) {
  const [, setLocation] = useLocation();

  const navItems = [
    { icon: Home, label: "Inicio", path: "/user/dashboard" },
    { icon: MessageCircle, label: "Mi Coach", path: "/user/coach" },
    { icon: Dumbbell, label: "Rutinas", path: "/user/routines" },
    { icon: Apple, label: "Nutrición", path: "/user/nutrition" },
    { icon: TrendingUp, label: "Progreso", path: "/user/progress" }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 mobile-safe-area z-40 shadow-lg">
      <div className="flex items-center justify-around">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = currentPath === path;
          return (
            <button
              key={path}
              onClick={() => setLocation(path)}
              className={cn(
                "flex flex-col items-center space-y-1 py-3 px-4 rounded-2xl transition-all duration-200 min-w-[60px] relative",
                isActive 
                  ? "bg-blue-500 text-white shadow-md" 
                  : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
              )}
            >
              {path === "/user/coach" ? (
                <button
                  onClick={() => setLocation("/user/coach")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 p-2 transition-colors relative",
                    currentPath === "/user/coach" || currentPath.startsWith("/coach")
                      ? "text-blue-600"
                      : "text-gray-400 hover:text-gray-600"
                  )}
                >
                  <div className="relative">
                    <User className="w-5 h-5" />
                    {/* {mensajesNoLeidos > 0 && (
                      <Badge
                        variant="destructive"
                        className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs font-bold animate-pulse"
                      >
                        {mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}
                      </Badge>
                    )} */}
                  </div>
                  <span className="text-xs font-medium">Mi Coach</span>
                </button>
              ) : (
                <Icon className={cn("w-5 h-5", isActive && "stroke-2")} />
              )}
              <span className="text-xs font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}