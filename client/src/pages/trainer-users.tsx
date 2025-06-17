import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
    refetchInterval: 5000, // Actualizar cada 5 segundos
  });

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
        return "bg-red-100 text-red-600 border-red-200";
      case "ganar_musculo":
        return "bg-green-100 text-green-600 border-green-200";
      case "mantenimiento":
        return "bg-blue-100 text-blue-600 border-blue-200";
      case "tonificar":
        return "bg-purple-100 text-purple-600 border-purple-200";
      default:
        return "bg-gray-100 text-gray-600 border-gray-200";
    }
  };

  const getObjetivoTexto = (objetivo: string) => {
    switch (objetivo) {
      case "perder_peso":
        return "Perder Peso";
      case "ganar_musculo":
        return "Ganar Músculo";
      case "mantenimiento":
        return "Mantenimiento";
      case "tonificar":
        return "Tonificar";
      default:
        return objetivo || "No especificado";
    }
  };

  const estadisticas = calcularEstadisticasProgreso(userProgress || []);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[100vw] h-[100vh] max-w-none max-h-none rounded-none p-0 gap-0 sm:w-[95vw] sm:max-w-md sm:h-[95vh] sm:max-h-[95vh] sm:rounded-lg overflow-hidden" hideCloseButton>
        <div className="flex flex-col h-full">
          {/* Header con diseño como en la imagen */}
          <DialogHeader className="sticky top-0 z-10 bg-gradient-to-r from-blue-500 to-blue-700 p-4 text-white flex-shrink-0">
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center hover:bg-opacity-30 transition-all backdrop-blur-sm"
            >
              <X className="w-4 h-4 text-white" />
            </button>

            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <Avatar className="w-12 h-12 border-3 border-white border-opacity-40">
                  <AvatarFallback className="bg-white bg-opacity-30 text-blue-700 text-lg font-bold">
                    {user.nombre?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="flex-1 min-w-0 text-left">
                <DialogTitle className="text-lg font-bold text-white truncate mb-1 text-left">
                  {user.nombre || 'Usuario'}
                </DialogTitle>
                <p className="text-white text-opacity-90 text-sm text-left">
                  {user.email} • {user.edad ? `${user.edad} años` : 'Edad no especificada'}
                </p>
              </div>
            </div>
          </DialogHeader>

          {/* Contenido scrolleable */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {/* Información del Usuario */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <User className="w-4 h-4 mr-2 text-blue-500" />
                  Información del Usuario
                </h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center space-x-2 min-w-0">
                    <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="text-gray-600 truncate">{user.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{user.edad || 'N/A'} años</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600 capitalize">{user.experiencia || 'Principiante'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600">{user.entrenamientosPorSemana || 3}/semana</span>
                  </div>
                  <div className="flex items-center space-x-2 col-span-2">
                    <Zap className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-600 capitalize">{user.nivelActividad?.replace('_', ' ') || 'Medio'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Objetivo */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Target className="w-4 h-4 mr-2 text-purple-500" />
                  Objetivo
                </h3>
                <div className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium border ${getObjetivoColor(user.objetivo)}`}>
                  {getObjetivoIcon(user.objetivo)}
                  <span className="ml-2">{getObjetivoTexto(user.objetivo)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Medidas al Registrarse */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Activity className="w-4 h-4 mr-2 text-green-500" />
                  Medidas al Registrarse
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <TrendingDown className="w-6 h-6 text-blue-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{user.peso || '--'}</div>
                    <div className="text-sm text-gray-500">Peso Inicial (kg)</div>
                    <div className="text-xs text-gray-400 mt-1">Al momento del registro</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <TrendingUp className="w-6 h-6 text-green-500" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{user.altura || '--'}</div>
                    <div className="text-sm text-gray-500">Altura (cm)</div>
                    <div className="text-xs text-gray-400 mt-1">Al momento del registro</div>
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <Badge variant="outline" className="text-xs">
                    <Calendar className="w-3 h-3 mr-1" />
                    Registrado {formatDistanceToNow(new Date(user.createdAt), { 
                      addSuffix: true, 
                      locale: es 
                    })}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Dietas Asignadas */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Apple className="w-4 h-4 mr-2 text-green-500" />
                  Dietas Asignadas
                </h3>
                {userDiets && userDiets.length > 0 ? (
                  <div className="space-y-3">
                    {userDiets.map((assignment: any) => (
                      <div 
                        key={assignment.id} 
                        className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl p-4 text-white shadow-lg"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-white text-lg mb-1 truncate">
                              {assignment.dieta?.nombre || 'Plan Nutricional'}
                            </h4>
                            <p className="text-green-100 text-sm mb-2">
                              Plan Mensual Completo
                            </p>
                          </div>
                          <div className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-sm font-semibold flex-shrink-0">
                            {assignment.dieta?.duracionDias || 30} días
                          </div>
                        </div>

                        {/* Estadísticas */}
                        <div className="grid grid-cols-4 gap-3 mb-3">
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">
                              {assignment.dieta?.objetivoCaloriasdiarias || 1600}
                            </div>
                            <div className="text-xs text-green-100">cal/día</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">3</div>
                            <div className="text-xs text-green-100">comidas</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">
                              {Math.ceil((assignment.dieta?.duracionDias || 30) / 7)}
                            </div>
                            <div className="text-xs text-green-100">semanas</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">0%</div>
                            <div className="text-xs text-green-100">completo</div>
                          </div>
                        </div>

                        {/* Fechas de asignación */}
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-green-200" />
                            <span className="text-green-100">
                              Inicio: {assignment.fechaInicio ? new Date(assignment.fechaInicio).toLocaleDateString('es-ES') : 'No definido'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-green-200" />
                            <span className="text-green-100">
                              Fin: {assignment.fechaFin ? new Date(assignment.fechaFin).toLocaleDateString('es-ES') : 'No definido'}
                            </span>
                          </div>
                        </div>

                        {/* Estado de la asignación */}
                        <div className="mt-3 pt-3 border-t border-white/20">
                          <div className="flex items-center justify-between">
                            <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20">
                              {assignment.activa ? 'Activa' : 'Inactiva'}
                            </Badge>
                            <div className="text-xs text-green-100">
                              Asignada {assignment.createdAt ? formatDistanceToNow(new Date(assignment.createdAt), { addSuffix: true, locale: es }) : ''}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gradient-to-br from-gray-50 to-green-50 rounded-xl border border-gray-200">
                    <Apple className="mx-auto h-8 w-8 text-gray-400 mb-3" />
                    <h4 className="text-sm font-semibold text-gray-500 mb-1">Sin dietas asignadas</h4>
                    <p className="text-xs text-gray-400">Este usuario no tiene planes nutricionales activos</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Rutinas Asignadas */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Dumbbell className="w-4 h-4 mr-2 text-blue-500" />
                  Rutinas Asignadas
                </h3>
                {userRoutines && userRoutines.length > 0 ? (
                  <div className="space-y-3">
                    {userRoutines.map((assignment: any) => (
                      <div 
                        key={assignment.id} 
                        className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl p-4 text-white shadow-lg"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-white text-lg mb-1 truncate">
                              {assignment.rutina?.nombre || 'Rutina de Entrenamiento'}
                            </h4>
                            <p className="text-blue-100 text-sm mb-2">
                              {assignment.rutina?.objetivo || 'Entrenamiento personalizado'}
                            </p>
                          </div>
                          <div className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-sm font-semibold flex-shrink-0">
                            {assignment.rutina?.duracionDias || 30} días
                          </div>
                        </div>

                        {/* Estadísticas */}
                        <div className="grid grid-cols-4 gap-3 mb-3">
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">
                              {assignment.rutina?.diasPorSemana || 3}
                            </div>
                            <div className="text-xs text-blue-100">días/sem</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">
                              {assignment.rutina?.tiempoEstimado || 45}
                            </div>
                            <div className="text-xs text-blue-100">min/día</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">
                              {assignment.rutina?.nivelDificultad === 'principiante' ? 'Baja' : 
                               assignment.rutina?.nivelDificultad === 'intermedio' ? 'Media' : 'Alta'}
                            </div>
                            <div className="text-xs text-blue-100">intensidad</div>
                          </div>
                          <div className="bg-white/10 backdrop-blur rounded-lg p-2 text-center">
                            <div className="text-lg font-bold text-white">0%</div>
                            <div className="text-xs text-blue-100">completo</div>
                          </div>
                        </div>

                        {/* Fechas de asignación */}
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-blue-200" />
                            <span className="text-blue-100">
                              Inicio: {assignment.fechaInicio ? new Date(assignment.fechaInicio).toLocaleDateString('es-ES') : 'No definido'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-blue-200" />
                            <span className="text-blue-100">
                              Fin: {assignment.fechaFin ? new Date(assignment.fechaFin).toLocaleDateString('es-ES') : 'No definido'}
                            </span>
                          </div>
                        </div>

                        {/* Estado de la asignación */}
                        <div className="mt-3 pt-3 border-t border-white/20">
                          <div className="flex items-center justify-between">
                            <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/20">
                              {assignment.activa ? 'Activa' : 'Inactiva'}
                            </Badge>
                            <div className="text-xs text-blue-100">
                              Asignada {assignment.createdAt ? formatDistanceToNow(new Date(assignment.createdAt), { addSuffix: true, locale: es }) : ''}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border border-gray-200">
                    <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-3" />
                    <h4 className="text-sm font-semibold text-gray-500 mb-1">Sin rutinas asignadas</h4>
                    <p className="text-xs text-gray-400">Este usuario no tiene rutinas de entrenamiento activas</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Información de Registro */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <User className="w-4 h-4 mr-2 text-gray-500" />
                  Información de Registro
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Miembro desde:</span>
                    <div className="font-medium text-gray-900">
                      {formatDistanceToNow(new Date(user.createdAt), { 
                        addSuffix: true, 
                        locale: es 
                      })}
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Estado:</span>
                    <div className="mt-1">
                      <Badge className="bg-green-100 text-green-600 hover:bg-green-100 text-xs">
                        Registro Completo
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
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