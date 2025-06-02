import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  MessageCircle,
  Dumbbell,
  Apple,
  Calendar,
  Mail,
  Phone,
  Target,
  Award,
  Activity,
  TrendingUp,
  TrendingDown,
  Clock,
  User,
  Zap,
  Eye,
  X
} from "lucide-react";
import { ChatNotificationBadge } from "@/components/chat-notification-badge";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import type { User as UserType, Rutina, Dieta } from "../../../shared/schema";

export default function TrainerUsersPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "pending">("all");
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [assignmentType, setAssignmentType] = useState<"routine" | "diet">("routine");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedUserProfile, setSelectedUserProfile] = useState<UserType | null>(null);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: usuarios = [], isLoading: loadingUsers } = useQuery<UserType[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    refetchInterval: 30000 // Actualizar cada 30 segundos
  });

  const { data: rutinas = [] } = useQuery<Rutina[]>({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  const { data: dietas = [] } = useQuery<Dieta[]>({
    queryKey: ["/api/dietas"],
    enabled: !!user
  });

  // Obtener datos de progreso del usuario seleccionado
  const { data: userProgress = [], refetch: refetchProgress } = useQuery({
    queryKey: ["/api/progreso", selectedUserProfile?.id],
    enabled: !!selectedUserProfile?.id,
    refetchInterval: 10000, // Refrescar cada 10 segundos
    refetchOnWindowFocus: true,
    staleTime: 0, // Considerar datos como obsoletos inmediatamente
    queryFn: async () => {
      console.log("Fetching progress for user:", selectedUserProfile?.id);
      const response = await apiRequest(`/api/progreso/${selectedUserProfile?.id}`);
      console.log("Progress data received:", response);
      return response;
    }
  });

  // Obtener rutinas asignadas del usuario seleccionado
  const { data: userRoutines = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", selectedUserProfile?.id],
    enabled: !!selectedUserProfile?.id,
    queryFn: async () => {
      const response = await apiRequest(`/api/rutinas/usuario/${selectedUserProfile?.id}`);
      return response;
    }
  });

  // Obtener dietas asignadas del usuario seleccionado
  const { data: userDiets = [] } = useQuery({
    queryKey: ["/api/dietas/usuario", selectedUserProfile?.id],
    enabled: !!selectedUserProfile?.id,
    queryFn: async () => {
      const response = await apiRequest(`/api/dietas/usuario/${selectedUserProfile?.id}`);
      return response;
    }
  });

  // Query para obtener mensajes no leídos de todos los usuarios
  const { data: unreadMessagesData = {} } = useQuery({
    queryKey: ["/api/mensajes/no-leidos-todos"],
    queryFn: async () => {
      const response = await apiRequest("/api/mensajes/no-leidos-todos");
      return response;
    },
    enabled: !!user,
    refetchInterval: 3000, // Actualizar cada 3 segundos
    refetchIntervalInBackground: true,
    staleTime: 0, // Considerar datos como obsoletos inmediatamente
  });

  // WebSocket para actualizaciones en tiempo real
  const { lastMessage } = useWebSocket(user?.id);

  // Actualizar conteos cuando llegan nuevos mensajes via WebSocket
  useEffect(() => {
    if (lastMessage && lastMessage.type === "new_message") {
      console.log("Nuevo mensaje detectado via WebSocket, invalidando queries...");
      // Invalidar inmediatamente la query de mensajes no leídos
      queryClient.invalidateQueries({
        queryKey: ["/api/mensajes/no-leidos-todos"]
      });
    }
  }, [lastMessage, queryClient]);

  // Filtrar usuarios (solo mostrar usuarios, no entrenadores)
  const filteredUsers = usuarios.filter(usuario => {
    if (usuario.rol === "entrenador") return false;

    const matchesSearch = usuario.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         usuario.email?.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

  // Mutations para asignaciones
  const assignRoutineMutation = useMutation({
    mutationFn: async ({ rutinaId, usuarioIds }: { rutinaId: number; usuarioIds: number[] }) => {
      const promises = usuarioIds.map(usuarioId =>
        apiRequest("/api/rutinas/asignar", {
          method: "POST",
          body: JSON.stringify({
            usuarioId,
            rutinaId,
            entrenadorId: user.id
          })
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, { usuarioIds }) => {
      toast({
        title: "Rutina asignada",
        description: `Rutina asignada exitosamente a ${usuarioIds.length} usuario(s)`
      });
      setSelectedUsers([]);
      setShowAssignDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la rutina",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async ({ dietaId, usuarioIds }: { dietaId: number; usuarioIds: number[] }) => {
      const promises = usuarioIds.map(usuarioId =>
        apiRequest("/api/dietas/asignar", {
          method: "POST",
          body: JSON.stringify({
            usuarioId,
            dietaId,
            entrenadorId: user.id
          })
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, { usuarioIds }) => {
      toast({
        title: "Dieta asignada",
        description: `Dieta asignada exitosamente a ${usuarioIds.length} usuario(s)`
      });
      setSelectedUsers([]);
      setShowAssignDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  const handleUserSelect = (userId: number) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(u => u.id));
    }
  };

  const handleAssignContent = (contentId: number) => {
    if (assignmentType === "routine") {
      assignRoutineMutation.mutate({ rutinaId: contentId, usuarioIds: selectedUsers });
    } else {
      assignDietMutation.mutate({ dietaId: contentId, usuarioIds: selectedUsers });
    }
  };

  const handleViewProfile = (usuario: UserType) => {
    setSelectedUserProfile(usuario);
    setShowProfileModal(true);

    // Refrescar datos del progreso cuando se abra el modal
    setTimeout(() => {
      queryClient.invalidateQueries({
        queryKey: ["/api/progreso", usuario.id]
      });
    }, 100);
  };

  const handleChatWithUser = (usuarioId: number) => {
    const conversacionId = `${usuarioId}-${user.id}`;
    setLocation(`/coach?conversacion=${conversacionId}&cliente=${usuarioId}`);
  };

  const activeUsers = usuarios.filter(u => u.registroCompleto && u.rol !== "entrenador");
  const pendingUsers = usuarios.filter(u => !u.registroCompleto && u.rol !== "entrenador");
  const totalUsers = usuarios.filter(u => u.rol !== "entrenador");

  // Calcular estadísticas en tiempo real
  const stats = {
    total: totalUsers.length,
    activos: activeUsers.length,
    pendientes: pendingUsers.length,
    nuevosHoy: totalUsers.filter(u => {
      const createdDate = new Date(u.createdAt);
      const today = new Date();
      return createdDate.toDateString() === today.toDateString();
    }).length
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header con estadísticas mejoradas */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-3xl p-6 text-white relative overflow-hidden">
            <div className="absolute inset-0 bg-black bg-opacity-10"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Mis Clientes</h1>
                  <p className="text-blue-100">Gestiona y supervisa el progreso de tus usuarios</p>
                </div>
                <div className="w-20 h-20 bg-white bg-opacity-20 rounded-3xl flex items-center justify-center backdrop-blur-sm">
                  <Users className="w-10 h-10" />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white bg-opacity-20 rounded-2xl p-4 text-center backdrop-blur-sm">
                  <div className="flex items-center justify-center mb-2">
                    <User className="w-5 h-5 mr-2" />
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                  <p className="text-sm opacity-90">Total Clientes</p>
                </div>
                <div className="bg-white bg-opacity-20 rounded-2xl p-4 text-center backdrop-blur-sm">
                  <div className="flex items-center justify-center mb-2">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    <p className="text-2xl font-bold">{stats.activos}</p>
                  </div>
                  <p className="text-sm opacity-90">Activos</p>
                </div>
                <div className="bg-white bg-opacity-20 rounded-2xl p-4 text-center backdrop-blur-sm">
                  <div className="flex items-center justify-center mb-2">
                    <Clock className="w-5 h-5 mr-2" />
                    <p className="text-2xl font-bold">{stats.pendientes}</p>
                  </div>
                  <p className="text-sm opacity-90">Pendientes</p>
                </div>
                <div className="bg-white bg-opacity-20 rounded-2xl p-4 text-center backdrop-blur-sm">
                  <div className="flex items-center justify-center mb-2">
                    <Zap className="w-5 h-5 mr-2" />
                    <p className="text-2xl font-bold">{stats.nuevosHoy}</p>
                  </div>
                  <p className="text-sm opacity-90">Nuevos Hoy</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Búsqueda */}
        <section className="px-4 mb-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              placeholder="Buscar por nombre o email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 text-base border-2 focus:border-blue-500 bg-white shadow-sm rounded-xl"
            />
          </div>
        </section>

        {/* Lista de usuarios */}
        <section className="px-4">
          {loadingUsers ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="bg-white shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredUsers.length > 0 ? (
            <div className="space-y-3">
              {filteredUsers.map((usuario) => (
                <UserCard
                  key={usuario.id}
                  user={usuario}
                  onViewProfile={() => handleViewProfile(usuario)}
                  onChatWithUser={handleChatWithUser}
                  unreadCount={unreadMessagesData[usuario.id] || 0}
                />
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm border border-gray-100">
              <CardContent className="p-8 text-center">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No se encontraron usuarios
                </h3>
                <p className="text-gray-500">
                  {searchQuery ? "Intenta con otros términos de búsqueda" : "No hay usuarios registrados aún"}
                </p>
              </CardContent>
            </Card>
          )}
        </section>
      </main>

      {/* Modal de perfil de usuario */}
      <UserProfileModal
        user={selectedUserProfile}
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setSelectedUserProfile(null);
        }}
        userProgress={userProgress}
        userRoutines={userRoutines}
        userDiets={userDiets}
        onChat={() => {
          setShowProfileModal(false);
          setSelectedUserProfile(null);
          setLocation(`/coach?cliente=${selectedUserProfile?.id}`);
        }}
      />

      <TrainerBottomNavigation currentPath="/trainer/users" />
    </div>
  );
}

interface UserCardProps {
  user: UserType;
  onViewProfile: () => void;
  onChatWithUser: (userId: number) => void;
  unreadCount?: number;
}

function UserCard({ user, onViewProfile, onChatWithUser, unreadCount = 0 }: UserCardProps) {
  const getStatusBadge = () => {
    if (user.registroCompleto) {
      return (
        <Badge className="bg-green-100 text-green-700 border-green-200 font-medium text-xs">
          <CheckCircle className="w-3 h-3 mr-1" />
          Activo
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200 font-medium text-xs">
          <AlertCircle className="w-3 h-3 mr-1" />
          Pendiente
        </Badge>
      );
    }
  };

  const getObjectiveIcon = () => {
    switch (user.objetivo) {
      case "ganar_musculo":
        return <Dumbbell className="w-3 h-3 text-blue-600" />;
      case "perder_peso":
        return <Activity className="w-3 h-3 text-red-600" />;
      case "mantenimiento":
        return <Target className="w-3 h-3 text-green-600" />;
      case "resistencia":
        return <Award className="w-3 h-3 text-purple-600" />;
      default:
        return <Target className="w-3 h-3 text-gray-600" />;
    }
  };

  const isNewUser = () => {
    const createdDate = new Date(user.createdAt);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    return createdDate > threeDaysAgo;
  };

  return (
    <Card 
      className="bg-white shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md hover:border-blue-200 cursor-pointer"
      onClick={onViewProfile}
    >
      <CardContent className="p-4">
        <div className="flex items-center space-x-3">          
          <div className="relative flex-shrink-0">
            <Avatar className="w-12 h-12 border-2 border-gray-100">
              <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-sm">
                {user.nombre?.charAt(0)?.toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            {isNewUser() && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white">
                <span className="sr-only">Nuevo usuario</span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-2">
                  <h4 className="font-semibold text-gray-900 truncate text-base">{user.nombre}</h4>
                  {getStatusBadge()}
                  {isNewUser() && (
                    <Badge className="bg-green-500 text-white text-xs px-1 py-0">NUEVO</Badge>
                  )}
                </div>
              </div>

            <div className="space-y-1">
              <div className="flex items-center text-sm text-gray-600">
                <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>

              {user.registroCompleto && (
                <div className="flex items-center space-x-3 text-xs text-gray-500">
                  <div className="flex items-center space-x-1">
                    {getObjectiveIcon()}
                    <span className="capitalize">{user.objetivo?.replace('_', ' ')}</span>
                  </div>
                  {user.experiencia && (
                    <div className="flex items-center space-x-1">
                      <Award className="w-3 h-3" />
                      <span className="capitalize">{user.experiencia}</span>
                    </div>
                  )}
                  {user.edad && (
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-3 h-3" />
                      <span>{user.edad} años</span>
                    </div>
                  )}
                </div>
              )}

              <div className="text-xs text-gray-400">
                Registrado {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: es })}
              </div>
            </div>
          </div>
        </div>

        {/* Barra de estado de mensajes profesional */}
        <div className="mt-3 mb-1 mx-4">
          <div className={`h-2 w-full rounded-full transition-all duration-500 ${
            unreadCount > 0 
              ? 'bg-gradient-to-r from-red-500 via-red-400 to-red-600 shadow-sm' 
              : 'bg-gradient-to-r from-gray-200 to-gray-300'
          }`}>
            {unreadCount > 0 && (
              <div className="h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse rounded-full"></div>
            )}
          </div>
        </div>
        
        {/* Indicador de mensajes mejorado */}
        <div className={`mx-4 mb-4 px-4 py-3 text-center text-xs font-semibold transition-all duration-300 rounded-lg ${
          unreadCount > 0 
            ? 'bg-gradient-to-r from-red-50 via-red-25 to-red-50 text-red-700 border border-red-200/50' 
            : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-500 border border-gray-200/50'
        }`}>
          <div className="flex items-center justify-center space-x-2">
            {unreadCount > 0 ? (
              <>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-sm"></div>
                <span>{unreadCount} mensaje{unreadCount > 1 ? 's' : ''} sin responder</span>
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-sm"></div>
              </>
            ) : (
              <>
                <div className="w-2 h-2 bg-green-400 rounded-full shadow-sm"></div>
                <span>Sin mensajes pendientes</span>
                <div className="w-2 h-2 bg-green-400 rounded-full shadow-sm"></div>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface UserProfileModalProps {
  user: UserType | null;
  isOpen: boolean;
  onClose: () => void;
  userProgress: any[];
  userRoutines: any[];
  userDiets: any[];
  onChat: () => void;
}

function UserProfileModal({ user, isOpen, onClose, userProgress, userRoutines, userDiets, onChat }: UserProfileModalProps) {
  if (!user) return null;

  // Calcular estadísticas del progreso igual que en trainer-progress.tsx
  const calcularEstadisticasProgreso = (progreso: any[]) => {
    if (progreso.length === 0) return null;

    const sortedProgress = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const pesoInicial = sortedProgress[0]?.peso;
    const pesoActual = sortedProgress[sortedProgress.length - 1]?.peso;
    const cambioTotal = pesoActual - pesoInicial;
    const ultimaActualizacion = sortedProgress[sortedProgress.length - 1]?.fecha;

    return {
      pesoInicial,
      pesoActual,
      cambioTotal,
      registros: progreso.length,
      ultimaActualizacion,
      tendencia: cambioTotal > 0 ? 'aumento' : cambioTotal < 0 ? 'disminucion' : 'mantenimiento'
    };
  };

  const getObjetivoIcon = (objetivo: string) => {
    switch (objetivo) {
      case "perder_peso":
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      case "ganar_musculo":
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case "mantenimiento":
        return <Activity className="w-4 h-4 text-blue-500" />;
      case "tonificar":
        return <Target className="w-4 h-4 text-purple-500" />;
      default:
        return <Target className="w-4 h-4 text-gray-500" />;
    }
  };

  const getObjetivoColor = (objetivo: string) => {
    switch (objetivo) {
      case "perder_peso":
        return "bg-red-100 text-red-700 border-red-200";
      case "ganar_musculo":
        return "bg-green-100 text-green-700 border-green-200";
      case "mantenimiento":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "tonificar":
        return "bg-purple-100 text-purple-700 border-purple-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const statsProgreso = calcularEstadisticasProgreso(userProgress || []);
  const latestProgress = userProgress?.[userProgress.length - 1];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[100vw] h-[100vh] max-w-none max-h-none rounded-none p-0 gap-0 sm:w-[95vw] sm:max-w-4xl sm:h-[95vh] sm:max-h-[95vh] sm:rounded-lg">
        <DialogHeader className="pb-3 p-4 sm:p-6 border-b bg-gradient-to-r from-green-600 to-blue-600 text-white relative z-10 shadow-sm pt-12 sm:pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12 ring-2 ring-white shadow-md">
                <AvatarFallback className="bg-white/20 text-white font-semibold">
                  {user.nombre?.charAt(0)?.toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <DialogTitle className="text-lg font-bold text-white text-left">{user.nombre}</DialogTitle>
                <p className="text-sm text-green-100 text-left">
                  Progreso y estadísticas en tiempo real
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center backdrop-blur-sm transition-all duration-200 border border-white/20"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          <div className="space-y-5 p-6 pb-20">
            {/* Información Básica */}
            <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <User className="w-5 h-5 mr-2 text-blue-600" />
                Información del Usuario
              </h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center space-x-2">
                  <Mail className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700 truncate">{user.email}</span>
                </div>
                {user.telefono && (
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">{user.telefono}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{user.edad} años</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Award className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700 capitalize">{user.experiencia}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700">{user.entrenamientosPorSemana}/semana</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-700 capitalize">{user.nivelActividad?.replace('_', ' ')}</span>
                </div>
              </div>
            </div>

            {/* Objetivo */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <Target className="w-4 h-4 mr-2" />
                Objetivo
              </h3>
              <Badge className={`${getObjetivoColor(user.objetivo || '')} text-sm px-3 py-1`}>
                {getObjetivoIcon(user.objetivo || '')}
                <span className="ml-2 capitalize">{user.objetivo?.replace('_', ' ')}</span>
              </Badge>
            </div>

            {/* Medidas al Registrarse */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                <Activity className="w-4 h-4 mr-2" />
                Medidas al Registrarse
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center bg-gray-50 rounded-lg p-3">
                  <Activity className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-gray-900">{user.peso}</p>
                  <p className="text-xs text-gray-600">Peso Inicial (kg)</p>
                  <p className="text-xs text-gray-500 mt-1">Al momento del registro</p>
                </div>
                <div className="text-center bg-gray-50 rounded-lg p-3">
                  <Activity className="w-6 h-6 text-green-600 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-gray-900">{user.altura}</p>
                  <p className="text-xs text-gray-600">Altura (cm)</p>
                  <p className="text-xs text-gray-500 mt-1">Al momento del registro</p>
                </div>
              </div>

              {/* Mostrar fecha de registro */}
              <div className="mt-3 text-center">
                <div className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                  <Calendar className="w-3 h-3" />
                  <span>
                    Registrado {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: es })}
                  </span>
                </div>
              </div>
            </div>

            {/* Historial Completo de Progreso - Movido aquí después de medidas actuales */}
            {userProgress && userProgress.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm">
                <h4 className="font-semibold text-gray-900 mb-3 text-base flex items-center justify-between">
                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 mr-2 text-purple-600" />
                    Historial Completo de Progreso
                  </div>
                  <Badge className="bg-purple-100 text-purple-700 text-xs">
                    {userProgress.length} registros
                  </Badge>
                </h4>

                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {userProgress
                    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                    .map((registro, index) => {
                      const fechaRegistro = new Date(registro.fecha);
                      const fechaFormateada = fechaRegistro.toLocaleDateString('es-ES', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      });

                      return (
                        <div key={index} className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-3 border border-purple-200 hover:shadow-md transition-shadow">
                          {/* Fecha y peso principal */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                                {index + 1}
                              </div>
                              <div>
                                <span className="text-lg font-bold text-purple-800">
                                  {registro.peso}kg
                                </span>
                                <p className="text-xs text-gray-600 capitalize">
                                  {fechaFormateada}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs text-purple-600 font-medium bg-white px-2 py-1 rounded-full">
                              {formatDistanceToNow(new Date(registro.fecha), { addSuffix: true, locale: es })}
                            </span>
                          </div>

                          {/* Métricas adicionales */}
                          <div className="grid grid-cols-2 gap-2 mb-2">
                            {registro.porcentajeGrasa && (
                              <div className="bg-red-100 rounded-lg p-2 text-center border border-red-200">
                                <p className="text-sm font-bold text-red-700">{registro.porcentajeGrasa}%</p>
                                <p className="text-xs text-red-600">Grasa Corporal</p>
                              </div>
                            )}
                            {registro.masa_muscular && (
                              <div className="bg-green-100 rounded-lg p-2 text-center border border-green-200">
                                <p className="text-sm font-bold text-green-700">{registro.masa_muscular}kg</p>
                                <p className="text-xs text-green-600">Masa Muscular</p>
                              </div>
                            )}
                          </div>

                          {/* Medidas corporales */}
                          {registro.medidas && Object.values(registro.medidas).some(medida => medida) && (
                            <div className="bg-blue-50 rounded-lg p-2 border border-blue-200 mb-2">
                              <h5 className="text-xs font-medium text-blue-700 mb-1 flex items-center">
                                <Activity className="w-3 h-3 mr-1" />
                                Medidas Corporales:
                              </h5>
                              <div className="grid grid-cols-3 gap-1 text-xs">
                                {registro.medidas.pecho && (
                                  <div className="bg-white rounded p-1 text-center border border-blue-300">
                                    <span className="text-blue-600">Pecho: </span>
                                    <span className="font-medium text-blue-800">{registro.medidas.pecho}cm</span>
                                  </div>
                                )}
                                {registro.medidas.cintura && (
                                  <div className="bg-white rounded p-1 text-center border border-blue-300">
                                    <span className="text-blue-600">Cintura: </span>
                                    <span className="font-medium text-blue-800">{registro.medidas.cintura}cm</span>
                                  </div>
                                )}
                                {registro.medidas.cadera && (
                                  <div className="bg-white rounded p-1 text-center border border-blue-300">
                                    <span className="text-blue-600">Cadera: </span>
                                    <span className="font-medium text-blue-800">{registro.medidas.cadera}cm</span>
                                  </div>
                                )}
                                {registro.medidas.brazo && (
                                  <div className="bg-white rounded p-1 text-center border border-blue-300">
                                    <span className="text-blue-600">Brazo: </span>
                                    <span className="font-medium text-blue-800">{registro.medidas.brazo}cm</span>
                                  </div>
                                )}
                                {registro.medidas.muslo && (
                                  <div className="bg-white rounded p-1 text-center border border-blue-300">
                                    <span className="text-blue-600">Muslo: </span>
                                    <span className="font-medium text-blue-800">{registro.medidas.muslo}cm</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Notas del usuario */}
                          {registro.notas && (
                            <div className="bg-white rounded-lg p-2 border border-gray-300">
                              <h5 className="text-xs font-medium text-gray-700 mb-1 flex items-center">
                                <MessageCircle className="w-3 h-3 mr-1" />
                                Notas del usuario:
                              </h5>
                              <p className="text-xs text-gray-700 italic">"{registro.notas}"</p>
                            </div>
                          )}

                          {/* Indicador si es el registro más reciente */}
                          {index === 0 && (
                            <div className="mt-2">
                              <Badge className="bg-green-500 text-white text-xs">
                                <Clock className="w-3 h-3 mr-1" />
                                Registro más reciente
                              </Badge>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>

                {/* Resumen del progreso */}
                {statsProgreso && (
                  <div className="mt-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-3 border border-blue-200">
                    <h5 className="font-semibold text-sm text-gray-900 mb-2 flex items-center">
                      <TrendingUp className="w-4 h-4 mr-1 text-blue-600" />
                      Resumen del Progreso Total
                    </h5>
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div className="text-center">
                        <p className="font-bold text-blue-900">{statsProgreso.pesoInicial}kg → {statsProgreso.pesoActual}kg</p>
                        <p className="text-blue-600">Evolución de Peso</p>
                      </div>
                      <div className="text-center">
                        <p className={`font-bold ${statsProgreso.cambioTotal > 0 ? 'text-green-600' : statsProgreso.cambioTotal < 0 ? 'text-red-600' : 'text-blue-600'}`}>
                          {statsProgreso.cambioTotal > 0 ? '+' : ''}{statsProgreso.cambioTotal.toFixed(1)}kg
                        </p>
                        <p className="text-gray-600">Cambio Total</p>
                      </div>
                      <div className="text-center">
                        <p className="font-bold text-purple-900">{statsProgreso.registros}</p>
                        <p className="text-purple-600">Total Registros</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}



            {/* Progreso Detallado en Tiempo Real */}
            {statsProgreso && (
              <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                <h4 className="font-semibold text-gray-900 mb-4 text-sm flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  Progreso en Tiempo Real
                </h4>

                {/* Métricas principales */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center bg-blue-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-blue-900">{statsProgreso.pesoInicial}kg</p>
                    <p className="text-xs text-blue-600">Peso Inicial</p>
                  </div>
                  <div className="text-center bg-green-50 rounded-lg p-3">
                    <p className="text-lg font-bold text-green-900">{statsProgreso.pesoActual}kg</p>
                    <p className="text-xs text-green-600">Peso Actual</p>
                  </div>
                  <div className="text-center bg-purple-50 rounded-lg p-3">
                    <div className="flex items-center justify-center space-x-1">
                      {statsProgreso.tendencia === 'aumento' && <TrendingUp className="w-4 h-4 text-green-600" />}
                      {statsProgreso.tendencia === 'disminucion' && <TrendingDown className="w-4 h-4 text-red-600" />}
                      {statsProgreso.tendencia === 'mantenimiento' && <Activity className="w-4 h-4 text-blue-600" />}
                      <p className={`text-lg font-bold ${
                        statsProgreso.cambioTotal > 0 ? 'text-green-600' : 
                        statsProgreso.cambioTotal < 0 ? 'text-red-600' : 'text-blue-600'
                      }`}>
                        {statsProgreso.cambioTotal > 0 ? '+' : ''}{statsProgreso.cambioTotal.toFixed(1)}kg
                      </p>
                    </div>
                    <p className="text-xs text-purple-600">Cambio Total</p>
                  </div>
                </div>

                {/* Datos de composición corporal del último registro */}
                {(() => {
                  const ultimoRegistro = userProgress
                    ?.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];

                  if (!ultimoRegistro) return null;

                  const hasAdditionalData = ultimoRegistro.porcentajeGrasa || 
                                          ultimoRegistro.masa_muscular || 
                                          ultimoRegistro.medidas;

                  if (!hasAdditionalData) return null;

                  return (
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-3 border border-blue-200">
                      <h4 className="font-semibold text-gray-900 mb-2 text-sm flex items-center">
                        <Activity className="w-4 h-4 mr-1 text-blue-600" />
                        Composición Corporal Actual
                        <span className="ml-2 text-xs text-gray-500">
                          ({formatDistanceToNow(new Date(ultimoRegistro.fecha), { addSuffix: true, locale: es })})
                        </span>
                      </h4>

                      <div className="grid grid-cols-2 gap-3 mb-3">
                        {ultimoRegistro.porcentajeGrasa && (
                          <div className="bg-red-50 rounded-lg p-2 text-center">
                            <p className="text-sm font-bold text-red-700">{ultimoRegistro.porcentajeGrasa}%</p>
                            <p className="text-xs text-red-600">Grasa Corporal</p>
                          </div>
                        )}
                        {ultimoRegistro.masa_muscular && (
                          <div className="bg-green-50 rounded-lg p-2 text-center">
                            <p className="text-sm font-bold text-green-700">{ultimoRegistro.masa_muscular}kg</p>
                            <p className="text-xs text-green-600">Masa Muscular</p>
                          </div>
                        )}
                      </div>

                      {/* Medidas corporales */}
                      {ultimoRegistro.medidas && (
                        <div className="pt-2 border-t border-blue-200">
                          <h5 className="text-xs font-medium text-gray-700 mb-2">Medidas Corporales:</h5>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            {ultimoRegistro.medidas.pecho && (
                              <div className="bg-white rounded p-1 text-center border">
                                <span className="text-gray-600">Pecho: </span>
                                <span className="font-medium">{ultimoRegistro.medidas.pecho}cm</span>
                              </div>
                            )}
                            {ultimoRegistro.medidas.cintura && (
                              <div className="bg-white rounded p-1 text-center border">
                                <span className="text-gray-600">Cintura: </span>
                                <span className="font-medium">{ultimoRegistro.medidas.cintura}cm</span>
                              </div>
                            )}
                            {ultimoRegistro.medidas.cadera && (
                              <div className="bg-white rounded p-1 text-center border">
                                <span className="text-gray-600">Cadera: </span>
                                <span className="font-medium">{ultimoRegistro.medidas.cadera}cm</span>
                              </div>
                            )}
                            {ultimoRegistro.medidas.brazo && (
                              <div className="bg-white rounded p-1 text-center border">
                                <span className="text-gray-600">Brazo: </span>
                                <span className="font-medium">{ultimoRegistro.medidas.brazo}cm</span>
                              </div>
                            )}
                            {ultimoRegistro.medidas.muslo && (
                              <div className="bg-white rounded p-1 text-center border">
                                <span className="text-gray-600">Muslo: </span>
                                <span className="font-medium">{ultimoRegistro.medidas.muslo}cm</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Estadísticas del progreso */}
                <div className="mt-4 bg-gray-50 rounded-lg p-3 border">
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="text-center">
                      <p className="text-gray-500 mb-1">Total de registros</p>
                      <p className="text-lg font-bold text-gray-900">{statsProgreso.registros}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-gray-500 mb-1">Última actualización</p>
                      <p className="text-sm font-bold text-gray-900">
                        {formatDistanceToNow(new Date(statsProgreso.ultimaActualizacion), { addSuffix: true, locale: es })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}



            {/* Rutinas y dietas asignadas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 lg:gap-6">
              <Card className="shadow-sm">
                <CardHeader className="pb-2 sm:pb-3">
                  <CardTitle className="flex items-center space-x-2 text-base">
                    <Dumbbell className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                    <span>Rutinas Asignadas ({userRoutines.length})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {userRoutines.length > 0 ? (
                    <div className="space-y-2 sm:space-y-3">
                      {userRoutines.slice(0, 2).map((rutina: any, index: number) => (
                        <div key={index} className="p-2 sm:p-3 bg-gray-50 rounded-lg">
                          <h4 className="font-medium text-sm sm:text-base">{rutina.rutina?.nombre || 'Rutina sin nombre'}</h4>
                          <p className="text-xs sm:text-sm text-gray-500 line-clamp-2">{rutina.rutina?.descripcion}</p>
                          <Badge variant="outline" className="mt-1 text-xs">
                            {rutina.rutina?.dificultad}
                          </Badge>
                        </div>
                      ))}
                      {userRoutines.length > 2 && (
                        <p className="text-xs sm:text-sm text-gray-500">+{userRoutines.length - 2} rutinas más</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">Sin rutinas asignadas</p>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader className="pb-2 sm:pb-3">
                  <CardTitle className="flex items-center space-x-2 text-base">
                    <Apple className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                    <span>Dietas Asignadas ({userDiets.length})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  {userDiets.length > 0 ? (
                    <div className="space-y-2 sm:space-y-3">
                      {userDiets.slice(0, 2).map((dieta: any, index: number) => (
                        <div key={index} className="p-2 sm:p-3 bg-gray-50 rounded-lg">
                          <h4 className="font-medium text-sm sm:text-base">{dieta.dieta?.nombre || 'Dieta sin nombre'}</h4>
                          <p className="text-xs sm:text-sm text-gray-500 line-clamp-2">{dieta.dieta?.descripcion}</p>
                          <Badge variant="outline" className="mt-1 text-xs">
                            {dieta.dieta?.objetivoCaloriasdiarias} cal/día
                          </Badge>
                        </div>
                      ))}
                      {userDiets.length > 2 && (
                        <p className="text-xs sm:text-sm text-gray-500">+{userDiets.length - 2} dietas más</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">Sin dietas asignadas</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Información de Registro */}
            <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                <User className="w-4 h-4 mr-2" />
                Información de Registro
              </h3>
              <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                <div>
                  <p className="text-gray-500">Miembro desde:</p>
                  <p className="font-medium">{formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: es })}</p>
                </div>
                <div>
                  <p className="text-gray-500">Estado:</p>
                  <Badge className={`${user.registroCompleto ? 'bg-green-500' : 'bg-orange-500'} text-white text-xs`}>
                    {user.registroCompleto ? 'Registro Completo' : 'Pendiente'}
                  </Badge>
                </div>
              </div>

              {/* Menú de Acciones Horizontal */}
              <div className="border-t border-gray-200 pt-4">
                <Button
                  className="w-full h-12 flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 text-white"
                  onClick={onChat}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="font-medium">Chat</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface AssignmentDialogProps {
  selectedUsers: number[];
  assignmentType: "routine" | "diet";
  setAssignmentType: (type: "routine" | "diet") => void;
  rutinas: Rutina[];
  dietas: Dieta[];
  onAssign: (contentId: number) => void;
  isLoading: boolean;
}

function AssignmentDialog({ 
  selectedUsers, 
  assignmentType, 
  setAssignmentType, 
  rutinas, 
  dietas, 
  onAssign, 
  isLoading 
}: AssignmentDialogProps) {
  const [selectedContent, setSelectedContent] = useState<number | null>(null);

  const content = assignmentType === "routine" ? rutinas : dietas;

  return (
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>
          Asignar {assignmentType === "routine" ? "Rutina" : "Dieta"} a {selectedUsers.length} usuario(s)
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-6">
        {/* Selector de tipo */}
        <div className="flex space-x-4">
          <Button
            variant={assignmentType === "routine" ? "default" : "outline"}
            onClick={() => setAssignmentType("routine")}
            className="flex-1"
          >
            <Dumbbell className="w-4 h-4 mr-2" />
            Rutinas
          </Button>
          <Button
            variant={assignmentType === "diet" ? "default" : "outline"}
            onClick={() => setAssignmentType("diet")}
            className="flex-1"
          >
            <Apple className="w-4 h-4 mr-2" />
            Dietas
          </Button>
        </div>

        {/* Lista de contenido */}
        <div className="max-h-64 overflow-y-auto space-y-2">
          {content.map((item) => (
            <Card
              key={item.id}
              className={`cursor-pointer transition-all ${
                selectedContent === item.id ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
              }`}
              onClick={() => setSelectedContent(item.id)}
            >
              <CardContent className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{item.nombre}</h4>
                    <p className="text-sm text-gray-500 line-clamp-2">{item.descripcion}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {assignmentType === "routine" ? (
                      <Badge variant="outline">
                        {(item as Rutina).dificultad}
                      </Badge>
                    ) : (
                      <Badge variant="outline">
                        {(item as Dieta).objetivoCaloriasdiarias} cal
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Botones de acción */}
        <div className="flex space-x-3">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setSelectedContent(null)}
          >
            Cancelar
          </Button>
          <Button
            className="flex-1"
            disabled={!selectedContent || isLoading}
            onClick={() => selectedContent && onAssign(selectedContent)}
          >
            {isLoading ? "Asignando..." : "Asignar"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}