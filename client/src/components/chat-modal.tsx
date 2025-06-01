import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Video, MoreVertical } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";

interface ChatModalProps {
  userId: number;
  onClose: () => void;
}

export default function ChatModal({ userId, onClose }: ChatModalProps) {
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Asumimos que el entrenador tiene ID 1 (en una implementación real sería dinámico)
  const trainerId = 1;
  const conversationId = `${userId}-${trainerId}`;

  const { data: messages, isLoading } = useQuery({
    queryKey: ["/api/mensajes", conversationId],
    enabled: !!conversationId
  });

  const { sendMessage, lastMessage } = useWebSocket(userId);

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { mensaje: string; destinatarioId: number; conversacionId: string }) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      setMessage("");
    }
  });

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, lastMessage]);

  // Handle new messages from WebSocket
  useEffect(() => {
    if (lastMessage?.type === "new_message" && lastMessage.mensaje.conversacionId === conversationId) {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
    }
  }, [lastMessage, conversationId]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const messageData = {
      mensaje: message,
      destinatarioId: trainerId,
      conversacionId
    };

    // Send via WebSocket for real-time delivery
    sendMessage({
      type: "chat_message",
      conversacionId,
      destinatarioId: trainerId,
      mensaje: message
    });

    // Also save to database
    await sendMessageMutation.mutateAsync(messageData);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const trainer = {
    id: trainerId,
    name: "Carlos Mendoza",
    role: "Entrenador Personal",
    isOnline: true,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face"
  };

  const formatMessageTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex flex-col">
      <div className="bg-card h-full flex flex-col">
        {/* Header */}
        <div className="gradient-primary p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 p-2"
                onClick={onClose}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="relative">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-gray-600 text-white text-xs">
                    {trainer.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                {trainer.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-accent rounded-full border-2 border-primary"></div>
                )}
              </div>
              <div>
                <h3 className="font-bold">{trainer.name}</h3>
                <p className="text-xs opacity-80">
                  {trainer.isOnline ? "En línea" : "Desconectado"}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 p-2"
              >
                <Video className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 p-2"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/30">
          {/* Alerta de retención de datos - Aparece como primer mensaje */}
          <div className="flex justify-center mb-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 max-w-xs shadow-sm">
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-xs">🔒</span>
                </div>
                <p className="text-xs text-yellow-800 leading-relaxed">
                  Los mensajes de este chat se eliminan automáticamente después de 15 días por seguridad
                </p>
              </div>
            </div>
          </div>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                  <div className="max-w-xs">
                    <Skeleton className="h-12 w-48 rounded-xl" />
                    <Skeleton className="h-3 w-16 mt-1" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages && messages.length > 0 ? (
            <div className="space-y-4">
              {messages.map((msg: any) => {
                const isUser = msg.remitenteId === userId;
                return (
                  <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-xs ${isUser ? "chat-bubble-user" : "chat-bubble-trainer"} rounded-xl p-3`}>
                      <p className="text-sm">{msg.mensaje}</p>
                      <p className={`text-xs mt-1 ${isUser ? "opacity-80" : "opacity-60"}`}>
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-muted-foreground" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/>
                  </svg>
                </div>
                <h3 className="font-semibold text-foreground mb-2">Inicia la conversación</h3>
                <p className="text-sm text-muted-foreground">
                  Envía tu primer mensaje a {trainer.name}
                </p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="p-4 border-t border-border bg-card">
          <div className="flex items-center space-x-3">
            <Input
              type="text"
              placeholder="Escribe tu mensaje..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1"
              disabled={sendMessageMutation.isPending}
            />
            <Button
              className="gradient-primary text-white w-12 h-12 rounded-full p-0"
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}