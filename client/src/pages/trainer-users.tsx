import { useState } from "react";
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
  Activity
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import type { User, Rutina, Dieta } from "../../../shared/schema";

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

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: usuarios = [], isLoading: loadingUsers } = useQuery<User[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  const { data: rutinas = [] } = useQuery<Rutina[]>({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  const { data: dietas = [] } = useQuery<Dieta[]>({
    queryKey: ["/api/dietas"],
    enabled: !!user
  });

  // Filtrar usuarios
  const filteredUsers = usuarios.filter(usuario => {
    if (usuario.rol === "entrenador") return false;
    
    const matchesSearch = usuario.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         usuario.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterStatus === "all" || 
                         (filterStatus === "active" && usuario.registroCompleto) ||
                         (filterStatus === "pending" && !usuario.registroCompleto);
    
    return matchesSearch && matchesFilter;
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

  const activeUsers = usuarios.filter(u => u.registroCompleto && u.rol !== "entrenador");
  const pendingUsers = usuarios.filter(u => !u.registroCompleto && u.rol !== "entrenador");

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold mb-2">Gestión de Usuarios</h1>
                <p className="text-blue-100">Administra y asigna contenido a tus clientes</p>
              </div>
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-2xl flex items-center justify-center">
                <Users className="w-8 h-8" />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{usuarios.length}</p>
                <p className="text-sm opacity-90">Total</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{activeUsers.length}</p>
                <p className="text-sm opacity-90">Activos</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{pendingUsers.length}</p>
                <p className="text-sm opacity-90">Pendientes</p>
              </div>
            </div>
          </div>
        </section>

        {/* Filtros y búsqueda */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="space-y-4">
                {/* Búsqueda */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar por nombre o email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Filtros */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Filter className="w-4 h-4 text-gray-500" />
                      <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos</SelectItem>
                          <SelectItem value="active">Activos</SelectItem>
                          <SelectItem value="pending">Pendientes</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {filteredUsers.length > 0 && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={handleSelectAll}
                      >
                        {selectedUsers.length === filteredUsers.length ? "Deseleccionar" : "Seleccionar"} todos
                      </Button>
                    )}
                  </div>

                  {selectedUsers.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-600">
                        {selectedUsers.length} seleccionado(s)
                      </span>
                      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
                        <DialogTrigger asChild>
                          <Button size="sm">
                            Asignar contenido
                          </Button>
                        </DialogTrigger>
                        <AssignmentDialog
                          selectedUsers={selectedUsers}
                          assignmentType={assignmentType}
                          setAssignmentType={setAssignmentType}
                          rutinas={rutinas}
                          dietas={dietas}
                          onAssign={handleAssignContent}
                          isLoading={assignRoutineMutation.isPending || assignDietMutation.isPending}
                        />
                      </Dialog>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de usuarios */}
        <section className="px-4">
          {loadingUsers ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="bg-white">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2"></div>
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
                  isSelected={selectedUsers.includes(usuario.id)}
                  onSelect={() => handleUserSelect(usuario.id)}
                  onViewProfile={() => setLocation(`/coach?cliente=${usuario.id}`)}
                />
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm">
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

      <TrainerBottomNavigation currentPath="/trainer/users" />
    </div>
  );
}

interface UserCardProps {
  user: User;
  isSelected: boolean;
  onSelect: () => void;
  onViewProfile: () => void;
}

function UserCard({ user, isSelected, onSelect, onViewProfile }: UserCardProps) {
  const getStatusBadge = () => {
    if (user.registroCompleto) {
      return (
        <Badge className="bg-green-100 text-green-700 border-green-200">
          <CheckCircle className="w-3 h-3 mr-1" />
          Activo
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200">
          <AlertCircle className="w-3 h-3 mr-1" />
          Pendiente
        </Badge>
      );
    }
  };

  const getObjectiveIcon = () => {
    switch (user.objetivo) {
      case "ganar_musculo":
        return <Dumbbell className="w-4 h-4 text-blue-600" />;
      case "perder_peso":
        return <Activity className="w-4 h-4 text-red-600" />;
      case "mantenimiento":
        return <Target className="w-4 h-4 text-green-600" />;
      case "resistencia":
        return <Award className="w-4 h-4 text-purple-600" />;
      default:
        return <Target className="w-4 h-4 text-gray-600" />;
    }
  };

  return (
    <Card className={`bg-white shadow-sm transition-all ${isSelected ? 'ring-2 ring-blue-500' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-center space-x-3">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onSelect}
            className="data-[state=checked]:bg-blue-600"
          />
          
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
              {user.nombre?.charAt(0)?.toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="font-semibold text-gray-900 truncate">{user.nombre}</h4>
              {getStatusBadge()}
            </div>
            
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Mail className="w-3 h-3" />
                <span className="truncate">{user.email}</span>
              </div>
              {user.telefono && (
                <div className="flex items-center space-x-1">
                  <Phone className="w-3 h-3" />
                  <span>{user.telefono}</span>
                </div>
              )}
            </div>

            {user.registroCompleto && (
              <div className="flex items-center space-x-4 mt-2 text-xs">
                <div className="flex items-center space-x-1">
                  {getObjectiveIcon()}
                  <span className="capitalize">{user.objetivo?.replace('_', ' ')}</span>
                </div>
                {user.experiencia && (
                  <div className="flex items-center space-x-1">
                    <Award className="w-3 h-3 text-gray-500" />
                    <span className="capitalize">{user.experiencia}</span>
                  </div>
                )}
                {user.edad && (
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3 text-gray-500" />
                    <span>{user.edad} años</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col space-y-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onViewProfile}
              className="text-xs"
            >
              <MessageCircle className="w-3 h-3 mr-1" />
              Chat
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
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