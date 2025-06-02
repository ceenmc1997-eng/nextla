import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  MessageCircle, 
  X, 
  Send, 
  ArrowLeft,
  Search,
  Minimize2,
  CheckCheck,
  Clock
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface FloatingTrainerChatProps {
  className?: string;
}

export default function FloatingTrainerChat({ className }: FloatingTrainerChatProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [conversacionSeleccionada, setConversacionSeleccionada] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Solo mostrar si es entrenador
  if (!user || user.rol !== "entrenador") {
    return null;
  }

  // WebSocket connection
  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user.id);

  // Queries
  const { data: conversaciones = [], isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador" && isOpen,
    refetchInterval: isOpen ? 10000 : false
  });

  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador" && isOpen
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", conversacionSeleccionada],
    enabled: !!conversacionSeleccionada && !!user && isOpen,
    refetchInterval: conversacionSeleccionada ? 5000 : false
  });

  const { data: mensajesNoLeidosData } = useQuery({
    queryKey: ["/api/mensajes/no-leidos", user.id],
    enabled: !!user,
    refetchInterval: 5000
  });

  const mensajesNoLeidos = mensajesNoLeidosData?.count || 0;

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversacionSeleccionada] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setMessage("");

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected && conversacionSeleccionada) {
        const [usuarioId] = conversacionSeleccionada.split("-").map(Number);
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: conversacionSeleccionada,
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
    if (!message.trim() || !conversacionSeleccionada || !user) return;

    const [usuarioId] = conversacionSeleccionada.split("-").map(Number);
    const messageData = {
      conversacionId: conversacionSeleccionada,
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

  const handleClientClick = (clienteId: number) => {
    const conversationId = `${clienteId}-${user.id}`;
    setConversacionSeleccionada(conversationId);
  };

  const handleBackToList = () => {
    setConversacionSeleccionada(null);
  };

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Floating chat bubble
  if (!isOpen) {
    return (
      <div className={cn("fixed bottom-6 right-6 z-50", className)}>
        <Button
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200 relative"
          size="lg"
        >
          <MessageCircle className="w-6 h-6 text-white" />
          {mensajesNoLeidos > 0 && (
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-xs text-white font-medium">
                {mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}
              </span>
            </div>
          )}
        </Button>
      </div>
    );
  }

  // Minimized state
  if (isMinimized) {
    return (
      <div className={cn("fixed bottom-6 right-6 z-50", className)}>
        <Card className="w-80 shadow-2xl">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 text-white flex items-center justify-between rounded-t-lg">
            <div className="flex items-center space-x-2">
              <MessageCircle className="w-5 h-5" />
              <span className="font-semibold">Chat del Entrenador</span>
              {mensajesNoLeidos > 0 && (
                <Badge variant="secondary" className="bg-red-500 text-white">
                  {mensajesNoLeidos}
                </Badge>
              )}
            </div>
            <div className="flex space-x-1">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
                onClick={() => setIsMinimized(false)}
              >
                <MessageCircle className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
                onClick={() => setIsOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // Full chat interface
  return (
    <div className={cn("fixed bottom-6 right-6 z-50", className)}>
      <Card className="w-96 h-[500px] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white flex items-center justify-between rounded-t-lg">
          <div className="flex items-center space-x-2">
            {conversacionSeleccionada && (
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0 mr-2"
                onClick={handleBackToList}
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <MessageCircle className="w-5 h-5" />
            <span className="font-semibold">
              {conversacionSeleccionada ? "Chat" : "Chat del Entrenador"}
            </span>
            {!conversacionSeleccionada && mensajesNoLeidos > 0 && (
              <Badge variant="secondary" className="bg-red-500 text-white">
                {mensajesNoLeidos}
              </Badge>
            )}
          </div>
          <div className="flex space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
              onClick={() => setIsMinimized(true)}
            >
              <Minimize2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 h-8 w-8 p-0"
              onClick={() => setIsOpen(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {conversacionSeleccionada ? (
            // Chat individual
            <>
              {/* Mensajes */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages ? (
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-500 mt-8">
                    <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No hay mensajes aún</p>
                  </div>
                ) : (
                  messages.map((msg: any) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.remitenteId === user.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs px-3 py-2 rounded-2xl ${
                          msg.remitenteId === user.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <p className="text-sm">{msg.mensaje}</p>
                        <div className="flex items-center justify-between mt-1">
                          <p className={`text-xs ${
                            msg.remitenteId === user.id ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatMessageTime(msg.fechaEnvio)}
                          </p>
                          {msg.remitenteId === user.id && (
                            <CheckCheck className={`w-3 h-3 ${
                              msg.leido ? 'text-blue-200' : 'text-blue-300'
                            }`} />
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input para enviar mensajes */}
              <div className="p-3 border-t">
                <div className="flex space-x-2">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Escribe un mensaje..."
                    className="flex-1 text-sm"
                    disabled={sendMessageMutation.isPending}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!message.trim() || sendMessageMutation.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                    size="sm"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            // Lista de conversaciones
            <>
              {/* Búsqueda */}
              <div className="p-3 border-b">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar conversaciones..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 text-sm"
                  />
                </div>
              </div>

              {/* Lista de conversaciones */}
              <div className="flex-1 overflow-y-auto">
                {loadingConversaciones || loadingUsuarios ? (
                  <div className="p-4 space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="flex items-center space-x-3 p-2">
                          <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                            <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : conversaciones.length === 0 ? (
                  <div className="p-6 text-center">
                    <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <h3 className="font-semibold text-gray-900 mb-1">No hay conversaciones</h3>
                    <p className="text-sm text-gray-500">
                      Cuando los usuarios te escriban, verás sus conversaciones aquí
                    </p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {conversaciones
                      .filter((conv: any) => 
                        !searchQuery || 
                        conv.usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        conv.usuario.email.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .map((conversacion: any) => (
                        <div 
                          key={conversacion.conversacionId}
                          className="p-3 hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => handleClientClick(conversacion.usuario.id)}
                        >
                          <div className="flex items-center space-x-3">
                            <div className="relative">
                              <Avatar className="w-10 h-10">
                                <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white text-sm">
                                  {conversacion.usuario.nombre?.charAt(0)?.toUpperCase() || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <h4 className="font-medium text-gray-900 text-sm truncate">
                                  {conversacion.usuario.nombre}
                                </h4>
                                <Badge variant="outline" className="text-xs">
                                  {conversacion.usuario.objetivo}
                                </Badge>
                              </div>
                              {conversacion.ultimoMensaje && (
                                <p className="text-xs text-gray-600 mt-1 truncate">
                                  {conversacion.ultimoMensaje}
                                </p>
                              )}
                              {conversacion.fechaUltimoMensaje && (
                                <p className="text-xs text-gray-400 mt-1">
                                  {formatDistanceToNow(new Date(conversacion.fechaUltimoMensaje), { 
                                    addSuffix: true, 
                                    locale: es 
                                  })}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}