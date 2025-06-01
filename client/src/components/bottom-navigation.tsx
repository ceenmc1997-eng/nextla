import { Home, Calendar, TrendingUp, MessageCircle, User, Apple } from "lucide-react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

interface BottomNavigationProps {
  currentPath: string;
}

export default function BottomNavigation({ currentPath }: BottomNavigationProps) {
  const [, setLocation] = useLocation();

  const navItems = [
    { icon: Home, label: "Inicio", path: "/" },
    { icon: Apple, label: "Nutrición", path: "/nutrition" },
    { icon: TrendingUp, label: "Progreso", path: "/progress" },
    { icon: MessageCircle, label: "Chat", path: "/chat" },
    { icon: User, label: "Perfil", path: "/profile" }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-gray-900 border-t border-gray-800 px-4 py-3 mobile-safe-area z-40 mt-6">
      <div className="flex items-center justify-around">
        {navItems.map(({ icon: Icon, label, path }) => {
          const isActive = currentPath === path;
          return (
            <button
              key={path}
              onClick={() => setLocation(path)}
              className={cn(
                "flex flex-col items-center space-y-1 py-2 px-4 rounded-2xl transition-all duration-200",
                isActive 
                  ? "bg-yellow-500 text-gray-900" 
                  : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
              )}
            >
              <Icon className={cn("w-6 h-6", isActive && "stroke-2")} />
              <span className="text-xs font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}