import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { MessageCircle } from "lucide-react";

interface ChatNotificationBadgeProps {
  className?: string;
}

export function ChatNotificationBadge({ className }: ChatNotificationBadgeProps) {
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);
  const [lastCheckedTimestamp, setLastCheckedTimestamp] = useState<string | null>(null);

  // Verificar nuevos mensajes cada 5 segundos
  const { data: messages = [] } = useQuery({
    queryKey: ["/api/mensajes"],
    refetchInterval: 5000, // Verificar cada 5 segundos
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    if (messages.length === 0) {
      setHasUnreadMessages(false);
      return;
    }

    // Obtener el timestamp del último mensaje no leído
    const unreadMessages = messages.filter((msg: any) => !msg.leido);
    
    if (unreadMessages.length === 0) {
      setHasUnreadMessages(false);
      return;
    }

    const latestUnreadTimestamp = unreadMessages
      .map((msg: any) => msg.fechaEnvio || msg.timestamp)
      .sort()
      .reverse()[0];

    // Si es la primera carga, no mostrar notificación
    if (!lastCheckedTimestamp) {
      setLastCheckedTimestamp(latestUnreadTimestamp);
      setHasUnreadMessages(false);
      return;
    }

    // Si hay mensajes nuevos desde la última verificación
    if (latestUnreadTimestamp > lastCheckedTimestamp) {
      setHasUnreadMessages(true);
      setLastCheckedTimestamp(latestUnreadTimestamp);
    }
  }, [messages, lastCheckedTimestamp]);

  // Limpiar la notificación cuando el usuario hace clic
  const handleClick = () => {
    setHasUnreadMessages(false);
  };

  return (
    <div className={`relative ${className}`} onClick={handleClick}>
      <MessageCircle className="w-6 h-6 text-gray-600" />
      {hasUnreadMessages && (
        <Badge
          variant="destructive"
          className="absolute -top-2 -right-2 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs animate-pulse"
        >
          •
        </Badge>
      )}
    </div>
  );
}