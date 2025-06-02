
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
  Clock,
  User,
  Zap,
  Eye,
  X
} from "lucide-react";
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
  const { data: userProgress = [] } = useQuery({
    queryKey: ["/api/progreso", selectedUserProfile?.id],
    enabled: !!selectedUserProfile?.id,
    queryFn: async () => {
      const response = await apiRequest(`/api/progreso/${selectedUserProfile?.id}`);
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
}

function UserCard({ user, onViewProfile }: UserCardProps) {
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
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  onViewProfile();
                }}
                className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 p-2 h-8 w-8"
              >
                <Eye className="w-4 h-4" />
              </Button>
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

  const latestProgress = userProgress?.[userProgress.length - 1];
  const progressTrend = userProgress?.length >= 2 ? 
    userProgress[userProgress.length - 1]?.peso - userProgress[userProgress.length - 2]?.peso : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] max-w-4xl h-[95vh] max-h-[95vh] overflow-y-auto p-0 gap-0">
        <DialogHeader className="pb-4 p-6 border-b bg-white sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold">Perfil del Cliente</DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6 p-6">
          {/* Header del perfil */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex items-center space-x-4">
              <Avatar className="w-20 h-20 border-4 border-white">
                <AvatarFallback className="bg-gray-600 text-white text-2xl font-bold">
                  {user.nombre?.charAt(0)?.toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="text-2xl font-bold">{user.nombre}</h3>
                <p className="text-blue-100">{user.email}</p>
                <div className="flex items-center space-x-4 mt-2">
                  <Badge className={`${user.registroCompleto ? 'bg-green-500' : 'bg-orange-500'} text-white`}>
                    {user.registroCompleto ? 'Activo' : 'Pendiente'}
                  </Badge>
                  <span className="text-sm">
                    Miembro desde {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: es })}
                  </span>
                </div>
              </div>
              <Button onClick={onChat} className="bg-white text-blue-600 hover:bg-blue-50">
                <MessageCircle className="w-4 h-4 mr-2" />
                Abrir Chat
              </Button>
            </div>
          </div>

          {/* Información básica */}
          {user.registroCompleto && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600">Información Personal</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span>{user.edad} años</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-gray-500" />
                    <span>{user.peso}kg / {user.altura}cm</span>
                  </div>
                  {user.telefono && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <span>{user.telefono}</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600">Objetivos y Experiencia</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Target className="w-4 h-4 text-gray-500" />
                    <span className="capitalize">{user.objetivo?.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-gray-500" />
                    <span className="capitalize">{user.experiencia}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Dumbbell className="w-4 h-4 text-gray-500" />
                    <span>{user.entrenamientosPorSemana} entrenamientos/semana</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600">Progreso Actual</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {latestProgress ? (
                    <>
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="w-4 h-4 text-gray-500" />
                        <span>Peso actual: {latestProgress.peso}kg</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Activity className="w-4 h-4 text-gray-500" />
                        <span className={progressTrend >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {progressTrend > 0 ? '+' : ''}{progressTrend.toFixed(1)}kg
                        </span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Última actualización: {formatDistanceToNow(new Date(latestProgress.fecha), { addSuffix: true, locale: es })}
                      </div>
                    </>
                  ) : (
                    <p className="text-gray-500">Sin registros de progreso</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Rutinas y dietas asignadas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Dumbbell className="w-5 h-5" />
                  <span>Rutinas Asignadas ({userRoutines.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userRoutines.length > 0 ? (
                  <div className="space-y-3">
                    {userRoutines.slice(0, 3).map((rutina: any, index: number) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <h4 className="font-medium">{rutina.rutina?.nombre || 'Rutina sin nombre'}</h4>
                        <p className="text-sm text-gray-500">{rutina.rutina?.descripcion}</p>
                        <Badge variant="outline" className="mt-1">
                          {rutina.rutina?.dificultad}
                        </Badge>
                      </div>
                    ))}
                    {userRoutines.length > 3 && (
                      <p className="text-sm text-gray-500">+{userRoutines.length - 3} rutinas más</p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500">Sin rutinas asignadas</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Apple className="w-5 h-5" />
                  <span>Dietas Asignadas ({userDiets.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userDiets.length > 0 ? (
                  <div className="space-y-3">
                    {userDiets.slice(0, 3).map((dieta: any, index: number) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg">
                        <h4 className="font-medium">{dieta.dieta?.nombre || 'Dieta sin nombre'}</h4>
                        <p className="text-sm text-gray-500">{dieta.dieta?.descripcion}</p>
                        <Badge variant="outline" className="mt-1">
                          {dieta.dieta?.objetivoCaloriasdiarias} cal/día
                        </Badge>
                      </div>
                    ))}
                    {userDiets.length > 3 && (
                      <p className="text-sm text-gray-500">+{userDiets.length - 3} dietas más</p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500">Sin dietas asignadas</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Historial de progreso */}
          {userProgress.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5" />
                  <span>Historial de Progreso</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-40 overflow-y-auto">
                  {userProgress.slice(-5).reverse().map((progress: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{progress.peso}kg</p>
                        <p className="text-sm text-gray-500">
                          {formatDistanceToNow(new Date(progress.fecha), { addSuffix: true, locale: es })}
                        </p>
                      </div>
                      {progress.notas && (
                        <p className="text-sm text-gray-600 italic">"{progress.notas}"</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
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
