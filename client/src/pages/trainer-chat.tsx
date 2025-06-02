import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Users, ArrowLeft, Send, Search } from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

export default function TrainerChat() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // WebSocket connection
  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user?.id || 0);

  // Verificar autenticación y rol
  useEffect(() => {
    if (!user) {
      setLocation("/auth");
      return;
    }
    
    if (user.rol !== "entrenador") {
      setLocation("/dashboard");
      return;
    }
  }, [user, setLocation]);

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

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (user.rol !== "entrenador") {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Acceso denegado. Solo entrenadores pueden acceder a esta página.</p>
        </div>
      </div>
    );
  }

  if (selectedConversation) {
    const conversationUser = getConversationUser(selectedConversation);
    
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header del chat */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white hover:bg-opacity-20 p-2"
              onClick={() => setSelectedConversation(null)}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-gray-600 text-white text-xs">
                {conversationUser?.nombre?.charAt(0)?.toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-bold">{conversationUser?.nombre || "Usuario"}</h3>
              <p className="text-blue-100 text-sm">
                {isConnected ? "En línea" : "Desconectado"}
              </p>
            </div>
          </div>
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full p-4 space-y-4">
            {loadingMessages ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">Cargando mensajes...</p>
              </div>
            ) : (
              <div className="space-y-4">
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
                        "max-w-[70%] rounded-lg p-3 text-sm",
                        mensaje.remitenteId === user.id
                          ? "bg-blue-600 text-white"
                          : "bg-white text-gray-900 border border-gray-200"
                      )}
                    >
                      <p>{mensaje.mensaje}</p>
                      <p
                        className={cn(
                          "text-xs mt-1",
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
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Input para enviar mensajes */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="flex space-x-2">
            <Textarea
              placeholder="Escribe tu mensaje..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1 min-h-[40px] max-h-[120px] resize-none"
              rows={1}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || sendMessageMutation.isPending}
              className="px-4"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <TrainerBottomNavigation currentPath="/trainer-chat" />
      </div>
    );
  }

  // Lista de conversaciones
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Chat del Entrenador</h2>
            <p className="text-blue-100 text-sm">
              Gestiona las conversaciones con tus clientes
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-blue-100">
              {isConnected ? "En línea" : "Desconectado"}
            </p>
          </div>
        </div>
      </div>

      {/* Búsqueda */}
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar conversaciones..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="px-4 mb-4">
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mx-auto mb-2">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{conversaciones.length}</div>
              <div className="text-sm text-gray-500">Conversaciones</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-lg mx-auto mb-2">
                <MessageCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {conversaciones.reduce((total: number, conv: any) => total + (conv.mensajesNoLeidos || 0), 0)}
              </div>
              <div className="text-sm text-gray-500">No leídos</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Lista de conversaciones */}
      <div className="px-4 space-y-3">
        {loadingConversaciones ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Cargando conversaciones...</p>
          </div>
        ) : filteredConversaciones.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchQuery ? "Sin resultados" : "No hay conversaciones"}
              </h3>
              <p className="text-gray-500">
                {searchQuery
                  ? "No se encontraron conversaciones que coincidan con tu búsqueda"
                  : "Cuando los usuarios te escriban, verás sus conversaciones aquí"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredConversaciones.map((conversacion: any) => {
            const conversationUser = getConversationUser(conversacion.conversacionId);
            const hasUnread = conversacion.mensajesNoLeidos > 0;

            return (
              <Card
                key={conversacion.conversacionId}
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md",
                  hasUnread ? "ring-2 ring-blue-500 ring-opacity-50" : ""
                )}
                onClick={() => setSelectedConversation(conversacion.conversacionId)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-blue-100 text-blue-600">
                        {conversationUser?.nombre?.charAt(0)?.toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="font-semibold text-gray-900 truncate">
                          {conversationUser?.nombre || "Usuario"}
                        </h4>
                        {hasUnread && (
                          <Badge variant="destructive" className="text-xs">
                            {conversacion.mensajesNoLeidos}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">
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
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <TrainerBottomNavigation currentPath="/trainer-chat" />
    </div>
  );
}