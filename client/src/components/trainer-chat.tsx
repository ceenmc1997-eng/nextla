
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { MessageCircle, Camera, Mic, Video } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import EnhancedChatModal from "./enhanced-chat-modal";

interface TrainerChatProps {
  userId: number;
  onOpenChat?: () => void;
}

export default function TrainerChat({ userId, onOpenChat }: TrainerChatProps) {
  const [showChatModal, setShowChatModal] = useState(false);
  // En una implementación real, obtendrías el entrenador asignado al usuario
  const trainerId = 999; // ID del entrenador de la aplicación

  const { data: trainerStatus } = useQuery({
    queryKey: ["/api/user/status", trainerId],
    queryFn: async () => {
      const res = await fetch(`/api/user/status/${trainerId}`, {
        credentials: 'include'
      });
      if (!res.ok) {
        throw new Error('Failed to fetch trainer status');
      }
      return res.json();
    },
    refetchInterval: 30000, // Actualizar cada 30 segundos
  });

  // Mensajes aleatorios del entrenador
  const trainerMessages = [
    "¡Excelente progreso esta semana! Recuerda mantener la hidratación y descansar bien. 💪",
    "¡Sigue así! Tu dedicación está dando excelentes resultados. No olvides estirar después de cada sesión. 🔥",
    "Hoy es un gran día para superar tus límites. Confío en tu capacidad para lograrlo. ⚡",
    "Tu constancia es inspiradora. Recuerda que cada pequeño paso te acerca más a tu objetivo. 🎯",
    "¡Increíble trabajo! La disciplina que muestras es la clave del éxito. Mantén el ritmo. 🏆"
  ];

  // Función para obtener mensaje basado en el día
  const getDailyMessage = () => {
    const today = new Date();
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
    const messageIndex = dayOfYear % trainerMessages.length;
    return trainerMessages[messageIndex];
  };

  const trainer = {
    id: trainerId,
    name: "Entrenador NextLevel",
    role: "Entrenador Personal Certificado",
    isOnline: trainerStatus?.online || false,
    lastSeen: trainerStatus?.lastSeen,
    lastMessage: getDailyMessage(),
    lastMessageTime: "Hace 2 horas",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face"
  };

  const getStatusText = () => {
    if (trainer.isOnline) {
      return "En línea";
    } else if (trainer.lastSeen) {
      return `Última vez: ${formatDistanceToNow(new Date(trainer.lastSeen), { 
        addSuffix: true, 
        locale: es 
      })}`;
    } else {
      return "Desconectado";
    }
  };

  const getStatusColor = () => {
    return trainer.isOnline ? "bg-green-500" : "bg-gray-400";
  };

  return (
    <section className="px-4 py-4">
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-gray-600 text-white">
                  {trainer.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <div className={`absolute -bottom-1 -right-1 w-4 h-4 ${getStatusColor()} rounded-full border-2 border-gray-800`}></div>
            </div>
            <div>
              <h3 className="font-bold">{trainer.name}</h3>
              <p className="text-xs opacity-80">{trainer.role}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className={`${trainer.isOnline ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}>
              {getStatusText()}
            </Badge>
          </div>
        </div>

        <div className="bg-white bg-opacity-10 rounded-lg p-3 mb-4 backdrop-blur-sm">
          <p className="text-sm leading-relaxed">{trainer.lastMessage}</p>
          <p className="text-xs opacity-70 mt-2">{trainer.lastMessageTime}</p>
        </div>

        <div className="flex space-x-2">
          <Button 
            className="flex-1 bg-white bg-opacity-20 border border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
            variant="outline"
            onClick={() => {
              setShowChatModal(true);
              onOpenChat?.();
            }}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Chat
          </Button>
          <Button 
            className="bg-white bg-opacity-20 border border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
            variant="outline"
            size="icon"
            onClick={() => setShowChatModal(true)}
          >
            <Camera className="w-4 h-4" />
          </Button>
          <Button 
            className="bg-white bg-opacity-20 border border-white border-opacity-30 text-white hover:bg-white hover:bg-opacity-30"
            variant="outline"
            size="icon"
            onClick={() => setShowChatModal(true)}
          >
            <Mic className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Enhanced Chat Modal with multimedia support */}
      {showChatModal && (
        <EnhancedChatModal 
          userId={userId} 
          onClose={() => setShowChatModal(false)} 
        />
      )}
    </section>
  );
}
