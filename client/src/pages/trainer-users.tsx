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
  X,
  Trash2,
  ShieldAlert,
  DollarSign
} from "lucide-react";
import { ChatNotificationBadge } from "@/components/chat-notification-badge";
import { CustomPricingModal } from "@/components/CustomPricingModal";
import { useUserCustomPricing } from "@/hooks/useUserCustomPricing";
import { getEffectivePrice } from "@shared/pricing-utils";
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
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserType | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [selectedUserForPricing, setSelectedUserForPricing] = useState<UserType | null>(null);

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

  // Hook para obtener precios personalizados del usuario seleccionado en el modal
  const { data: userCustomPricing } = useUserCustomPricing(selectedUserProfile?.id || 0);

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

  // Obtener rutinas asignadas del usuario seleccionado (solo cuando el modal está abierto)
  const { data: userRoutines = [], refetch: refetchUserRoutines } = useQuery({
    queryKey: ["/api/rutinas/usuario", selectedUserProfile?.id],
    enabled: showProfileModal && !!selectedUserProfile?.id,
    refetchInterval: 2000, // Refrescar cada 2 segundos cuando el modal está abierto
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
    queryFn: async () => {
      if (!selectedUserProfile?.id) return [];
      const response = await apiRequest(`/api/rutinas/usuario/${selectedUserProfile.id}`);
      return Array.isArray(response) ? response : [];
    }
  });

  // Obtener dietas asignadas del usuario seleccionado (solo cuando el modal está abierto)
  const { data: userDiets = [], refetch: refetchUserDiets } = useQuery({
    queryKey: ["/api/dietas/usuario", selectedUserProfile?.id],
    enabled: showProfileModal && !!selectedUserProfile?.id,
    refetchInterval: 2000, // Refrescar cada 2 segundos cuando el modal está abierto
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
    queryFn: async () => {
      if (!selectedUserProfile?.id) return [];
      const response = await apiRequest(`/api/dietas/usuario/${selectedUserProfile.id}`);
      return Array.isArray(response) ? response : [];
    }
  });



  // Query para obtener todas las asignaciones de rutinas (para estadísticas en tiempo real)
  const { data: allRoutineAssignments = [] } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user,
    refetchInterval: 15000, // Actualizar cada 15 segundos
  });

  // Query para obtener todas las asignaciones de dietas (para estadísticas en tiempo real)
  const { data: allDietAssignments = [] } = useQuery({
    queryKey: ["/api/dietas/asignaciones"],
    enabled: !!user,
    refetchInterval: 15000, // Actualizar cada 15 segundos
  });

  // Función para obtener estadísticas de un usuario
  const getUserStats = (usuarioId: number) => {
    const userRoutines = allRoutineAssignments.filter(
      (assignment: any) => assignment.usuarioId === usuarioId && assignment.activa
    );

    const userDiets = allDietAssignments.filter(
      (assignment: any) => assignment.usuarioId === usuarioId && assignment.activa
    );

    // Función para calcular días restantes EXACTAMENTE igual que en los modales de asignación
    const calculateDaysLeftUnified = (fechaFinAsignacion: Date) => {
      // Usar timezone de Guadalajara para cálculos precisos - igual que modales
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0); // Normalizar hora para comparación exacta
      
      // Normalizar fecha de fin también para comparación precisa
      const fechaFin = new Date(fechaFinAsignacion);
      fechaFin.setHours(0, 0, 0, 0);
      
      // Calcular diferencia en días - corregir el cálculo para que coincida con la duración real
      const diferenciaMilisegundos = fechaFin.getTime() - hoy.getTime();
      const diasRestantes = Math.max(0, Math.floor(diferenciaMilisegundos / (1000 * 60 * 60 * 24)));
      
      return diasRestantes;
    };

    // Calcular tiempo restante para rutinas basado en fechas de asignación
    const routineTimeLeft = userRoutines.length > 0 ? (() => {
      // Buscar la asignación activa más próxima a vencer
      const activeRoutine = userRoutines.find((assignment: any) => assignment.activa);
      
      if (activeRoutine) {
        // Usar fechaFin de la asignación para calcular días restantes
        const endDate = activeRoutine.fechaFin || activeRoutine.fecha_fin;
        if (endDate) {
          const fechaFinAsignacion = new Date(endDate);
          const daysLeft = calculateDaysLeftUnified(fechaFinAsignacion);
          console.log('RUTINA Debug - EndDate:', endDate, 'Parsed:', fechaFinAsignacion, 'DaysLeft:', daysLeft);
          if (daysLeft > 0) {
            return `${daysLeft} día${daysLeft !== 1 ? 's' : ''}`;
          } else if (daysLeft === 0) {
            return "Último día";
          } else {
            return "Vencida";
          }
        }
      }
      return null;
    })() : null;

    // Calcular tiempo restante para dietas basado en fechas de asignación
    const dietTimeLeft = userDiets.length > 0 ? (() => {
      // Buscar la asignación activa más próxima a vencer
      const activeDiet = userDiets.find((assignment: any) => assignment.activa);
      
      if (activeDiet) {
        // Usar fechaFin de la asignación para calcular días restantes
        const endDate = activeDiet.fechaFin || activeDiet.fecha_fin;
        if (endDate) {
          const fechaFinAsignacion = new Date(endDate);
          const daysLeft = calculateDaysLeftUnified(fechaFinAsignacion);
          console.log('DIETA Debug - EndDate:', endDate, 'Parsed:', fechaFinAsignacion, 'DaysLeft:', daysLeft);
          if (daysLeft > 0) {
            return `${daysLeft} día${daysLeft !== 1 ? 's' : ''}`;
          } else if (daysLeft === 0) {
            return "Último día";
          } else {
            return "Vencida";
          }
        }
      }
      return null;
    })() : null;

    // Obtener usuario para calcular última conexión
    const usuario = usuarios.find((u: any) => u.id === usuarioId);
    const lastConnection = usuario?.ultimaConexion ? (() => {
      const lastConnectionDate = new Date(usuario.ultimaConexion);
      const now = new Date();
      const diffInHours = Math.floor((now.getTime() - lastConnectionDate.getTime()) / (1000 * 60 * 60));

      if (diffInHours < 1) {
        const diffInMinutes = Math.floor((now.getTime() - lastConnectionDate.getTime()) / (1000 * 60));
        return diffInMinutes < 1 ? 'Ahora' : `${diffInMinutes}m`;
      } else if (diffInHours < 24) {
        return `${diffInHours}h`;
      } else {
        const diffInDays = Math.floor(diffInHours / 24);
        return `${diffInDays}d`;
      }
    })() : 'Nunca';

    return {
      activeRoutines: userRoutines.length,
      activeDiets: userDiets.length,
      lastConnection,
      routineTimeLeft,
      dietTimeLeft
    };
  };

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

      // Invalidar queries para actualizar datos en tiempo real
      usuarioIds.forEach(usuarioId => {
        queryClient.invalidateQueries({
          queryKey: ["/api/rutinas/usuario", usuarioId]
        });
      });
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

      // Invalidar queries para actualizar datos en tiempo real
      usuarioIds.forEach(usuarioId => {
        queryClient.invalidateQueries({
          queryKey: ["/api/dietas/usuario", usuarioId]
        });
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  // Mutation para eliminar usuario
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      return apiRequest(`/api/usuarios/${userId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      toast({
        title: "Usuario eliminado",
        description: "La cuenta del usuario ha sido eliminada exitosamente"
      });
      setShowDeleteDialog(false);
      setUserToDelete(null);
      setDeleteConfirmText("");
      queryClient.invalidateQueries({
        queryKey: ["/api/usuarios"]
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar la cuenta del usuario",
        variant: "destructive"
      });
    }
  });

  // Handler para eliminar usuario
  const handleDeleteUser = (usuario: UserType) => {
    setUserToDelete(usuario);
    setShowDeleteDialog(true);
  };

  // Confirmación de eliminar usuario
  const confirmDeleteUser = () => {
    if (userToDelete && deleteConfirmText.toLowerCase() === "eliminar cuenta") {
      deleteUserMutation.mutate(userToDelete.id);
    }
  };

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
    // Navegar a la página de perfil del cliente
    setLocation(`/trainer/client/${usuario.id}`);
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
              {filteredUsers.map((usuario) => {
                const userStats = getUserStats(usuario.id);
                return (
                  <UserCard
                    key={usuario.id}
                    user={usuario}
                    onViewProfile={() => handleViewProfile(usuario)}
                    onDeleteUser={handleDeleteUser}
                    stats={userStats}
                  />
                );
              })}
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
        onRefreshData={() => {
          if (selectedUserProfile?.id) {
            refetchProgress();
            refetchUserRoutines();
            refetchUserDiets();
          }
        }}
      />

      {/* Modal de confirmación para eliminar usuario - Pantalla completa móvil */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="fixed inset-0 z-50 bg-white data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg p-0 max-w-none w-full h-full sm:max-w-lg sm:h-auto sm:m-4">
          <div className="flex flex-col h-full">
            {/* Header con gradiente de alerta */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 rounded-full">
                    <ShieldAlert className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Eliminar Cuenta</h2>
                    <p className="text-red-100 text-sm">Acción irreversible</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setUserToDelete(null);
                    setDeleteConfirmText("");
                  }}
                  className="text-white hover:bg-white/20 p-2"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Contenido principal */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-6">
                {/* Información del usuario */}
                <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                  <div className="text-center mb-4">
                    <Avatar className="w-16 h-16 mx-auto mb-3 border-4 border-red-200">
                      <AvatarFallback className="bg-red-500 text-white text-lg font-bold">
                        {userToDelete?.nombre?.charAt(0)?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-lg font-semibold text-red-800">
                      {userToDelete?.nombre}
                    </h3>
                    <p className="text-sm text-red-600">
                      {userToDelete?.email}
                    </p>
                  </div>
                </div>

                {/* Advertencia de datos que se eliminarán */}
                <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
                    <div>
                      <h4 className="font-semibold text-amber-800 mb-2">
                        Se eliminarán permanentemente:
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        <div className="flex items-center space-x-2 text-sm text-amber-700">
                          <Activity className="w-4 h-4" />
                          <span>Todo el progreso y mediciones</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-amber-700">
                          <Dumbbell className="w-4 h-4" />
                          <span>Rutinas y ejercicios asignados</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-amber-700">
                          <Apple className="w-4 h-4" />
                          <span>Planes de alimentación</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-amber-700">
                          <MessageCircle className="w-4 h-4" />
                          <span>Historial de conversaciones</span>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-amber-700">
                          <User className="w-4 h-4" />
                          <span>Información personal completa</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Campo de confirmación */}
                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Para confirmar esta acción irreversible:
                    </p>
                    <p className="text-lg font-bold text-red-600 bg-red-50 p-3 rounded-lg border-2 border-red-200">
                      eliminar cuenta
                    </p>
                  </div>
                  <Input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Escribe exactamente: eliminar cuenta"
                    className="w-full h-12 text-center text-lg border-2 focus:border-red-400"
                    autoComplete="off"
                  />
                  {deleteConfirmText && deleteConfirmText.toLowerCase() !== "eliminar cuenta" && (
                    <p className="text-sm text-red-500 text-center">
                      El texto no coincide exactamente
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Botones de acción fijos en la parte inferior */}
            <div className="border-t bg-gray-50 p-6">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setUserToDelete(null);
                    setDeleteConfirmText("");
                  }}
                  className="flex-1 h-12 font-semibold border-2"
                >
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirmDeleteUser}
                  disabled={deleteConfirmText.toLowerCase() !== "eliminar cuenta" || deleteUserMutation.isPending}
                  className="flex-1 h-12 font-semibold bg-red-600 hover:bg-red-700"
                >
                  {deleteUserMutation.isPending ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Eliminando...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar Cuenta</span>
                    </div>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Precios Personalizados */}
      {selectedUserForPricing && (
        <CustomPricingModal
          user={selectedUserForPricing}
          isOpen={showPricingModal}
          onClose={() => {
            setShowPricingModal(false);
            setSelectedUserForPricing(null);
          }}
        />
      )}

      <TrainerBottomNavigation currentPath="/trainer/users" />
    </div>
  );
}

interface UserCardProps {
  user: UserType;
  onViewProfile: () => void;
  onDeleteUser: (user: UserType) => void;
  stats?: {
    activeRoutines: number;
    activeDiets: number;
    lastConnection: string;
    routineTimeLeft: string | null;
    dietTimeLeft: string | null;
  };
}

function UserCard({ user, onViewProfile, onDeleteUser, stats }: UserCardProps) {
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
                  {user.lesiones && user.lesiones.trim() && (
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200 font-medium text-xs">
                      <ShieldAlert className="w-3 h-3 mr-1" />
                      Limitaciones
                    </Badge>
                  )}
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

              {/* Estadísticas en tiempo real */}
              {stats && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="grid grid-cols-3 gap-3 text-xs">
                    <div className="text-center px-2 py-1 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-center mb-1">
                        <Dumbbell className="w-3 h-3 text-blue-500" />
                      </div>
                      <div className="font-semibold text-blue-600">{stats.activeRoutines}</div>
                      <div className="text-gray-500 text-xs">Rutinas</div>
                      {stats.routineTimeLeft && (
                        <div className="text-xs text-orange-600 font-medium">{stats.routineTimeLeft}</div>
                      )}
                    </div>

                    <div className="text-center px-2 py-1 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center justify-center mb-1">
                        <Apple className="w-3 h-3 text-green-500" />
                      </div>
                      <div className="font-semibold text-green-600">{stats.activeDiets}</div>
                      <div className="text-gray-500 text-xs">Dietas</div>
                      {stats.dietTimeLeft && (
                        <div className="text-xs text-orange-600 font-medium">{stats.dietTimeLeft}</div>
                      )}
                    </div>

                    <div className="text-center px-2 py-1 bg-purple-50 rounded-lg border border-purple-200">
                      <div className="flex items-center justify-center mb-1">
                        <Clock className="w-3 h-3 text-purple-500" />
                      </div>
                      <div className="font-semibold text-purple-600 text-xs">
                        {stats.lastConnection || 'Nunca'}
                      </div>
                      <div className="text-gray-500 text-xs">Última conexión</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Botones de acción */}
              <div className="mt-3 pt-3 border-t border-gray-100">
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewProfile();
                    }}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0 font-medium h-9"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Ver Perfil
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedUserForPricing(user);
                      setShowPricingModal(true);
                    }}
                    className="border-orange-200 text-orange-600 hover:bg-orange-50 hover:border-orange-300 h-9 px-3"
                    title="Gestionar precios personalizados"
                  >
                    <DollarSign className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteUser(user);
                    }}
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 h-9 px-3"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Sección de Información de Membresía */}
              {(() => {
                const now = new Date();
                const estadoPago = user.estadoPago;
                const fechaExpiracion = user.fechaExpiracionMembresia ? new Date(user.fechaExpiracionMembresia) : null;
                const fechaInicio = user.fechaInicioMembresia ? new Date(user.fechaInicioMembresia) : null;
                const planMembresia = user.planMembresia;
                
                let statusColor = "gray";
                let statusText = "Sin Membresía";
                let StatusIcon = X;
                let statusBg = "bg-gray-50";
                let statusBorder = "border-gray-200";
                let daysText = "—";
                let planText = "No asignado";
                
                if (estadoPago === "pagado" && fechaExpiracion) {
                  const diffDays = Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                  
                  if (diffDays > 7) {
                    statusColor = "green";
                    statusText = "Membresía Activa";
                    StatusIcon = CheckCircle;
                    statusBg = "bg-green-50";
                    statusBorder = "border-green-200";
                    daysText = `${diffDays} días restantes`;
                  } else if (diffDays > 0) {
                    statusColor = "orange";
                    statusText = "Por Vencer";
                    StatusIcon = Clock;
                    statusBg = "bg-orange-50";
                    statusBorder = "border-orange-200";
                    daysText = `${diffDays} días restantes`;
                  } else {
                    statusColor = "red";
                    statusText = "Membresía Vencida";
                    StatusIcon = AlertCircle;
                    statusBg = "bg-red-50";
                    statusBorder = "border-red-200";
                    daysText = `Vencida hace ${Math.abs(diffDays)} días`;
                  }
                  
                  // Formatear nombre del plan
                  planText = planMembresia === "mensual" ? "Plan Mensual" :
                            planMembresia === "trimestral" ? "Plan Trimestral" :
                            planMembresia === "semestral" ? "Plan Semestral" : planMembresia;
                }
                
                return (
                  <div className={`${statusBg} ${statusBorder} border rounded-xl p-4 mt-4`}>
                    {/* Header con estado */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <StatusIcon className={`w-5 h-5 ${
                          statusColor === "green" ? "text-green-600" :
                          statusColor === "orange" ? "text-orange-600" :
                          statusColor === "red" ? "text-red-600" :
                          "text-gray-600"
                        }`} />
                        <span className={`font-semibold ${
                          statusColor === "green" ? "text-green-700" :
                          statusColor === "orange" ? "text-orange-700" :
                          statusColor === "red" ? "text-red-700" :
                          "text-gray-700"
                        }`}>
                          {statusText}
                        </span>
                      </div>
                      {estadoPago === "pagado" && (
                        <Badge className={`
                          ${statusColor === "green" ? "bg-green-100 text-green-700 border-green-300" :
                            statusColor === "orange" ? "bg-orange-100 text-orange-700 border-orange-300" :
                            statusColor === "red" ? "bg-red-100 text-red-700 border-red-300" :
                            "bg-gray-100 text-gray-700 border-gray-300"
                          } text-xs px-2 py-1
                        `}>
                          {planText}
                        </Badge>
                      )}
                    </div>
                    
                    {/* Grid de información */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Tiempo restante/vencimiento */}
                      <div className="text-center">
                        <div className={`text-lg font-bold ${
                          statusColor === "green" ? "text-green-600" :
                          statusColor === "orange" ? "text-orange-600" :
                          statusColor === "red" ? "text-red-600" :
                          "text-gray-600"
                        }`}>
                          {estadoPago === "pagado" && fechaExpiracion ? 
                            Math.abs(Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) :
                            "—"
                          }
                        </div>
                        <div className="text-xs text-gray-600">
                          {estadoPago === "pagado" && fechaExpiracion ? 
                            (Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) > 0 ? "días restantes" : "días vencido") :
                            "días"
                          }
                        </div>
                      </div>
                      
                      {/* Fecha de vencimiento */}
                      <div className="text-center">
                        <div className="text-lg font-bold text-gray-800">
                          {fechaExpiracion ? 
                            fechaExpiracion.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' }) :
                            "—"
                          }
                        </div>
                        <div className="text-xs text-gray-600">vencimiento</div>
                      </div>
                    </div>
                  </div>
                );
              })()}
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
  onRefreshData?: () => void;
}

function UserProfileModal({ user, isOpen, onClose, userProgress, userRoutines, userDiets, onChat }: UserProfileModalProps) {
  if (!user) return null;

  // Estado para actualización en tiempo real de la membresía
  const [refreshTrigger, setRefreshTrigger] = React.useState(0);

  // Actualizar estadísticas de membresía cada 30 segundos
  React.useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTrigger(prev => prev + 1);
    }, 30000); // 30 segundos

    return () => clearInterval(interval);
  }, []);

  // Actualizar cuando se abre el modal
  React.useEffect(() => {
    if (isOpen) {
      setRefreshTrigger(prev => prev + 1);
    }
  }, [isOpen]);

  // Función para calcular información de membresía en tiempo real
  const calcularMembershipInfo = React.useMemo(() => {
    const now = new Date();
    const estadoPago = user.estadoPago;
    const fechaExpiracion = user.fechaExpiracionMembresia ? new Date(user.fechaExpiracionMembresia) : null;
    const fechaInicio = user.fechaInicioMembresia ? new Date(user.fechaInicioMembresia) : null;
    const planMembresia = user.planMembresia;
    
    let statusColor = "gray";
    let statusText = "Sin Membresía";
    let StatusIcon = X;
    let statusBg = "bg-gray-50";
    let statusBorder = "border-gray-200";
    let daysText = "—";
    let planText = "No asignado";
    
    if (estadoPago === "pagado" && fechaExpiracion) {
      const diffDays = Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffDays > 7) {
        statusColor = "green";
        statusText = "Membresía Activa";
        StatusIcon = CheckCircle;
        statusBg = "bg-green-50";
        statusBorder = "border-green-200";
        daysText = `${diffDays} días restantes`;
      } else if (diffDays > 0) {
        statusColor = "orange";
        statusText = "Por Vencer";
        StatusIcon = Clock;
        statusBg = "bg-orange-50";
        statusBorder = "border-orange-200";
        daysText = `${diffDays} días restantes`;
      } else {
        statusColor = "red";
        statusText = "Membresía Vencida";
        StatusIcon = AlertCircle;
        statusBg = "bg-red-50";
        statusBorder = "border-red-200";
        daysText = `Vencida hace ${Math.abs(diffDays)} días`;
      }
      
      // Formatear nombre del plan
      planText = planMembresia === "mensual" ? "Plan Mensual" :
                planMembresia === "trimestral" ? "Plan Trimestral" :
                planMembresia === "semestral" ? "Plan Semestral" : planMembresia;
    }
    
    return {
      statusColor,
      statusText,
      StatusIcon,
      statusBg,
      statusBorder,
      daysText,
      planText,
      diffDays: fechaExpiracion ? Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : null,
      fechaExpiracion
    };
  }, [user.estadoPago, user.fechaExpiracionMembresia, user.fechaInicioMembresia, user.planMembresia, refreshTrigger]);

  // Calcular estadísticas del progreso
  const calcularEstadisticasProgreso = (progreso: any[]) => {
    if (!progreso || progreso.length === 0) return null;

    const sortedProgress = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const pesoInicial = parseFloat(sortedProgress[0]?.peso || '0');
    const pesoActual = parseFloat(sortedProgress[sortedProgress.length - 1]?.peso || '0');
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
            {/* Información de Membresía */}
            {(() => {
              const membershipInfo = calcularMembershipInfo();
              return (
                <Card className={`${membershipInfo.statusBg} ${membershipInfo.statusBorder} border shadow-sm`}>
                  <CardContent className="p-4">
                    {/* Header con estado */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <membershipInfo.StatusIcon className={`w-5 h-5 ${
                          membershipInfo.statusColor === "green" ? "text-green-600" :
                          membershipInfo.statusColor === "orange" ? "text-orange-600" :
                          membershipInfo.statusColor === "red" ? "text-red-600" :
                          "text-gray-600"
                        }`} />
                        <span className={`font-semibold ${
                          membershipInfo.statusColor === "green" ? "text-green-700" :
                          membershipInfo.statusColor === "orange" ? "text-orange-700" :
                          membershipInfo.statusColor === "red" ? "text-red-700" :
                          "text-gray-700"
                        }`}>
                          {membershipInfo.statusText}
                        </span>
                      </div>
                      {user.estadoPago === "pagado" && (
                        <Badge className={`
                          ${membershipInfo.statusColor === "green" ? "bg-green-100 text-green-700 border-green-300" :
                            membershipInfo.statusColor === "orange" ? "bg-orange-100 text-orange-700 border-orange-300" :
                            membershipInfo.statusColor === "red" ? "bg-red-100 text-red-700 border-red-300" :
                            "bg-gray-100 text-gray-700 border-gray-300"
                          } text-xs px-2 py-1
                        `}>
                          {membershipInfo.planText}
                        </Badge>
                      )}
                    </div>
                    
                    {/* Grid de información */}
                    <div className="grid grid-cols-2 gap-4">
                      {/* Tiempo restante/vencimiento */}
                      <div className="text-center">
                        <div className={`text-lg font-bold ${
                          membershipInfo.statusColor === "green" ? "text-green-600" :
                          membershipInfo.statusColor === "orange" ? "text-orange-600" :
                          membershipInfo.statusColor === "red" ? "text-red-600" :
                          "text-gray-600"
                        }`}>
                          {user.estadoPago === "pagado" && membershipInfo.fechaExpiracion ? 
                            Math.abs(membershipInfo.diffDays || 0) :
                            "—"
                          }
                        </div>
                        <div className="text-xs text-gray-600">
                          {user.estadoPago === "pagado" && membershipInfo.fechaExpiracion ? 
                            ((membershipInfo.diffDays || 0) > 0 ? "días restantes" : "días vencido") :
                            "días"
                          }
                        </div>
                      </div>
                      
                      {/* Fecha de vencimiento */}
                      <div className="text-center">
                        <div className="text-lg font-bold text-gray-800">
                          {membershipInfo.fechaExpiracion ? 
                            membershipInfo.fechaExpiracion.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' }) :
                            "—"
                          }
                        </div>
                        <div className="text-xs text-gray-600">vencimiento</div>
                      </div>
                    </div>

                    {/* Indicador de actualización en tiempo real */}
                    <div className="flex items-center justify-center mt-3 pt-2 border-t border-gray-200">
                      <div className="flex items-center text-xs text-gray-500">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                        Actualización en tiempo real
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })()}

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

            {/* Precios de Membresía */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <DollarSign className="w-4 h-4 mr-2 text-green-500" />
                  Precios de Membresía
                </h3>
                
                {/* Precios por Defecto del Sistema */}
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Precios por Defecto del Sistema</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {/* Plan Mensual Defecto */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                        <span className="text-sm font-medium text-gray-700">Plan Mensual</span>
                      </div>
                      <div className="text-sm font-bold text-gray-700">$799 MXN</div>
                    </div>

                    {/* Plan Trimestral Defecto */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                        <span className="text-sm font-medium text-gray-700">Plan Trimestral</span>
                      </div>
                      <div className="text-sm font-bold text-gray-700">$1,800 MXN</div>
                    </div>

                    {/* Plan Semestral Defecto */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                        <span className="text-sm font-medium text-gray-700">Plan Semestral</span>
                      </div>
                      <div className="text-sm font-bold text-gray-700">$2,400 MXN</div>
                    </div>
                  </div>
                </div>

                {/* Precios Personalizados del Usuario */}
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Precios Personalizados del Usuario</h4>
                  {userCustomPricing && (
                    userCustomPricing.precioMensualPersonalizado || 
                    userCustomPricing.precioTrimestralPersonalizado || 
                    userCustomPricing.precioSemestralPersonalizado
                  ) ? (
                    <div className="grid grid-cols-1 gap-2">
                      {/* Plan Mensual Personalizado */}
                      {userCustomPricing?.precioMensualPersonalizado ? (
                        <div className="flex items-center justify-between p-2 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-300 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                            <span className="text-sm font-medium text-blue-900">Plan Mensual</span>
                          </div>
                          <div className="text-sm font-bold text-blue-700">
                            ${userCustomPricing.precioMensualPersonalizado.toLocaleString()} MXN
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg opacity-50">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                            <span className="text-sm text-gray-500">Plan Mensual</span>
                          </div>
                          <div className="text-xs text-gray-500">Sin personalizar</div>
                        </div>
                      )}

                      {/* Plan Trimestral Personalizado */}
                      {userCustomPricing?.precioTrimestralPersonalizado ? (
                        <div className="flex items-center justify-between p-2 bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-300 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full"></div>
                            <span className="text-sm font-medium text-purple-900">Plan Trimestral</span>
                          </div>
                          <div className="text-sm font-bold text-purple-700">
                            ${userCustomPricing.precioTrimestralPersonalizado.toLocaleString()} MXN
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg opacity-50">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                            <span className="text-sm text-gray-500">Plan Trimestral</span>
                          </div>
                          <div className="text-xs text-gray-500">Sin personalizar</div>
                        </div>
                      )}

                      {/* Plan Semestral Personalizado */}
                      {userCustomPricing?.precioSemestralPersonalizado ? (
                        <div className="flex items-center justify-between p-2 bg-gradient-to-r from-green-50 to-green-100 border border-green-300 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                            <span className="text-sm font-medium text-green-900">Plan Semestral</span>
                          </div>
                          <div className="text-sm font-bold text-green-700">
                            ${userCustomPricing.precioSemestralPersonalizado.toLocaleString()} MXN
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between p-2 bg-gray-50 border border-gray-200 rounded-lg opacity-50">
                          <div className="flex items-center space-x-2">
                            <div className="w-1.5 h-1.5 bg-gray-300 rounded-full"></div>
                            <span className="text-sm text-gray-500">Plan Semestral</span>
                          </div>
                          <div className="text-xs text-gray-500">Sin personalizar</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <AlertCircle className="w-4 h-4 text-orange-500" />
                        <span className="text-sm font-medium text-orange-700">
                          Este usuario no tiene precios personalizados
                        </span>
                      </div>
                      <p className="text-xs text-orange-600 mt-1">
                        Se aplicarán los precios por defecto del sistema
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Estado de Membresía */}
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Award className="w-4 h-4 mr-2 text-yellow-500" />
                  Estado de Membresía
                </h3>
                {(() => {
                  const membershipInfo = getMembershipStatus(user);
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Badge 
                            variant={membershipInfo.badge.variant}
                            className={
                              membershipInfo.badge.color === "green" ? "bg-green-100 text-green-700" :
                              membershipInfo.badge.color === "red" ? "bg-red-100 text-red-700" :
                              membershipInfo.badge.color === "orange" ? "bg-orange-100 text-orange-700" :
                              "bg-blue-100 text-blue-700"
                            }
                          >
                            {membershipInfo.badge.text}
                          </Badge>
                          <span className="text-sm text-gray-600 capitalize">
                            Plan {user.planMembresia}
                          </span>
                        </div>
                      </div>
                      
                      {membershipInfo.status === 'active' && membershipInfo.expirationDate && (
                        <div className="text-sm text-gray-600">
                          <div className="flex items-center space-x-2">
                            <Calendar className="w-4 h-4 text-gray-400" />
                            <span>Vence: {membershipInfo.expirationDate.toLocaleDateString()}</span>
                          </div>
                          {membershipInfo.daysRemaining !== undefined && (
                            <div className="flex items-center space-x-2 mt-1">
                              <Clock className="w-4 h-4 text-gray-400" />
                              <span>{membershipInfo.daysRemaining} días restantes</span>
                            </div>
                          )}
                        </div>
                      )}

                      {membershipInfo.status === 'inactive' && (
                        <div className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">
                          Este usuario no tiene una membresía activa. Contacta al administrador para activar su plan.
                        </div>
                      )}

                      {membershipInfo.status === 'expired' && (
                        <div className="text-sm text-orange-600 bg-orange-50 p-2 rounded-lg">
                          La membresía de este usuario ha expirado. Necesita renovar su plan para continuar.
                        </div>
                      )}
                    </div>
                  );
                })()}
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
            <Card className="bg-white shadow-sm border-l-4 border-l-green-500">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900 text-lg flex items-center">
                    <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mr-3">
                      <Apple className="w-4 h-4 text-white" />
                    </div>
                    Planes Nutricionales
                  </h3>
                  <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                    {userDiets?.length || 0} activos
                  </Badge>
                </div>


                {userDiets && userDiets.length > 0 ? (
                  <div className="space-y-4">
                    {userDiets.map((assignment: any) => {
                      const dieta = assignment.dieta || assignment;
                      const comidas = dieta.comidas ? (Array.isArray(dieta.comidas) ? dieta.comidas : JSON.parse(dieta.comidas || '[]')) : [];
                      const totalComidas = comidas.length;
                      const comidasPorDia = totalComidas > 0 ? Math.ceil(totalComidas / (dieta.duracionDias || 15)) : 0;

                      // Calcular progreso estimado basado en fechas
                      let progressPercentage = 0;
                      if (assignment.fechaInicio && assignment.fechaFin) {
                        const startDate = new Date(assignment.fechaInicio);
                        const endDate = new Date(assignment.fechaFin);
                        const currentDate = new Date();
                        const totalDuration = endDate.getTime() - startDate.getTime();
                        const elapsed = currentDate.getTime() - startDate.getTime();
                        progressPercentage = Math.max(0, Math.min(100, Math.round((elapsed / totalDuration) * 100)));
                      }

                      const fechaInicio = assignment.fechaInicio ? new Date(assignment.fechaInicio) : null;
                      const fechaFin = assignment.fechaFin ? new Date(assignment.fechaFin) : null;
                      const isActive = assignment.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                      return (
                        <div 
                          key={assignment.id} 
                          className={`relative overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                            isActive 
                              ? 'border-green-400 bg-gradient-to-br from-green-50 via-white to-emerald-50 shadow-lg' 
                              : 'border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm'
                          }`}
                        >
                          {/* Header con gradiente */}
                          <div className={`p-4 bg-gradient-to-r ${
                            isActive 
                              ? 'from-green-500 to-emerald-600' 
                              : 'from-gray-400 to-gray-500'
                          }`}>
                            <div className="flex items-start justify-between text-white">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-lg mb-1 truncate">
                                  {dieta.nombre || 'Plan Nutricional'}
                                </h4>
                                <p className="text-white/90 text-sm mb-2 line-clamp-2">
                                  {dieta.descripcion || 'Plan nutricional personalizado diseñado para alcanzar objetivos específicos'}
                                </p>
                                <div className="flex items-center gap-4 text-sm">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-4 h-4" />
                                    {dieta.duracionDias || 15} días
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Target className="w-4 h-4" />
                                    {dieta.objetivoCaloriasdiarias || 1600} cal/día
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-2 flex-shrink-0 ml-4">
                                <Badge className={`text-xs font-semibold ${
                                  isActive 
                                    ? 'bg-white/20 text-white border-white/30' 
                                    : 'bg-white/20 text-white border-white/30'
                                }`}>
                                  {isActive ? 'ACTIVO' : 'INACTIVO'}
                                </Badge>
                                <div className="text-right text-xs text-white/80 hidden">
                                  {progressPercentage}% completado
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Estadísticas detalladas */}
                          <div className="p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 text-center border border-blue-200">
                                <div className="text-xl font-bold text-blue-700">
                                  {dieta.objetivoCaloriasdiarias || 1600}
                                </div>
                                <div className="text-xs text-blue-600 font-medium">Calorías diarias</div>
                              </div>
                              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 text-center border border-purple-200">
                                <div className="text-xl font-bold text-purple-700">
                                  {comidasPorDia || 3}
                                </div>
                                <div className="text-xs text-purple-600 font-medium">Comidas/día</div>
                              </div>
                              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 text-center border border-orange-200">
                                <div className="text-xl font-bold text-orange-700">
                                  {Math.ceil((dieta.duracionDias || 15) / 7)}
                                </div>
                                <div className="text-xs text-orange-600 font-medium">Semanas</div>
                              </div>
                              <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-3 text-center border border-teal-200">
                                <div className="text-xl font-bold text-teal-700">
                                  {totalComidas}
                                </div>
                                <div className="text-xs text-teal-600 font-medium">Recetas totales</div>
                              </div>
                            </div>

                            {/* Barra de progreso */}
                            <div className="mb-4">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-gray-700">Progreso del plan</span>
                                <span className="text-sm font-bold text-gray-900">{progressPercentage}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-500 ${
                                    progressPercentage > 80 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
                                    progressPercentage > 50 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                                    'bg-gradient-to-r from-blue-400 to-blue-500'
                                  }`}
                                  style={{ width: `${progressPercentage}%` }}
                                />
                              </div>
                            </div>

                            {/* Fechas y estado */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                              <div className="flex items-center gap-2 text-gray-600">
                                <Calendar className="w-4 h-4 text-green-500" />
                                <span className="font-medium">Inicio:</span>
                                <span className="text-gray-900">
                                  {fechaInicio ? fechaInicio.toLocaleDateString('es-ES', { 
                                    day: 'numeric', 
                                    month: 'short', 
                                    year: 'numeric' 
                                  }) : 'No definido'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600">
                                <Clock className="w-4 h-4 text-red-500" />
                                <span className="font-medium">Fin:</span>
                                <span className="text-gray-900">
                                  {fechaFin ? fechaFin.toLocaleDateString('es-ES', { 
                                    day: 'numeric', 
                                    month: 'short', 
                                    year: 'numeric' 
                                  }) : 'No definido'}
                                </span>
                              </div>
                            </div>

                            {/* Notas adicionales si existen */}
                            {dieta.notasAdicionales && (
                              <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
                                <div className="flex items-start gap-2">
                                  <Eye className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                                  <div>
                                    <div className="text-xs font-medium text-gray-600 mb-1">Notas del entrenador:</div>
                                    <div className="text-sm text-gray-700">{dieta.notasAdicionales}</div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-green-50 rounded-xl border-2 border-dashed border-gray-300">
                    <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Apple className="w-8 h-8 text-green-500" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 mb-2">Sin planes nutricionales</h4>
                    <p className="text-gray-500 text-sm max-w-sm mx-auto">
                      Este usuario no tiene dietas asignadas actualmente. Puedes asignar un plan desde la sección de nutrición.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Rutinas Asignadas */}
            <Card className="bg-white shadow-sm border-l-4 border-l-blue-500">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900 text-lg flex items-center">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-3">
                      <Dumbbell className="w-4 h-4 text-white" />
                    </div>
                    Rutinas de Entrenamiento
                  </h3>
                  <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
                    {userRoutines?.length || 0} activas
                  </Badge>
                </div>

                {userRoutines && userRoutines.length > 0 ? (
                  <div className="space-y-4">
                    {userRoutines.map((assignment: any) => {
                      const rutina = assignment.rutina || assignment;
                      const ejercicios = rutina.ejercicios || [];
                      const totalEjercicios = ejercicios.length;

                      // Calcular progreso estimado basado en fechas
                      let progressPercentage = 0;
                      if (assignment.fechaInicio && assignment.fechaFin) {
                        const startDate = new Date(assignment.fechaInicio);
                        const endDate = new Date(assignment.fechaFin);
                        const currentDate = new Date();
                        const totalDuration = endDate.getTime() - startDate.getTime();
                        const elapsed = currentDate.getTime() - startDate.getTime();
                        progressPercentage = Math.max(0, Math.min(100, Math.round((elapsed / totalDuration) * 100)));
                      }

                      const fechaInicio = assignment.fechaInicio ? new Date(assignment.fechaInicio) : null;
                      const fechaFin = assignment.fechaFin ? new Date(assignment.fechaFin) : null;
                      const isActive = assignment.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                      // Determinar intensidad basada en dificultad
                      const getDifficultyInfo = (nivel: string) => {
                        switch (nivel) {
                          case 'principiante': return { text: 'Básica', color: 'text-green-700', bg: 'from-green-50 to-green-100', border: 'border-green-200' };
                          case 'intermedio': return { text: 'Media', color: 'text-yellow-700', bg: 'from-yellow-50 to-yellow-100', border: 'border-yellow-200' };
                          case 'avanzado': return { text: 'Alta', color: 'text-red-700', bg: 'from-red-50 to-red-100', border: 'border-red-200' };
                          default: return { text: 'Media', color: 'text-blue-700', bg: 'from-blue-50 to-blue-100', border: 'border-blue-200' };
                        }
                      };

                      const difficultyInfo = getDifficultyInfo(rutina.nivelDificultad);

                      return (
                        <div 
                          key={assignment.id} 
                          className={`relative overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                            isActive 
                              ? 'border-blue-400 bg-gradient-to-br from-blue-50 via-white to-purple-50 shadow-lg' 
                              : 'border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm'
                          }`}
                        >
                          {/* Header con gradiente */}
                          <div className={`p-4 bg-gradient-to-r ${
                            isActive 
                              ? 'from-blue-500 to-purple-600' 
                              : 'from-gray-400 to-gray-500'
                          }`}>
                            <div className="flex items-start justify-between text-white">
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-lg mb-1 truncate">
                                  {rutina.nombre || 'Rutina de Entrenamiento'}
                                </h4>
                                <p className="text-white/90 text-sm mb-2 line-clamp-2">
                                  {rutina.descripcion || rutina.objetivo || 'Rutina personalizada diseñada para mejorar tu condición física'}
                                </p>
                                <div className="flex items-center gap-4 text-sm">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-4 h-4" />
                                    {rutina.duracionDias || 30} días
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Activity className="w-4 h-4" />
                                    {rutina.diasPorSemana || 3}x/semana
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {rutina.tiempoEstimado || 45} min
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-2 flex-shrink-0 ml-4">
                                <Badge className={`text-xs font-semibold ${
                                  isActive 
                                    ? 'bg-white/20 text-white border-white/30' 
                                    : 'bg-white/20 text-white border-white/30'
                                }`}>
                                  {isActive ? 'ACTIVO' : 'INACTIVO'}
                                </Badge>
                                <div className="text-right text-xs text-white/80 hidden">
                                  {progressPercentage}% completado
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Estadísticas detalladas */}
                          <div className="p-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                              <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-3 text-center border border-indigo-200">
                                <div className="text-xl font-bold text-indigo-700">
                                  {rutina.diasPorSemana || 3}
                                </div>
                                <div className="text-xs text-indigo-600 font-medium">Días/semana</div>
                              </div>
                              <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-lg p-3 text-center border border-cyan-200">
                                <div className="text-xl font-bold text-cyan-700">
                                  {rutina.tiempoEstimado || 45}
                                </div>
                                <div className="text-xs text-cyan-600 font-medium">Min/sesión</div>
                              </div>
                              <div className={`bg-gradient-to-br ${difficultyInfo.bg} rounded-lg p-3 text-center border ${difficultyInfo.border}`}>
                                <div className={`text-xl font-bold ${difficultyInfo.color}`}>
                                  {difficultyInfo.text}
                                </div>
                                <div className={`text-xs font-medium ${difficultyInfo.color.replace('700', '600')}`}>Intensidad</div>
                              </div>
                              <div className="bg-gradient-to-br from-violet-50 to-violet-100 rounded-lg p-3 text-center border border-violet-200">
                                <div className="text-xl font-bold text-violet-700">
                                  {totalEjercicios}
                                </div>
                                <div className="text-xs text-violet-600 font-medium">Ejercicios</div>
                              </div>
                            </div>

                            {/* Equipamiento necesario */}
                            {rutina.equipoNecesario && rutina.equipoNecesario.length > 0 && (
                              <div className="mb-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
                                <div className="flex items-center gap-2 mb-2">
                                  <Award className="w-4 h-4 text-amber-600" />
                                  <span className="text-sm font-medium text-amber-800">Equipamiento necesario:</span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {rutina.equipoNecesario.map((equipo: string, index: number) => (
                                    <Badge key={index} variant="outline" className="text-xs text-amber-700 border-amber-300 bg-amber-100">
                                      {equipo}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Barra de progreso */}
                            <div className="mb-4">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium text-gray-700">Progreso de la rutina</span>
                                <span className="text-sm font-bold text-gray-900">{progressPercentage}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-500 ${
                                    progressPercentage > 80 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
                                    progressPercentage > 50 ? 'bg-gradient-to-r from-blue-400 to-purple-500' :
                                    'bg-gradient-to-r from-blue-400 to-blue-500'
                                  }`}
                                  style={{ width: `${progressPercentage}%` }}
                                />
                              </div>
                            </div>

                            {/* Fechas y estado */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                              <div className="flex items-center gap-2 text-gray-600">
                                <Calendar className="w-4 h-4 text-blue-500" />
                                <span className="font-medium">Inicio:</span>
                                <span className="text-gray-900">
                                  {fechaInicio ? fechaInicio.toLocaleDateString('es-ES', { 
                                    day: 'numeric', 
                                    month: 'short', 
                                    year: 'numeric' 
                                  }) : 'No definido'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600">
                                <Clock className="w-4 h-4 text-red-500" />
                                <span className="font-medium">Fin:</span>
                                <span className="text-gray-900">
                                  {fechaFin ? fechaFin.toLocaleDateString('es-ES', { 
                                    day: 'numeric', 
                                    month: 'short', 
                                    year: 'numeric' 
                                  }) : 'No definido'}
                                </span>
                              </div>
                            </div>

                            {/* Notas adicionales si existen */}
                            {rutina.notasAdicionales && (
                              <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
                                <div className="flex items-start gap-2">
                                  <Eye className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                                  <div>
                                    <div className="text-xs font-medium text-gray-600 mb-1">Notas del entrenador:</div>
                                    <div className="text-sm text-gray-700">{rutina.notasAdicionales}</div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-dashed border-gray-300">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Dumbbell className="w-8 h-8 text-blue-500" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-700 mb-2">Sin rutinas de entrenamiento</h4>
                    <p className="text-gray-500 text-sm max-w-sm mx-auto">
                      Este usuario no tiene rutinas asignadas actualmente. Puedes asignar una rutina desde la sección de entrenamientos.
                    </p>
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