import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Users, Send, Search, ArrowLeft } from "lucide-react";
// import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

export default function LiveChatWidget() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // WebSocket connection (temporarily disabled)
  // const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user?.id || 0);
  const isConnected = false;
  const sendWebSocketMessage = null;

  // Solo mostrar para entrenadores
  console.log("LiveChatWidget - User:", user);
  console.log("LiveChatWidget - User role:", user?.rol);
  
  if (!user || user.rol !== "entrenador") {
    console.log("LiveChatWidget - Not showing: user not trainer");
    return null;
  }
  
  console.log("LiveChatWidget - Showing widget for trainer");

  // Queries
  const { data: conversaciones = [], isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador",
    refetchInterval: 5000,
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador",
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", selectedConversation],
    enabled: !!selectedConversation,
    refetchInterval: 3000,
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const response = await fetch("/api/mensajes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(messageData),
      });
      if (!response.ok) throw new Error("Error enviando mensaje");
      return response.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setNewMessage("");

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected && selectedConversation) {
        const [usuarioId] = selectedConversation.split("-").map(Number);
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: selectedConversation,
          destinatarioId: usuarioId,
          mensaje: newMessage,
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation || !user) return;

    const [usuarioId] = selectedConversation.split("-").map(Number);
    const messageData = {
      conversacionId: selectedConversation,
      destinatarioId: usuarioId,
      mensaje: newMessage.trim(),
      tipo: "texto",
    };

    sendMessageMutation.mutate(messageData);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getConversationUser = (conversacionId: string) => {
    const [usuarioId] = conversacionId.split("-").map(Number);
    return usuarios.find((u: any) => u.id === usuarioId);
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Filtrar conversaciones
  const filteredConversaciones = conversaciones.filter((conv: any) => {
    if (!searchQuery) return true;
    const user = getConversationUser(conv.conversacionId);
    return (
      user?.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.ultimoMensaje?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Vista de chat individual
  if (selectedConversation) {
    const conversationUser = getConversationUser(selectedConversation);
    
    return (
      <Card className="w-full">
        {/* Header del chat */}
        <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 p-2"
              onClick={() => setSelectedConversation(null)}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-gray-600 text-white text-xs">
                {conversationUser?.nombre?.charAt(0)?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-bold text-sm">{conversationUser?.nombre || "Usuario"}</h3>
              <p className="text-blue-100 text-xs">
                {isConnected ? "En línea" : "Desconectado"}
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Mensajes */}
          <ScrollArea className="h-64 p-4">
            {loadingMessages ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600 text-sm">Cargando mensajes...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((mensaje: any) => (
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
                      <p className="text-xs">{mensaje.mensaje}</p>
                      <p
                        className={cn(
                          "text-xs mt-1 opacity-70",
                          mensaje.remitenteId === user.id
                            ? "text-blue-100"
                            : "text-gray-500"
                        )}
                      >
                        {formatMessageTime(mensaje.fechaEnvio)}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Input para enviar mensajes */}
          <div className="p-3 border-t border-gray-200">
            <div className="flex space-x-2">
              <Textarea
                placeholder="Escribe tu mensaje..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 min-h-[32px] max-h-[80px] resize-none text-sm"
                rows={1}
              />
              <Button
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sendMessageMutation.isPending}
                size="sm"
                className="px-3"
              >
                <Send className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Lista de conversaciones
  return (
    <Card className="w-full">
      <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">Chat con Clientes</CardTitle>
            <p className="text-blue-100 text-xs">
              {isConnected ? "En línea" : "Desconectado"}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary" className="bg-white bg-opacity-20 text-white border-0">
              {conversaciones.length} conversaciones
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {/* Búsqueda */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar conversaciones..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-8 text-sm"
          />
        </div>

        {/* Lista de conversaciones */}
        <ScrollArea className="h-48">
          {loadingConversaciones ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600 text-sm">Cargando conversaciones...</p>
            </div>
          ) : filteredConversaciones.length === 0 ? (
            <div className="text-center py-6">
              <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500 text-sm">
                {searchQuery ? "Sin resultados" : "No hay conversaciones"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredConversaciones.map((conversacion: any) => {
                const conversationUser = getConversationUser(conversacion.conversacionId);
                const hasUnread = conversacion.mensajesNoLeidos > 0;

                return (
                  <div
                    key={conversacion.conversacionId}
                    onClick={() => setSelectedConversation(conversacion.conversacionId)}
                    className={cn(
                      "p-3 rounded-lg cursor-pointer transition-all hover:bg-gray-50 border",
                      hasUnread ? "bg-blue-50 border-blue-200" : "bg-white border-gray-200"
                    )}
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-blue-100 text-blue-600 text-xs">
                          {conversationUser?.nombre?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-medium text-gray-900 truncate text-sm">
                            {conversationUser?.nombre || "Usuario"}
                          </h4>
                          {hasUnread && (
                            <Badge variant="destructive" className="text-xs h-5 px-2">
                              {conversacion.mensajesNoLeidos}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate">
                          {conversacion.ultimoMensaje || "Sin mensajes"}
                        </p>
                        {conversacion.fechaUltimoMensaje && (
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDistanceToNow(new Date(conversacion.fechaUltimoMensaje), {
                              addSuffix: true,
                              locale: es,
                            })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}