import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  Send, 
  Users, 
  MessageCircle, 
  Search,
  ChevronRight,
  Clock,
  CheckCheck
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface TrainerChatInterfaceProps {
  onBack?: () => void;
}

export default function TrainerChatInterface({ onBack }: TrainerChatInterfaceProps) {
  const { user } = useAuth();
  const [conversacionSeleccionada, setConversacionSeleccionada] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // WebSocket connection
  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user?.id);

  // Queries
  const { data: conversaciones = [], isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador",
    refetchInterval: 10000
  });

  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", conversacionSeleccionada],
    enabled: !!conversacionSeleccionada && !!user,
    refetchInterval: 5000
  });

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

  const handleClientClick = (clienteId: number) => {
    const conversationId = `${clienteId}-${user?.id}`;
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

  // Si hay una conversación seleccionada, mostrar el chat individual
  if (conversacionSeleccionada) {
    const [usuarioId] = conversacionSeleccionada.split("-").map(Number);
    const usuario = usuarios.find((u: any) => u.id === usuarioId);

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header del chat */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white sticky top-0 z-10">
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
                    {usuario?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div>
                <h3 className="font-bold">{usuario?.nombre || "Usuario"}</h3>
                <p className="text-sm text-blue-100">
                  {getStatusText(false, usuario?.createdAt)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingMessages ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-gray-500 mt-8">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No hay mensajes aún</p>
              <p className="text-sm">Envía el primer mensaje para comenzar la conversación</p>
            </div>
          ) : (
            messages.map((msg: any) => (
              <div
                key={msg.id}
                className={`flex ${msg.remitenteId === user?.id ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                    msg.remitenteId === user?.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-900 shadow-sm border'
                  }`}
                >
                  <p className="text-sm">{msg.mensaje}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className={`text-xs ${
                      msg.remitenteId === user?.id ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {formatMessageTime(msg.fechaEnvio)}
                    </p>
                    {msg.remitenteId === user?.id && (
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
        <div className="p-4 bg-white border-t">
          <div className="flex space-x-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Escribe un mensaje..."
              className="flex-1"
              disabled={sendMessageMutation.isPending}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Lista de conversaciones
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {onBack && (
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 p-2"
                onClick={onBack}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <div>
              <h2 className="text-xl font-bold">Chat del Entrenador</h2>
              <p className="text-blue-100 text-sm">Gestiona las conversaciones con tus clientes</p>
            </div>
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

      {/* Lista de conversaciones */}
      <div className="px-4 pb-20">
        {loadingConversaciones || loadingUsuarios ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="bg-white shadow-sm animate-pulse">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : conversaciones.length === 0 ? (
          <Card className="bg-white shadow-sm">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No hay conversaciones
              </h3>
              <p className="text-gray-500 mb-4">
                Cuando los usuarios te escriban, verás sus conversaciones aquí
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {conversaciones
              .filter((conv: any) => 
                !searchQuery || 
                conv.usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                conv.usuario.email.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((conversacion: any) => (
                <Card 
                  key={conversacion.conversacionId}
                  className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleClientClick(conversacion.usuario.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="bg-gradient-to-br from-blue-400 to-purple-500 text-white">
                              {conversacion.usuario.nombre?.charAt(0)?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-semibold text-gray-900">
                              {conversacion.usuario.nombre}
                            </h4>
                            <Badge variant="secondary" className="text-xs">
                              {conversacion.usuario.objetivo}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500">
                            {conversacion.usuario.email}
                          </p>
                          {conversacion.ultimoMensaje && (
                            <p className="text-sm text-gray-600 mt-1 truncate max-w-xs">
                              {conversacion.ultimoMensaje}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <ChevronRight className="w-5 h-5 text-gray-400" />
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
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}