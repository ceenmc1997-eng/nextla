import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft, 
  Send, 
  MessageCircle, 
  Users, 
  Search,
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Smile
} from "lucide-react";

interface Conversation {
  conversacionId: string;
  usuario: {
    id: number;
    nombre: string;
    email: string;
  };
  ultimoMensaje: {
    mensaje: string;
    fecha: string;
    leido: boolean;
  };
}

interface Message {
  id: number;
  conversacionId: string;
  remitenteId: number;
  destinatarioId: number;
  mensaje: string;
  tipo: "texto" | "imagen" | "video";
  archivoUrl?: string;
  fechaEnvio: string;
  leido: boolean;
}

export default function TrainerChat() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [ws, setWs] = useState<WebSocket | null>(null);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // WebSocket connection
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const websocket = new WebSocket(wsUrl);

    websocket.onopen = () => {
      console.log('WebSocket conectado');
      setWs(websocket);
    };

    websocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'new_message') {
        queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
        if (selectedConversation && data.conversacionId === selectedConversation) {
          queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedConversation] });
        }
      }
    };

    websocket.onclose = () => {
      console.log('WebSocket desconectado');
    };

    return () => {
      websocket.close();
    };
  }, [queryClient, selectedConversation]);

  // Queries
  const { data: conversaciones = [], isLoading: loadingConversations } = useQuery<Conversation[]>({
    queryKey: ["/api/conversaciones"],
    enabled: !!user
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery<Message[]>({
    queryKey: ["/api/mensajes", selectedConversation],
    enabled: !!selectedConversation,
    refetchInterval: selectedConversation ? 3000 : false // Refetch every 3 seconds when conversation is selected
  });

  // Mutations
  const sendMessageMutation = useMutation({
    mutationFn: async (data: { conversacionId: string; mensaje: string; tipo?: string }) => {
      return await apiRequest("/api/mensajes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversacionId: data.conversacionId,
          destinatarioId: getSelectedUser()?.id,
          mensaje: data.mensaje,
          tipo: data.tipo || "texto"
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setNewMessage("");
      
      // Send WebSocket message
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'new_message',
          conversacionId: selectedConversation,
          from: user.id
        }));
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Error al enviar mensaje",
        variant: "destructive"
      });
    }
  });

  const sendFileMutation = useMutation({
    mutationFn: async (data: { conversacionId: string; file: File }) => {
      const formData = new FormData();
      formData.append('archivo', data.file);
      formData.append('conversacionId', data.conversacionId);
      formData.append('destinatarioId', getSelectedUser()?.id?.toString() || '');
      formData.append('tipo', data.file.type.startsWith('image/') ? 'imagen' : 'video');

      return await apiRequest("/api/mensajes/archivo", {
        method: "POST",
        body: formData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedConversation] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'new_message',
          conversacionId: selectedConversation,
          from: user.id
        }));
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Error al enviar archivo",
        variant: "destructive"
      });
    }
  });

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (selectedConversation) {
      apiRequest(`/api/mensajes/${selectedConversation}/marcar-leidos`, {
        method: "POST"
      });
    }
  }, [selectedConversation]);

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;
    
    sendMessageMutation.mutate({
      conversacionId: selectedConversation,
      mensaje: newMessage.trim()
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && selectedConversation) {
      sendFileMutation.mutate({
        conversacionId: selectedConversation,
        file
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getSelectedUser = () => {
    const conversation = conversaciones.find(c => c.conversacionId === selectedConversation);
    return conversation?.usuario;
  };

  const filteredConversations = conversaciones.filter(conv =>
    conv.usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.usuario.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.ultimoMensaje.mensaje.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/trainer/dashboard")}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Dashboard</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Chat con Clientes</h1>
            <p className="text-gray-600">Comunícate en tiempo real con tus clientes</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
        {/* Conversations List */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <MessageCircle className="w-5 h-5" />
                <span>Conversaciones</span>
              </CardTitle>
              <Badge variant="secondary">
                {conversaciones.length}
              </Badge>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar conversaciones..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-350px)]">
              {loadingConversations ? (
                <div className="p-4 space-y-4">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center space-x-3 p-3 animate-pulse">
                      <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No hay conversaciones</p>
                  <p className="text-sm">Las conversaciones aparecerán aquí cuando los clientes te escriban</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredConversations.map((conversation) => (
                    <div
                      key={conversation.conversacionId}
                      className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                        selectedConversation === conversation.conversacionId ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                      }`}
                      onClick={() => setSelectedConversation(conversation.conversacionId)}
                    >
                      <div className="flex items-start space-x-3">
                        <Avatar>
                          <AvatarFallback>
                            {conversation.usuario.nombre.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="font-medium text-sm truncate">
                              {conversation.usuario.nombre}
                            </h3>
                            <span className="text-xs text-gray-500">
                              {formatDistanceToNow(new Date(conversation.ultimoMensaje.fecha), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </span>
                          </div>
                          
                          <p className="text-xs text-gray-600 mb-1">{conversation.usuario.email}</p>
                          
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-gray-700 truncate">
                              {conversation.ultimoMensaje.mensaje}
                            </p>
                            {!conversation.ultimoMensaje.leido && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Chat Messages */}
        <Card className="lg:col-span-2 flex flex-col">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarFallback>
                        {getSelectedUser()?.nombre.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-medium">{getSelectedUser()?.nombre}</h3>
                      <p className="text-sm text-gray-600">{getSelectedUser()?.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm">
                      <Phone className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Video className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {/* Messages */}
              <CardContent className="flex-1 p-0">
                <ScrollArea className="h-[calc(100vh-450px)] p-4">
                  {loadingMessages ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className={`flex ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
                          <div className="max-w-xs p-3 rounded-lg bg-gray-200 animate-pulse">
                            <div className="h-4 bg-gray-300 rounded mb-2"></div>
                            <div className="h-3 bg-gray-300 rounded w-3/4"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-500">
                      <div className="text-center">
                        <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <p>No hay mensajes en esta conversación</p>
                        <p className="text-sm">Envía un mensaje para comenzar</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.remitenteId === user.id ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-xs lg:max-w-md p-3 rounded-lg ${
                              message.remitenteId === user.id
                                ? 'bg-blue-500 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            {message.tipo === 'imagen' && message.archivoUrl && (
                              <img 
                                src={message.archivoUrl} 
                                alt="Imagen" 
                                className="w-full rounded mb-2"
                              />
                            )}
                            
                            {message.tipo === 'video' && message.archivoUrl && (
                              <video 
                                src={message.archivoUrl} 
                                controls 
                                className="w-full rounded mb-2"
                              />
                            )}
                            
                            {message.mensaje && (
                              <p className="break-words">{message.mensaje}</p>
                            )}
                            
                            <p
                              className={`text-xs mt-1 ${
                                message.remitenteId === user.id ? 'text-blue-100' : 'text-gray-500'
                              }`}
                            >
                              {formatDistanceToNow(new Date(message.fechaEnvio), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>
              </CardContent>

              {/* Message Input */}
              <div className="border-t p-4">
                <div className="flex items-end space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sendFileMutation.isPending}
                  >
                    <Paperclip className="w-4 h-4" />
                  </Button>
                  
                  <div className="flex-1">
                    <Textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Escribe un mensaje..."
                      className="min-h-[40px] max-h-32 resize-none"
                      rows={1}
                    />
                  </div>
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sendMessageMutation.isPending}
                    className="bg-blue-500 hover:bg-blue-600"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Selecciona una conversación
                </h3>
                <p>Elige una conversación de la lista para comenzar a chatear</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}