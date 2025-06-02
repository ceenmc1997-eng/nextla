import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, X, ArrowLeft, Users } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrainerFloatingChatModalProps {
  className?: string;
}

export default function TrainerFloatingChatModal({ className }: TrainerFloatingChatModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Solo mostrar para entrenadores
  console.log("TrainerFloatingChatModal - User:", user);
  console.log("TrainerFloatingChatModal - User role:", user?.rol);
  
  // Verificar si es entrenador por email también como respaldo
  const isTrainer = user && (user.rol === "entrenador" || user.email === "entrenador@nextlevelfitness.com");
  
  if (!isTrainer) {
    console.log("TrainerFloatingChatModal - Not showing for user role:", user?.rol);
    return null;
  }

  console.log("TrainerFloatingChatModal - Showing for trainer");

  // Consultar conversaciones del entrenador
  const { data: conversaciones = [], isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && isOpen,
    refetchInterval: 5000,
    retry: 1
  });

  // Consultar mensajes de la conversación seleccionada
  const { data: mensajes = [], isLoading: loadingMensajes } = useQuery({
    queryKey: ["/api/mensajes", selectedChat],
    enabled: !!selectedChat && isOpen,
    refetchInterval: 3000,
    retry: 1,
    queryFn: async () => {
      const response = await fetch(`/api/mensajes?conversacionId=${selectedChat}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error fetching messages');
      return response.json();
    }
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await fetch("/api/mensajes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(messageData)
      });
      if (!response.ok) throw new Error('Error sending message');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedChat] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setNewMessage("");
    }
  });

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedChat) return;
    
    const usuarioId = selectedChat.split("-").find(id => id !== user.id.toString());
    if (!usuarioId) return;
    
    sendMessageMutation.mutate({
      conversacionId: selectedChat,
      destinatarioId: parseInt(usuarioId),
      mensaje: newMessage,
      tipo: "texto"
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Scroll automático a los últimos mensajes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes]);

  // Contar mensajes no leídos de forma segura
  const totalUnread = React.useMemo(() => {
    try {
      if (!Array.isArray(conversaciones)) return 0;
      return conversaciones.reduce((total: number, conv: any) => {
        const unread = conv?.mensajesNoLeidos || 0;
        return total + (typeof unread === 'number' ? unread : 0);
      }, 0);
    } catch (error) {
      console.error('Error calculating unread messages:', error);
      return 0;
    }
  }, [conversaciones]);

  return (
    <>
      {/* Botón flotante */}
      {!isOpen && (
        <div className={cn("fixed bottom-20 right-4 z-50", className)}>
          <Button
            onClick={() => {
              console.log("TrainerFloatingChatModal - Button clicked!");
              setIsOpen(true);
            }}
            className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg flex items-center justify-center relative"
          >
            <MessageCircle className="w-6 h-6 text-white" />
            {totalUnread > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 w-6 h-6 rounded-full p-0 flex items-center justify-center text-xs"
              >
                {totalUnread > 9 ? "9+" : totalUnread}
              </Badge>
            )}
          </Button>
        </div>
      )}

      {/* Modal flotante */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-end p-4">
          {/* Overlay para cerrar al hacer clic fuera */}
          <div 
            className="absolute inset-0 bg-black bg-opacity-25" 
            onClick={() => {
              setIsOpen(false);
              setSelectedChat(null);
            }}
          />
          
          {/* Contenido del modal */}
          <Card className="relative w-80 h-96 shadow-xl bg-white">
            <CardHeader className="p-3 bg-blue-600 text-white rounded-t-lg">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" />
                  {selectedChat ? "Chat" : "Conversaciones"}
                </CardTitle>
                <div className="flex gap-1">
                  {selectedChat && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedChat(null)}
                      className="h-6 w-6 p-0 text-white hover:bg-blue-700"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsOpen(false);
                      setSelectedChat(null);
                    }}
                    className="h-6 w-6 p-0 text-white hover:bg-blue-700"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0 h-72 flex flex-col">
              {!selectedChat ? (
                // Lista de conversaciones
                <div className="flex-1 overflow-y-auto">
                  {loadingConversaciones ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-sm text-gray-500">Cargando...</div>
                    </div>
                  ) : !Array.isArray(conversaciones) || conversaciones.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                      <Users className="w-8 h-8 mb-2" />
                      <p className="text-sm">No hay conversaciones</p>
                    </div>
                  ) : (
                    conversaciones.map((conv: any) => (
                      <div
                        key={conv.conversacionId}
                        onClick={() => setSelectedChat(conv.conversacionId)}
                        className="p-3 border-b hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className="bg-blue-100 text-blue-600">
                              {conv.usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {conv.usuario?.nombre || 'Usuario'}
                              </p>
                              {conv.mensajesNoLeidos > 0 && (
                                <Badge 
                                  variant="destructive" 
                                  className="text-xs"
                                >
                                  {conv.mensajesNoLeidos}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">
                              {conv.ultimoMensaje || 'Sin mensajes'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                // Vista de chat individual
                <>
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {loadingMensajes ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-sm text-gray-500">Cargando mensajes...</div>
                      </div>
                    ) : Array.isArray(mensajes) ? mensajes.map((mensaje: any) => (
                      <div
                        key={mensaje.id}
                        className={cn(
                          "flex",
                          mensaje.remitenteId === user.id ? "justify-end" : "justify-start"
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[70%] rounded-lg p-2 text-sm",
                            mensaje.remitenteId === user.id
                              ? "bg-blue-600 text-white"
                              : "bg-gray-100 text-gray-900"
                          )}
                        >
                          <p>{mensaje.mensaje}</p>
                          <p className={cn(
                            "text-xs mt-1",
                            mensaje.remitenteId === user.id ? "text-blue-100" : "text-gray-500"
                          )}>
                            {new Date(mensaje.fechaEnvio).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </p>
                        </div>
                      </div>
                    )) : null}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Input para nuevo mensaje */}
                  <div className="p-3 border-t bg-gray-50">
                    <div className="flex gap-2">
                      <Input
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Escribe un mensaje..."
                        className="flex-1 text-sm"
                        disabled={sendMessageMutation.isPending}
                      />
                      <Button
                        onClick={handleSendMessage}
                        size="sm"
                        disabled={!newMessage.trim() || sendMessageMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}