
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { 
  Headphones,
  MessageCircle,
  Send,
  ArrowLeft,
  Search,
  Clock,
  CheckCircle,
  AlertCircle,
  User,
  Filter,
  RefreshCw,
  Phone,
  Mail
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";

type TicketStatus = "abierto" | "en_progreso" | "resuelto" | "cerrado";
type TicketPriority = "baja" | "media" | "alta" | "urgente";

interface Ticket {
  id: string;
  conversacionId: string;
  usuario: {
    id: number;
    nombre: string;
    email: string;
    telefono?: string;
    objetivo?: string;
  };
  status: TicketStatus;
  priority: TicketPriority;
  subject: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  assignedTo?: number;
  createdAt: string;
  updatedAt: string;
}

export default function TrainerSupport() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedTicket, setSelectedTicket] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">("all");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // WebSocket connection
  const { sendMessage: sendWebSocketMessage, isConnected } = useWebSocket(user.id);

  // Queries para obtener tickets (usando las conversaciones existentes)
  const { data: conversaciones = [], isLoading: loadingTickets, refetch: refetchTickets } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador",
    refetchInterval: 30000
  });

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["/api/mensajes", selectedTicket],
    enabled: !!selectedTicket && !!user,
    refetchInterval: 5000
  });

  // Mutation para enviar mensajes
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      const res = await apiRequest("POST", "/api/mensajes", messageData);
      return await res.json();
    },
    onSuccess: (newMessage) => {
      queryClient.invalidateQueries({ queryKey: ["/api/mensajes", selectedTicket] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversaciones"] });
      setMessage("");

      // Enviar por WebSocket
      if (sendWebSocketMessage && isConnected && selectedTicket) {
        const [usuarioId] = selectedTicket.split("-").map(Number);
        sendWebSocketMessage({
          type: "chat_message",
          conversacionId: selectedTicket,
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

  // Convertir conversaciones a tickets
  const tickets: Ticket[] = conversaciones.map((conv: any) => ({
    id: conv.conversacionId,
    conversacionId: conv.conversacionId,
    usuario: conv.usuario,
    status: getTicketStatus(conv),
    priority: getTicketPriority(conv),
    subject: `Consulta de ${conv.usuario.nombre}`,
    lastMessage: conv.ultimoMensaje || "Sin mensajes",
    lastMessageTime: conv.fechaUltimoMensaje || conv.usuario.createdAt,
    unreadCount: conv.mensajesNoLeidos || 0,
    assignedTo: user.id,
    createdAt: conv.usuario.createdAt,
    updatedAt: conv.fechaUltimoMensaje || conv.usuario.createdAt
  }));

  function getTicketStatus(conv: any): TicketStatus {
    if (conv.mensajesNoLeidos > 0) return "abierto";
    if (conv.ultimoMensaje) return "en_progreso";
    return "abierto";
  }

  function getTicketPriority(conv: any): TicketPriority {
    if (conv.mensajesNoLeidos > 5) return "alta";
    if (conv.mensajesNoLeidos > 2) return "media";
    return "baja";
  }

  const getStatusColor = (status: TicketStatus) => {
    switch (status) {
      case "abierto": return "bg-red-100 text-red-700 border-red-200";
      case "en_progreso": return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "resuelto": return "bg-green-100 text-green-700 border-green-200";
      case "cerrado": return "bg-gray-100 text-gray-700 border-gray-200";
      default: return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getPriorityColor = (priority: TicketPriority) => {
    switch (priority) {
      case "urgente": return "bg-red-500";
      case "alta": return "bg-orange-500";
      case "media": return "bg-yellow-500";
      case "baja": return "bg-green-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusIcon = (status: TicketStatus) => {
    switch (status) {
      case "abierto": return <AlertCircle className="w-4 h-4" />;
      case "en_progreso": return <Clock className="w-4 h-4" />;
      case "resuelto": return <CheckCircle className="w-4 h-4" />;
      case "cerrado": return <CheckCircle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = !searchQuery || 
      ticket.usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.usuario.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.subject.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const handleSendMessage = async () => {
    if (!message.trim() || !selectedTicket || !user) return;

    const [usuarioId] = selectedTicket.split("-").map(Number);
    const messageData = {
      conversacionId: selectedTicket,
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

  const handleTicketClick = (ticketId: string) => {
    setSelectedTicket(ticketId);
  };

  const handleBackToList = () => {
    setSelectedTicket(null);
  };

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Estadísticas
  const stats = {
    total: tickets.length,
    abiertos: tickets.filter(t => t.status === "abierto").length,
    enProgreso: tickets.filter(t => t.status === "en_progreso").length,
    resueltos: tickets.filter(t => t.status === "resuelto").length,
    sinLeer: tickets.reduce((acc, t) => acc + t.unreadCount, 0)
  };

  if (selectedTicket) {
    const ticket = tickets.find(t => t.id === selectedTicket);
    if (!ticket) return null;

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        {/* Header del ticket */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 text-white sticky top-0 z-10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white hover:bg-opacity-20 p-2"
                onClick={handleBackToList}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <Headphones className="w-6 h-6" />
              <div>
                <h3 className="font-bold">Ticket #{ticket.id.slice(-6)}</h3>
                <p className="text-sm text-purple-100">{ticket.subject}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="secondary" className={getStatusColor(ticket.status)}>
                {getStatusIcon(ticket.status)}
                <span className="ml-1 capitalize">{ticket.status.replace("_", " ")}</span>
              </Badge>
            </div>
          </div>
          
          {/* Información del usuario */}
          <div className="bg-white bg-opacity-20 rounded-lg p-3">
            <div className="flex items-center space-x-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-gray-600 text-white">
                  {ticket.usuario.nombre?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h4 className="font-semibold">{ticket.usuario.nombre}</h4>
                <div className="flex items-center space-x-4 text-sm text-purple-100">
                  <div className="flex items-center space-x-1">
                    <Mail className="w-3 h-3" />
                    <span>{ticket.usuario.email}</span>
                  </div>
                  {ticket.usuario.telefono && (
                    <div className="flex items-center space-x-1">
                      <Phone className="w-3 h-3" />
                      <span>{ticket.usuario.telefono}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className={`w-3 h-3 rounded-full ${getPriorityColor(ticket.priority)}`}></div>
            </div>
          </div>
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loadingMessages ? (
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-gray-500 mt-8">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No hay mensajes en este ticket</p>
              <p className="text-sm">Envía el primer mensaje para comenzar la atención</p>
            </div>
          ) : (
            messages.map((msg: any) => (
              <div
                key={msg.id}
                className={`flex ${msg.remitenteId === user.id ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                    msg.remitenteId === user.id
                      ? 'bg-purple-600 text-white rounded-br-md'
                      : 'bg-white text-gray-900 shadow-sm border rounded-bl-md'
                  }`}
                >
                  <p className="text-sm">{msg.mensaje}</p>
                  <p className={`text-xs mt-1 ${
                    msg.remitenteId === user.id ? 'text-purple-100' : 'text-gray-500'
                  }`}>
                    {formatMessageTime(msg.fechaEnvio)}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input para enviar mensajes */}
        <div className="p-4 bg-white border-t">
          <div className="flex space-x-2">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Responder al ticket..."
              className="flex-1 min-h-[40px] resize-none"
              disabled={sendMessageMutation.isPending}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="bg-purple-600 hover:bg-purple-700 self-end"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center space-x-3 mb-4">
                <Headphones className="w-8 h-8" />
                <div>
                  <h2 className="text-2xl font-bold">Centro de Soporte</h2>
                  <p className="text-purple-100">Sistema de tickets y atención al cliente</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Tickets Abiertos</p>
                      <p className="text-xl font-bold">{stats.abiertos}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Sin Leer</p>
                      <p className="text-xl font-bold">{stats.sinLeer}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Estadísticas rápidas */}
        <section className="px-4 mb-6">
          <div className="grid grid-cols-4 gap-3">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-500">Total</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-red-600">{stats.abiertos}</p>
                <p className="text-xs text-gray-500">Abiertos</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-yellow-600">{stats.enProgreso}</p>
                <p className="text-xs text-gray-500">En Progreso</p>
              </CardContent>
            </Card>
            <Card className="bg-white shadow-sm">
              <CardContent className="p-3 text-center">
                <p className="text-lg font-bold text-green-600">{stats.resueltos}</p>
                <p className="text-xs text-gray-500">Resueltos</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Filtros y búsqueda */}
        <section className="px-4 mb-6">
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar tickets por cliente, email o asunto..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TicketStatus | "all")}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Todos los estados</option>
                <option value="abierto">Abiertos</option>
                <option value="en_progreso">En Progreso</option>
                <option value="resuelto">Resueltos</option>
                <option value="cerrado">Cerrados</option>
              </select>
              <select 
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | "all")}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Todas las prioridades</option>
                <option value="urgente">Urgente</option>
                <option value="alta">Alta</option>
                <option value="media">Media</option>
                <option value="baja">Baja</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchTickets()}
                disabled={loadingTickets}
              >
                <RefreshCw className={cn("w-4 h-4", loadingTickets && "animate-spin")} />
              </Button>
            </div>
          </div>
        </section>

        {/* Lista de tickets */}
        <section className="px-4 mb-6">
          {loadingTickets ? (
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
          ) : filteredTickets.length === 0 ? (
            <Card className="bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Headphones className="w-8 h-8 text-purple-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No hay tickets
                </h3>
                <p className="text-gray-500">
                  {searchQuery || statusFilter !== "all" || priorityFilter !== "all" 
                    ? "No se encontraron tickets con los filtros aplicados"
                    : "Los tickets de soporte aparecerán aquí cuando los clientes envíen mensajes"
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredTickets.map((ticket) => (
                <Card 
                  key={ticket.id}
                  className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer border-l-4"
                  style={{ borderLeftColor: getPriorityColor(ticket.priority).replace('bg-', '#') }}
                  onClick={() => handleTicketClick(ticket.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="bg-gradient-to-br from-purple-400 to-blue-500 text-white">
                              {ticket.usuario.nombre?.charAt(0)?.toUpperCase() || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          {ticket.unreadCount > 0 && (
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-bold">
                                {ticket.unreadCount > 9 ? '9+' : ticket.unreadCount}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-semibold text-gray-900">
                              #{ticket.id.slice(-6)}
                            </h4>
                            <Badge variant="secondary" className={getStatusColor(ticket.status) + " text-xs"}>
                              {getStatusIcon(ticket.status)}
                              <span className="ml-1 capitalize">{ticket.status.replace("_", " ")}</span>
                            </Badge>
                          </div>
                          <p className="text-sm font-medium text-gray-900 mb-1">{ticket.usuario.nombre}</p>
                          <p className="text-sm text-gray-500 truncate max-w-xs">{ticket.lastMessage}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDistanceToNow(new Date(ticket.lastMessageTime), { 
                              addSuffix: true, 
                              locale: es 
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`w-3 h-3 rounded-full ${getPriorityColor(ticket.priority)} mb-2`}></div>
                        {ticket.unreadCount > 0 && (
                          <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">
                            Nuevo
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/support" />
    </div>
  );
}
