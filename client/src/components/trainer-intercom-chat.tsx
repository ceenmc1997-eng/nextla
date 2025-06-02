import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  MessageCircle, 
  Send, 
  Search, 
  Paperclip, 
  Smile, 
  MoreVertical,
  Phone,
  Video,
  Info,
  X,
  Minimize2,
  Maximize2,
  Users,
  Clock,
  CheckCheck,
  Circle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface TrainerIntercomChatProps {
  className?: string;
}

export default function TrainerIntercomChat({ className }: TrainerIntercomChatProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMinimized, setIsMinimized] = useState(true); // Iniciar minimizado
  const [isMaximized, setIsMaximized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Verificar si es entrenador
  const isTrainer = user && user.rol === "entrenador";

  // Debug logging
  useEffect(() => {
    console.log("TrainerIntercomChat - User:", user);
    console.log("TrainerIntercomChat - User role:", user?.rol);
    console.log("TrainerIntercomChat - Is trainer:", isTrainer);
    console.log("TrainerIntercomChat - Is minimized:", isMinimized);
  }, [user, isTrainer, isMinimized]);

  // Ensure we show for trainers
  if (!user) {
    console.log("TrainerIntercomChat - No user, returning null");
    return null;
  }

  if (user.rol !== "entrenador") {
    console.log("TrainerIntercomChat - Not trainer role, returning null. Current role:", user.rol);
    return null;
  }

  // WebSocket connection
  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user.id);

  // Queries
  const { data: conversaciones = [], isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: isTrainer && !isMinimized,
    refetchInterval: isMinimized ? false : 5000,
    retry: 1
  });

  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: isTrainer && !isMinimized
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", selectedConversation],
    enabled: !!selectedConversation && isTrainer && !isMinimized,
    refetchInterval: selectedConversation && !isMinimized ? 3000 : false,
    retry: 1
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setMessage("");

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected && selectedConversation) {
        const [usuarioId] = selectedConversation.split("-").map(Number);
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: selectedConversation,
          destinatarioId: usuarioId,
          mensaje: newMessage
        });
      }
    },
    onError: (error) => {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive"
      });
    }
  });

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedConversation || !user) return;

    const [usuarioId] = selectedConversation.split("-").map(Number);
    const messageData = {
      conversacionId: selectedConversation,
      destinatarioId: usuarioId,
      mensaje: message.trim(),
      tipo: "texto"
    };

    try {
      await sendMessageMutation.mutateAsync(messageData);
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getConversationUser = (conversacionId: string) => {
    const [usuarioId] = conversacionId.split("-").map(Number);
    return usuarios.find((u: any) => u.id === usuarioId);
  };

  const getStatusText = (online: boolean, lastSeen: string | null) => {
    if (online) {
      return "En línea";
    } else if (lastSeen) {
      return `Última vez: ${formatDistanceToNow(new Date(lastSeen), { 
        addSuffix: true, 
        locale: es 
      })}`;
    } else {
      return "Desconectado";
    }
  };

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Contar mensajes no leídos total
  const totalUnreadMessages = React.useMemo(() => {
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

  // Filtrar conversaciones por búsqueda
  const filteredConversaciones = conversaciones.filter((conv: any) => 
    !searchQuery || 
    conv.usuario?.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.usuario?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.ultimoMensaje?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Query para obtener conversaciones incluso cuando está minimizado (para mostrar badge)
  const { data: conversacionesMinimized = [] } = useQuery({
    queryKey: ["/api/conversaciones/minimized"],
    queryFn: async () => {
      const response = await fetch("/api/conversaciones", {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error fetching conversations');
      return response.json();
    },
    enabled: isTrainer && isMinimized,
    refetchInterval: isMinimized ? 10000 : false,
    retry: 1
  });

  // Calcular mensajes no leídos para el badge
  const unreadFromMinimized = React.useMemo(() => {
    if (!isMinimized || !Array.isArray(conversacionesMinimized)) return 0;
    return conversacionesMinimized.reduce((total: number, conv: any) => {
      const unread = conv?.mensajesNoLeidos || 0;
      return total + (typeof unread === 'number' ? unread : 0);
    }, 0);
  }, [conversacionesMinimized, isMinimized]);

  if (isMinimized) {
    console.log("TrainerIntercomChat - Rendering minimized widget");
    return (
    <div className={cn("fixed bottom-6 right-6 z-50", className)}>
      {isMinimized ? (
        // Burbuja flotante - SIEMPRE VISIBLE para entrenadores
        <Button
          onClick={() => setIsMinimized(false)}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-200 relative border-2 border-white"
          size="lg"
        >
          <MessageCircle className="w-6 h-6 text-white" />
          {(totalUnreadMessages > 0 || unreadFromMinimized > 0) && (
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-xs text-white font-medium">
                {(totalUnreadMessages || unreadFromMinimized) > 9 ? '9+' : (totalUnreadMessages || unreadFromMinimized)}
              </span>
            </div>
          )}
        </Button>
      ) : (
        null
      )}
    </div>
    );
  }

  return (
    <div className={cn(
      "fixed z-50 bg-white rounded-lg shadow-2xl border border-gray-200",
      isMaximized 
        ? "inset-4" 
        : "bottom-4 right-4 w-96 h-[600px]",
      className
    )}>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-blue-500 text-white text-sm">
                  ET
                </AvatarFallback>
              </Avatar>
              <div className={cn(
                "absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white",
                isConnected ? "bg-green-500" : "bg-gray-400"
              )}></div>
            </div>
            <div>
              <h3 className="font-semibold text-lg">Chat del Entrenador</h3>
              <p className="text-blue-100 text-sm">
                {isConnected ? "En línea" : "Desconectado"} • {conversaciones.length} conversaciones
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMaximized(!isMaximized)}
              className="text-white hover:bg-blue-500 p-1"
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMinimized(true)}
              className="text-white hover:bg-blue-500 p-1"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex h-full max-h-[550px]">
        {/* Sidebar - Lista de conversaciones */}
        <div className={cn(
          "border-r border-gray-200 bg-gray-50",
          isMaximized ? "w-80" : "w-full",
          selectedConversation && !isMaximized ? "hidden" : "flex flex-col"
        )}>
          {/* Búsqueda */}
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar conversaciones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white h-9"
              />
            </div>
          </div>

          {/* Stats rápidas */}
          <div className="p-3 border-b border-gray-200 bg-white">
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-blue-50 rounded-lg p-2">
                <div className="text-lg font-bold text-blue-600">{conversaciones.length}</div>
                <div className="text-xs text-blue-500">Conversaciones</div>
              </div>
              <div className="bg-red-50 rounded-lg p-2">
                <div className="text-lg font-bold text-red-600">{totalUnreadMessages}</div>
                <div className="text-xs text-red-500">No leídos</div>
              </div>
            </div>
          </div>

          {/* Lista de conversaciones */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {loadingConversaciones ? (
              <div className="space-y-3 p-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-lg p-3 animate-pulse">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : !Array.isArray(conversaciones) ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 p-6">
                <Users className="w-12 h-12 mb-4 text-gray-300" />
                <h3 className="font-semibold mb-2">Error al cargar</h3>
                <p className="text-sm text-center">
                  No se pudieron cargar las conversaciones
                </p>
                <Button 
                  onClick={() => {
                    queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
                  }}
                  variant="outline" 
                  size="sm" 
                  className="mt-3"
                >
                  Reintentar
                </Button>
              </div>
            ) : filteredConversaciones.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500 p-6">
                <Users className="w-12 h-12 mb-4 text-gray-300" />
                <h3 className="font-semibold mb-2">
                  {searchQuery ? "Sin resultados" : "No hay conversaciones"}
                </h3>
                <p className="text-sm text-center">
                  {searchQuery 
                    ? "No se encontraron conversaciones que coincidan con la búsqueda" 
                    : "Cuando los usuarios te escriban, verás sus conversaciones aquí"
                  }
                </p>
                {searchQuery && (
                  <Button 
                    onClick={() => setSearchQuery("")}
                    variant="outline" 
                    size="sm" 
                    className="mt-3"
                  >
                    Limpiar búsqueda
                  </Button>
                )}
              </div>
            ) : (
              <div className="space-y-1 p-2">
                {filteredConversaciones.map((conversacion: any) => {
                  const usuario = conversacion.usuario;
                  const isSelected = selectedConversation === conversacion.conversacionId;
                  const hasUnread = conversacion.mensajesNoLeidos > 0;

                  return (
                    <div
                      key={conversacion.conversacionId}
                      onClick={() => {
                        console.log("Selecting conversation:", conversacion.conversacionId);
                        setSelectedConversation(conversacion.conversacionId);
                      }}
                      className={cn(
                        "bg-white rounded-lg p-3 cursor-pointer transition-all duration-200 border",
                        isSelected 
                          ? "border-blue-500 bg-blue-50 shadow-md" 
                          : "border-gray-100 hover:border-gray-200 hover:shadow-sm",
                        hasUnread && !isSelected ? "bg-blue-25 border-blue-200" : ""
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3 flex-1 min-w-0">
                          <div className="relative">
                            <Avatar className="w-10 h-10">
                              <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-sm">
                                {usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                              </AvatarFallback>
                            </Avatar>
                            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <h4 className={cn(
                                "font-medium text-gray-900 truncate text-sm",
                                hasUnread ? "font-semibold" : ""
                              )}>
                                {usuario?.nombre || "Usuario"}
                              </h4>
                              {hasUnread && (
                                <Badge variant="destructive" className="text-xs px-1.5 py-0.5">
                                  {conversacion.mensajesNoLeidos}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mb-1 truncate">
                              {usuario?.email}
                            </p>
                            {conversacion.ultimoMensaje && (
                              <p className={cn(
                                "text-xs text-gray-600 truncate",
                                hasUnread ? "font-medium text-gray-900" : ""
                              )}>
                                {conversacion.ultimoMensaje}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right ml-2">
                          {conversacion.fechaUltimoMensaje && (
                            <p className="text-xs text-gray-400">
                              {formatDistanceToNow(new Date(conversacion.fechaUltimoMensaje), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </p>
                          )}
                          {hasUnread && (
                            <Circle className="w-2 h-2 fill-blue-500 text-blue-500 mx-auto mt-1" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        {selectedConversation && (
          <div className={cn(
            "flex flex-col",
            isMaximized ? "flex-1" : "w-full",
            !isMaximized && selectedConversation ? "flex" : "hidden"
          )}>
            {(() => {
              const usuario = getConversationUser(selectedConversation);

              return (
                <>
                  {/* Chat Header */}
                  <div className="bg-white border-b border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {!isMaximized && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedConversation(null)}
                            className="p-1"
                          >
                            ←
                          </Button>
                        )}
                        <div className="relative">
                          <Avatar className="w-10 h-10">
                            <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white">
                              {usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {usuario?.nombre || "Usuario"}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {getStatusText(false, usuario?.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" className="p-2">
                          <Phone className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="p-2">
                          <Video className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="p-2">
                          <Info className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 min-h-0">
                    {loadingMessages ? (
                      <div className="flex justify-center items-center h-full">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                          <p className="text-sm text-gray-500">Cargando mensajes...</p>
                        </div>
                      </div>
                    ) : !Array.isArray(messages) || messages.length === 0 ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="text-center text-gray-500">
                          <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                          <h3 className="font-semibold mb-2">No hay mensajes aún</h3>
                          <p className="text-sm">Envía el primer mensaje para comenzar la conversación</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        {messages.map((msg: any) => (
                          <div
                            key={msg.id}
                            className={`flex ${msg.remitenteId === user?.id ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className="max-w-xs lg:max-w-md">
                              <div
                                className={`px-3 py-2 rounded-2xl ${
                                  msg.remitenteId === user?.id
                                    ? 'bg-blue-600 text-white rounded-br-md'
                                    : 'bg-white text-gray-900 shadow-sm border rounded-bl-md'
                                }`}
                              >
                                <p className="text-sm">{msg.mensaje}</p>
                              </div>
                              <div className="flex items-center justify-between mt-1 px-1">
                                <p className="text-xs text-gray-500">
                                  {formatMessageTime(msg.fechaEnvio || msg.timestamp)}
                                </p>
                                {msg.remitenteId === user?.id && (
                                  <CheckCheck className={`w-3 h-3 ${
                                    msg.leido ? 'text-blue-500' : 'text-gray-400'
                                  }`} />
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </>
                    )}
                  </div>

                  {/* Message Input */}
                  <div className="bg-white border-t border-gray-200 p-3">
                    <div className="flex items-end space-x-2">
                      <div className="flex-1 relative">
                        <Textarea
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          onKeyPress={handleKeyPress}
                          placeholder="Escribe un mensaje..."
                          className="resize-none min-h-[40px] max-h-24 pr-10"
                          disabled={sendMessageMutation.isPending}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute bottom-2 right-2 p-1"
                        >
                          <Smile className="w-4 h-4" />
                        </Button>
                      </div>
                      <Button
                        onClick={handleSendMessage}
                        disabled={!message.trim() || sendMessageMutation.isPending}
                        className="bg-blue-600 hover:bg-blue-700 p-2"
                        size="sm"
                      >
                        {sendMessageMutation.isPending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* No conversation selected */}
        {!selectedConversation && isMaximized && (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center text-gray-500">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-semibold mb-2">Selecciona una conversación</h3>
              <p>Elige una conversación de la lista para comenzar a chatear</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}