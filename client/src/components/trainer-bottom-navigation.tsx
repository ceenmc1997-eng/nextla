import { Home, Users, Dumbbell, BarChart3, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { ChatNotificationBadge } from "@/components/chat-notification-badge";

interface TrainerBottomNavigationProps {
  currentPath: string;
}

export default function TrainerBottomNavigation({ currentPath }: TrainerBottomNavigationProps) {
  const [, setLocation] = useLocation();

  const navItems = [
    { icon: Home, label: "Inicio", path: "/trainer" },
    { icon: Users, label: "Clientes", path: "/trainer/users" },
    { icon: Dumbbell, label: "Rutinas", path: "/trainer/routines" },
    { icon: BarChart3, label: "Progreso", path: "/trainer/progress" },
    { icon: MessageCircle, label: "Chat", path: "/trainer/chat" }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 mobile-safe-area z-40 shadow-lg">
      <div className="flex items-center justify-around">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = currentPath === path || 
                          (path === "/trainer" && currentPath.startsWith("/trainer") && currentPath === "/trainer");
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
              {path === "/trainer/chat" ? (
                <div className="relative flex flex-col items-center space-y-1">
                  <div className="relative">
                    <MessageCircle className={cn("w-5 h-5", isActive && "stroke-2")} />
                    <ChatNotificationBadge className="" />
                  </div>
                </div>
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
```export default TrainerBottomNavigation;