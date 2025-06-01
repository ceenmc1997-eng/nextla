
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
  MoreVertical,
  ArrowLeft,
  Image as ImageIcon,
  File,
  Check,
  CheckCheck
} from "lucide-react";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";

interface Conversacion {
  conversacionId: string;
  usuario: {
    id: number;
    nombre: string;
    apellido: string;
    email: string;
  };
  ultimoMensaje: string;
  fechaUltimoMensaje: string;
  tipo: string;
  archivoUrl?: string;
  mensajesNoLeidos: number;
}

interface Mensaje {
  id: number;
  conversacionId: string;
  remitenteId: number;
  destinatarioId: number;
  mensaje?: string;
  tipo: string;
  archivoUrl?: string;
  nombreArchivo?: string;
  tamañoArchivo?: number;
  fechaEnvio: string;
  leido: boolean;
}

export default function CoachPage() {
  const { user } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [conversacionSeleccionada, setConversacionSeleccionada] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Si el usuario no es entrenador, mostrar página de chat normal
  const esEntrenador = user?.rol === "entrenador";
  const conversationId = esEntrenador ? conversacionSeleccionada : `${user?.id}-1`;

  const { sendMessage, lastMessage } = useWebSocket(user?.id);

  // Query para conversaciones (solo entrenadores)
  const { data: conversaciones, isLoading: loadingConversaciones } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: esEntrenador,
  });

  // Query para mensajes de la conversación seleccionada
  const { data: messages, isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", conversationId],
    enabled: !!conversationId
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
      setMessage("");
      setArchivoSeleccionado(null);
      
      // Enviar por WebSocket
      if (sendMessage) {
        sendMessage({
          type: "chat_message",
          conversacionId: conversationId!,
          destinatarioId: newMessage.destinatarioId,
          mensaje: newMessage
        });
      }
    }
  });

  // Mutation para subir archivos
  const uploadFileMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiRequest("POST", "/api/chat/upload", formData, false);
      return await res.json();
    }
  });

  // Marcar mensajes como leídos
  const markAsReadMutation = useMutation({
    mutationFn: async (conversacionId: string) => {
      await apiRequest("PUT", `/api/mensajes/${conversacionId}/leer`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
    }
  });

  // Efectos
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (lastMessage?.type === "new_message" && lastMessage.mensaje.conversacionId === conversationId) {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", conversationId] });
      if (esEntrenador) {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      }
    }
  }, [lastMessage, conversationId]);

  useEffect(() => {
    if (conversationId && messages?.length > 0) {
      markAsReadMutation.mutate(conversationId);
    }
  }, [conversationId, messages]);

  // Funciones
  const handleSendMessage = async () => {
    if (!conversationId) return;

    if (archivoSeleccionado) {
      try {
        const uploadResult = await uploadFileMutation.mutateAsync(archivoSeleccionado);
        
        const [usuarioId, entrenadorId] = conversationId.split("-").map(Number);
        const destinatarioId = user?.id === usuarioId ? entrenadorId : usuarioId;

        await sendMessageMutation.mutateAsync({
          conversacionId: conversationId,
          destinatarioId,
          mensaje: uploadResult.nombre || "Archivo adjunto",
          tipo: uploadResult.tipo,
          archivoUrl: uploadResult.url,
          nombreArchivo: uploadResult.nombre,
          tamañoArchivo: uploadResult.tamaño
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "No se pudo enviar el archivo",
          variant: "destructive"
        });
      }
    } else if (message.trim()) {
      const [usuarioId, entrenadorId] = conversationId.split("-").map(Number);
      const destinatarioId = user?.id === usuarioId ? entrenadorId : usuarioId;

      await sendMessageMutation.mutateAsync({
        conversacionId: conversationId,
        destinatarioId,
        mensaje: message.trim(),
        tipo: "texto"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setArchivoSeleccionado(file);
    }
  };

  const formatMessageTime = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return format(messageDate, "HH:mm");
    } else if (isYesterday(messageDate)) {
      return "Ayer";
    } else {
      return format(messageDate, "dd/MM");
    }
  };

  const formatLastMessageTime = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return format(messageDate, "HH:mm");
    } else if (isYesterday(messageDate)) {
      return "Ayer";
    } else {
      return format(messageDate, "dd/MM");
    }
  };

  // Si es entrenador y no hay conversación seleccionada, mostrar lista
  if (esEntrenador && !conversacionSeleccionada) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader title="Mi Coach" />
        
        <div className="pb-20">
          <div className="bg-white border-b border-gray-200 p-4">
            <h2 className="text-lg font-semibold text-gray-900">Conversaciones</h2>
            <p className="text-sm text-gray-500">Chats con tus usuarios</p>
          </div>

          {loadingConversaciones ? (
            <div className="p-4 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-3 p-4 bg-white rounded-lg">
                  <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {conversaciones?.map((conv: Conversacion) => (
                <div
                  key={conv.conversacionId}
                  onClick={() => setConversacionSeleccionada(conv.conversacionId)}
                  className="flex items-center space-x-3 p-4 bg-white rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-blue-100 text-blue-600">
                      {conv.usuario?.nombre?.[0]}{conv.usuario?.apellido?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-gray-900 truncate">
                        {conv.usuario?.nombre} {conv.usuario?.apellido}
                      </h3>
                      <span className="text-xs text-gray-500">
                        {formatLastMessageTime(conv.fechaUltimoMensaje)}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600 truncate">
                        {conv.tipo === "imagen" ? "📷 Imagen" :
                         conv.tipo === "video" ? "🎥 Video" :
                         conv.ultimoMensaje}
                      </p>
                      {conv.mensajesNoLeidos > 0 && (
                        <Badge className="bg-blue-600 text-white text-xs min-w-[20px] h-5 rounded-full flex items-center justify-center">
                          {conv.mensajesNoLeidos}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              {conversaciones?.length === 0 && (
                <div className="text-center py-12">
                  <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No hay conversaciones aún</p>
                </div>
              )}
            </div>
          )}
        </div>

        <BottomNavigation currentPath={location} />
      </div>
    );
  }

  // Vista de chat individual
  const conversacionActual = conversaciones?.find((c: Conversacion) => c.conversacionId === conversacionSeleccionada);
  const headerTitle = esEntrenador && conversacionActual 
    ? `${conversacionActual.usuario.nombre} ${conversacionActual.usuario.apellido}`
    : "Mi Coach";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header del chat */}
      <div className="bg-white border-b border-gray-200 p-4 flex items-center space-x-3">
        {esEntrenador && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConversacionSeleccionada(null)}
            className="rounded-full p-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        )}
        
        <Avatar className="w-10 h-10">
          <AvatarFallback className="bg-blue-100 text-blue-600">
            {esEntrenador && conversacionActual 
              ? `${conversacionActual.usuario.nombre[0]}${conversacionActual.usuario.apellido[0]}`
              : "CT"
            }
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <h3 className="font-medium text-gray-900">{headerTitle}</h3>
          <p className="text-xs text-green-600">En línea</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" className="rounded-full p-2">
            <Phone className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full p-2">
            <Video className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="sm" className="rounded-full p-2">
            <MoreVertical className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Mensajes */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loadingMessages ? (
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                <div className="animate-pulse">
                  <div className={`h-10 w-48 rounded-2xl ${i % 2 === 0 ? 'bg-gray-300' : 'bg-blue-300'}`}></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          messages?.map((mensaje: Mensaje) => (
            <div
              key={mensaje.id}
              className={`flex ${mensaje.remitenteId === user?.id ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                mensaje.remitenteId === user?.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-900 border border-gray-200'
              }`}>
                {mensaje.tipo === "imagen" && mensaje.archivoUrl && (
                  <div className="mb-2">
                    <img 
                      src={mensaje.archivoUrl} 
                      alt={mensaje.nombreArchivo} 
                      className="w-full h-40 object-cover rounded-lg"
                    />
                  </div>
                )}
                
                {mensaje.tipo === "video" && mensaje.archivoUrl && (
                  <div className="mb-2">
                    <video 
                      src={mensaje.archivoUrl} 
                      controls 
                      className="w-full h-40 rounded-lg"
                    />
                  </div>
                )}
                
                {mensaje.mensaje && (
                  <p className="text-sm leading-relaxed break-words">
                    {mensaje.mensaje}
                  </p>
                )}
                
                <div className={`flex items-center justify-between mt-1 space-x-2 ${
                  mensaje.remitenteId === user?.id ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  <span className="text-xs">
                    {formatMessageTime(mensaje.fechaEnvio)}
                  </span>
                  {mensaje.remitenteId === user?.id && (
                    <div className="text-xs">
                      {mensaje.leido ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Archivo seleccionado preview */}
      {archivoSeleccionado && (
        <div className="px-4 py-2 bg-blue-50 border-t border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                {archivoSeleccionado.type.startsWith('image/') ? 
                  <ImageIcon className="w-4 h-4 text-blue-600" /> : 
                  <File className="w-4 h-4 text-blue-600" />
                }
              </div>
              <div>
                <p className="text-sm font-medium text-blue-900">{archivoSeleccionado.name}</p>
                <p className="text-xs text-blue-600">
                  {(archivoSeleccionado.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setArchivoSeleccionado(null)}
              className="text-blue-600"
            >
              ✕
            </Button>
          </div>
        </div>
      )}

      {/* Input de mensaje */}
      <div className="px-4 py-4 bg-white border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          
          <Button 
            variant="ghost" 
            size="sm" 
            className="rounded-full flex-shrink-0"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip className="w-4 h-4" />
          </Button>
          
          <div className="flex-1 relative">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Escribe un mensaje..."
              className="pr-12 rounded-full border-gray-300 focus:border-blue-500"
              disabled={sendMessageMutation.isPending || uploadFileMutation.isPending}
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
            disabled={(!message.trim() && !archivoSeleccionado) || sendMessageMutation.isPending || uploadFileMutation.isPending}
            size="sm"
            className="rounded-full bg-blue-600 hover:bg-blue-700 text-white flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <BottomNavigation currentPath={location} />
    </div>
  );
}
