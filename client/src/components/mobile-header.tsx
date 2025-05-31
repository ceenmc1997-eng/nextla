import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { User } from "@shared/schema";

interface MobileHeaderProps {
  user: User;
}

export default function MobileHeader({ user }: MobileHeaderProps) {
  return (
    <header className="bg-card shadow-sm border-b border-border sticky top-0 z-50 mobile-header">
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
            <svg
              className="w-4 h-4 text-white"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">NextLevel Fitness</h1>
            <p className="text-xs text-muted-foreground">
              ¡Hola, {user.nombre.split(' ')[0]}!
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            className="relative"
          >
            <Bell className="w-5 h-5 text-muted-foreground" />
            <Badge 
              variant="secondary" 
              className="absolute -top-1 -right-1 w-4 h-4 p-0 flex items-center justify-center text-xs bg-secondary text-secondary-foreground"
            >
              3
            </Badge>
          </Button>
          
          <Avatar className="w-8 h-8">
            <AvatarImage 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.nombre}`} 
              alt={user.nombre} 
            />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {user.nombre.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
}
