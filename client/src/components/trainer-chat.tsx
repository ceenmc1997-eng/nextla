import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

interface TrainerChatProps {
  userId: number;
  onOpenChat: () => void;
}

export default function TrainerChat({ userId, onOpenChat }: TrainerChatProps) {
  // En una implementación real, obtendrías el entrenador asignado al usuario
  const trainer = {
    id: 1,
    name: "Carlos Mendoza",
    role: "Entrenador Personal",
    isOnline: true,
    lastMessage: "¡Excelente progreso esta semana! Recuerda mantener la hidratación y descansar bien. 💪",
    lastMessageTime: "Hace 2 horas",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face"
  };

  return (
    <section className="px-4 py-4">
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Avatar className="w-10 h-10">
                <AvatarImage 
                  src={trainer.avatar}
                  alt={trainer.name}
                />
                <AvatarFallback className="bg-gray-600 text-white">
                  {trainer.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              {trainer.isOnline && (
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-accent rounded-full border-2 border-gray-800"></div>
              )}
            </div>
            <div>
              <h3 className="font-bold">{trainer.name}</h3>
              <p className="text-xs opacity-80">{trainer.role}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {trainer.isOnline && (
              <Badge variant="secondary" className="bg-accent/20 text-accent border-accent/30">
                En línea
              </Badge>
            )}
          </div>
        </div>

        <div className="bg-white bg-opacity-10 rounded-lg p-3 mb-4 backdrop-blur-sm">
          <p className="text-sm leading-relaxed">{trainer.lastMessage}</p>
          <p className="text-xs opacity-70 mt-2">{trainer.lastMessageTime}</p>
        </div>

        <Button 
          className="w-full bg-white bg-opacity-20 border border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
          variant="outline"
          onClick={onOpenChat}
        >
          <MessageCircle className="w-4 h-4 mr-2" />
          Enviar mensaje
        </Button>
      </div>
    </section>
  );
}
