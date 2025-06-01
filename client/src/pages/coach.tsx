
import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  MessageCircle, 
  Send, 
  Phone, 
  Video, 
  Info,
  Smile,
  Paperclip,
  MoreVertical
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { useLocation } from "wouter";

interface Message {
  id: number;
  mensaje: string;
  fechaEnvio: string;
  remitenteId: number;
  destinatarioId: number;
  leido: boolean;
}

export default function CoachPage() {
  const [location] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { sendMessage } = useWebSocket();

  // Simulated trainer data - en producción esto vendría de la API
  const trainer = {
    id: 1,
    name: "Carlos Mendoza",
    role: "Entrenador Personal",
    isOnline: true,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
    status: "Disponible para chat"
  };

  // Query para obtener mensajes
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/mensajes", trainer.id],
    refetchInterval: 2000, // Actualizar cada 2 segundos
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { mensaje: string; destinatarioId: number }) => {
      const response = await fetch("/api/mensajes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(messageData),
      });
      if (!response.ok) throw new Error("Error al enviar mensaje");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", trainer.id] });
      setMessage("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const messageData = {
      mensaje: message,
      destinatarioId: trainer.id,
    };

    // Enviar via WebSocket para entrega en tiempo real
    sendMessage({
      type: "chat_message",
      destinatarioId: trainer.id,
      mensaje: message
    });

    // También guardar en la base de datos
    await sendMessageMutation.mutateAsync(messageData);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Auto scroll a los mensajes más recientes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Inicia sesión</h2>
          <p className="text-gray-600">Debes iniciar sesión para chatear con tu coach</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex flex-col">
      <MobileHeader user={user} />
      
      <div className="flex-1 pt-20 pb-20 flex flex-col">
        {/* Header del chat */}
        <Card className="mx-4 mb-4 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={trainer.avatar} alt={trainer.name} />
                    <AvatarFallback className="bg-blue-600 text-white">
                      {trainer.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  {trainer.isOnline && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{trainer.name}</h3>
                  <p className="text-sm text-gray-600">{trainer.role}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-green-600">{trainer.status}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm" className="rounded-full">
                  <Phone className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="rounded-full">
                  <Video className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" className="rounded-full">
                  <Info className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Área de mensajes */}
        <div className="flex-1 px-4 overflow-y-auto">
          <div className="space-y-4 mb-4">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="w-8 h-8 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Inicia la conversación</h3>
                <p className="text-sm text-gray-600">
                  Envía tu primer mensaje a {trainer.name}
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isFromUser = msg.remitenteId === user.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isFromUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                        isFromUser
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-900 border border-gray-200'
                      }`}
                    >
                      <p className="text-sm">{msg.mensaje}</p>
                      <p className={`text-xs mt-1 ${
                        isFromUser ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                        {format(new Date(msg.fechaEnvio), 'HH:mm', { locale: es })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input de mensaje */}
        <div className="px-4 py-4 bg-white border-t border-gray-200">
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" className="rounded-full flex-shrink-0">
              <Paperclip className="w-4 h-4" />
            </Button>
            <div className="flex-1 relative">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Escribe un mensaje..."
                className="pr-12 rounded-full border-gray-300 focus:border-blue-500"
                disabled={sendMessageMutation.isPending}
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 rounded-full"
              >
                <Smile className="w-4 h-4" />
              </Button>
            </div>
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              size="sm"
              className="rounded-full bg-blue-600 hover:bg-blue-700 text-white flex-shrink-0"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <BottomNavigation currentPath={location} />
    </div>
  );
}
