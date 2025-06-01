import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { MessageCircle } from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/hooks/use-auth";

interface ChatNotificationBadgeProps {
  className?: string;
  userId?: number;
}

export function ChatNotificationBadge({ className, userId }: ChatNotificationBadgeProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { lastMessage } = useWebSocket(userId || user?.id);
  const [hasUnreadMessages, setHasUnreadMessages] = useState(false);
  const [lastCheckedTimestamp, setLastCheckedTimestamp] = useState<string | null>(null);

  // Verificar nuevos mensajes cada 5 segundos
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["/api/mensajes/no-leidos", userId || user?.id],
    queryFn: async () => {
      const targetUserId = userId || user?.id;
      if (!targetUserId) return 0;
      const res = await fetch(`/api/mensajes/no-leidos/${targetUserId}`, {
        credentials: 'include'
      });
      if (!res.ok) return 0;
      const data = await res.json();
      return data.count || 0;
    },
    enabled: !!(userId || user?.id),
    refetchInterval: 5000, // Verificar cada 5 segundos
    refetchIntervalInBackground: true,
  });

  // Actualizar cuando llegan nuevos mensajes via WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type === "new_message") {
      // Invalidar la query para actualizar el conteo
      queryClient.invalidateQueries({
        queryKey: ["/api/mensajes/no-leidos", userId || user?.id]
      });
      setHasUnreadMessages(true);
    }
  }, [lastMessage, queryClient, userId, user?.id]);

  useEffect(() => {
    setHasUnreadMessages(unreadCount > 0);
  }, [unreadCount]);

  // Limpiar la notificación cuando el usuario hace clic
  const handleClick = () => {
    setHasUnreadMessages(false);
  };

  return (
    <div className={`relative ${className}`} onClick={handleClick}>
      <MessageCircle className="w-6 h-6 text-gray-600" />
      {unreadCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs font-bold animate-pulse"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </Badge>
      )}
    </div>
  );
}