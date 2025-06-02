
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  Send, 
  MessageCircle, 
  Search,
  ChevronRight
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

export default function TrainerChat() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [conversacionSeleccionada, setConversacionSeleccionada] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Verificar autenticación y rol
  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }
    if (user.rol !== "entrenador") {
      setLocation("/");
      return;
    }
  }, [user, setLocation]);

  if (!user || user.rol !== "entrenador") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  // Obtener parámetros de URL para conversaciones
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const conversation = urlParams.get('conversation');
    if (conversation) {
      setConversacionSeleccionada(conversation);
    }
  }, []);

  // Queries para obtener datos
  const { data: conversaciones = [], isLoading: loadingConversaciones, error: conversacionesError } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user,
    retry: 2,
    staleTime: 30000,
    refetchOnWindowFocus: false
  });

  const { data: usuarios = [], isLoading: loadingUsuarios, error: usuariosError } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    retry: 2,
    staleTime: 30000,
    refetchOnWindowFocus: false
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", conversacionSeleccionada],
    enabled: !!conversacionSeleccionada,
    retry: 1,
    staleTime: 5000
  });

  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user.id);

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      try {
        const res = await apiRequest("POST", "/api/mensajes", messageData);
        return await res.json();
      } catch (error) {
        throw new Error("Error al enviar mensaje");
      }
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversacionSeleccionada] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setMessage("");

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected) {
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: conversacionSeleccionada,
          destinatarioId: getDestinatarioId(),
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

  const getDestinatarioId = () => {
    if (!conversacionSeleccionada) return null;
    const [usuarioId] = conversacionSeleccionada.split("-").map(Number);
    return usuarioId;
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !conversacionSeleccionada) return;

    const messageData = {
      conversacionId: conversacionSeleccionada,
      destinatarioId: getDestinatarioId(),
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
    const conversacionId = `${clienteId}-${user.id}`;
    setConversacionSeleccionada(conversacionId);
    // Actualizar URL sin recargar la página
    window.history.pushState({}, '', `/trainer/chat?conversation=${conversacionId}`);
  };

  const handleBackToList = () => {
    setConversacionSeleccionada(null);
    window.history.pushState({}, '', '/trainer/chat');
  };

  // Si no hay conversación seleccionada, mostrar lista
  if (!conversacionSeleccionada) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />

        <main className="pb-20">
          {/* Header */}
          <section className="px-4 py-6">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
              <h2 className="text-2xl font-bold mb-2">Chat del Entrenador</h2>
              <p className="text-blue-100">Gestiona las conversaciones con tus clientes</p>
            </div>
          </section>

          {/* Búsqueda */}
          <section className="px-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar conversaciones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </section>

          {/* Lista de conversaciones */}
          <section className="px-4">
            <div className="space-y-3">
              {(conversacionesError || usuariosError) ? (
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-8 text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <MessageCircle className="w-8 h-8 text-red-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Error al cargar datos
                    </h3>
                    <p className="text-gray-500 mb-4">
                      {conversacionesError ? "Error cargando conversaciones" : "Error cargando usuarios"}
                    </p>
                    <Button
                      onClick={() => {
                        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
                        queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
                      }}
                      variant="outline"
                    >
                      Reintentar
                    </Button>
                  </CardContent>
                </Card>
              ) : loadingConversaciones || loadingUsuarios ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="bg-white animate-pulse">
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                          <div className="flex-1">
                            <div className="h-4 bg-gray-200 rounded mb-2"></div>
                            <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : conversaciones.length > 0 ? (
                conversaciones
                  .filter((conv: any) => 
                    !searchQuery || 
                    conv.usuario?.nombre?.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((conv: any) => (
                    <Card 
                      key={conv.conversacionId} 
                      className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleClientClick(conv.usuario.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="relative">
                              <Avatar className="w-12 h-12">
                                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                                  {conv.usuario?.nombre?.charAt(0)?.toUpperCase() || '?'}
                                </AvatarFallback>
                              </Avatar>
                              {conv.mensajesNoLeidos > 0 && (
                                <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                                  <span className="text-xs text-white font-bold">
                                    {conv.mensajesNoLeidos > 9 ? '9+' : conv.mensajesNoLeidos}
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-gray-900 truncate">
                                {conv.usuario?.nombre || 'Usuario'}
                              </h4>
                              <p className="text-sm text-gray-500 truncate">
                                {conv.ultimoMensaje || 'Sin mensajes'}
                              </p>
                              <p className="text-xs text-gray-400">
                                {conv.fechaUltimoMensaje && formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                                  addSuffix: true, 
                                  locale: es 
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {conv.mensajesNoLeidos > 0 && (
                              <Badge className="bg-red-100 text-red-700 border-red-200">
                                Nuevo
                              </Badge>
                            )}
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
              ) : (
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-8 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <MessageCircle className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      No hay conversaciones
                    </h3>
                    <p className="text-gray-500">
                      Las conversaciones con tus clientes aparecerán aquí
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        </main>

        <TrainerBottomNavigation currentPath="/trainer/chat" />
      </div>
    );
  }

  // Vista de chat individual
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header del chat */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 p-2"
              onClick={handleBackToList}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="relative">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-gray-600 text-white text-xs">
                  {(() => {
                    const [usuarioId] = conversacionSeleccionada?.split("-").map(Number) || [];
                    const usuario = usuarios.find((u: any) => u.id === usuarioId);
                    return usuario?.nombre?.charAt(0)?.toUpperCase() || 'U';
                  })()}
                </AvatarFallback>
              </Avatar>
            </div>
            <div>
              <h3 className="font-bold">
                {(() => {
                  const [usuarioId] = conversacionSeleccionada?.split("-").map(Number) || [];
                  const usuario = usuarios.find((u: any) => u.id === usuarioId);
                  return usuario?.nombre || "Usuario";
                })()}
              </h3>
              <p className="text-xs text-blue-100">Cliente</p>
            </div>
          </div>
        </div>
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/30">
        {loadingMessages ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
                <div className="w-48 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
              </div>
            ))}
          </div>
        ) : messages.length > 0 ? (
          <div className="space-y-4">
            {messages.map((msg: any) => {
              const isTrainer = msg.remitenteId === user.id;
              return (
                <div key={msg.id} className={`flex ${isTrainer ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-xs lg:max-w-md rounded-2xl px-4 py-2 shadow-sm ${
                    isTrainer 
                      ? "bg-blue-600 text-white rounded-br-md" 
                      : "bg-white border rounded-bl-md"
                  }`}>
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.mensaje}</p>
                    <p className={`text-xs mt-1 ${isTrainer ? "text-blue-100" : "text-gray-500"}`}>
                      {formatMessageTime(msg.fechaEnvio)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No hay mensajes aún</p>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input para enviar mensajes */}
      <div className="p-4 border-t bg-white">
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
            className="bg-blue-600 hover:bg-blue-700 text-white w-12 h-12 rounded-full p-0"
            onClick={handleSendMessage}
            disabled={!message.trim() || sendMessageMutation.isPending}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
