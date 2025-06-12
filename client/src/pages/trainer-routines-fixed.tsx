import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { ExerciseCreationModal } from "@/components/exercise-creation-modal";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Search, 
  Users,
  Eye,
  Edit,
  Trash2,
  Dumbbell,
  Clock,
  Target,
  Calendar,
  Activity,
  TrendingUp,
  CheckCircle,
  BookOpen,
  Zap,
  UserCheck,
  X,
  ArrowLeft,
  ArrowRight,
  FileText,
  ListChecks,
  Camera,
  Save
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Esquemas de validación
const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  duracionSemanas: z.number().min(1).max(52),
  duracionDias: z.number().refine((val) => val === 15 || val === 30, {
    message: "La duración debe ser 15 o 30 días"
  }),
  diasPorSemana: z.number().min(1).max(7),
  tiempoEstimado: z.number().optional(),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional(),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    dia: z.number().min(1).max(30),
    orden: z.number().min(1),
    series: z.number().min(1),
    repeticiones: z.string(),
    peso: z.string().optional(),
    descanso: z.number().optional(),
    notas: z.string().optional(),
    tiempoEjecucion: z.number().optional()
  })).default([])
});

type RutinaForm = z.infer<typeof rutinaSchema>;

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'assignments'>('exercises');
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showRoutineDialog, setShowRoutineDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingExercise, setEditingExercise] = useState<any>(null);
  const [editingRoutine, setEditingRoutine] = useState<any>(null);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: ejercicios = [], isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user,
    retry: 1,
    refetchOnWindowFocus: false
  });

  // Forms
  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      duracionSemanas: 4,
      duracionDias: 15,
      diasPorSemana: 3,
      tiempoEstimado: 60,
      equipoNecesario: [],
      notasAdicionales: "",
      ejercicios: []
    }
  });

  // Mutations
  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/ejercicios/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "✅ Ejercicio eliminado exitosamente" });
    }
  });

  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm) => {
      const response = await apiRequest("POST", "/api/rutinas", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowRoutineDialog(false);
      rutinaForm.reset();
      setEditingRoutine(null);
      toast({ title: "✅ Rutina creada exitosamente" });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RutinaForm }) => {
      const response = await apiRequest("PUT", `/api/rutinas/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowRoutineDialog(false);
      rutinaForm.reset();
      setEditingRoutine(null);
      toast({ title: "✅ Rutina actualizada exitosamente" });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/rutinas/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "✅ Rutina eliminada exitosamente" });
    }
  });

  const assignRoutineMutation = useMutation({
    mutationFn: async ({ rutinaId, usuarioIds }: { rutinaId: number; usuarioIds: number[] }) => {
      const promises = usuarioIds.map(usuarioId =>
        apiRequest("POST", "/api/rutinas/asignar", {
          usuarioId,
          rutinaId,
          entrenadorId: user.id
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
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la rutina",
        variant: "destructive"
      });
    }
  });

  // Filtrar ejercicios
  const ejerciciosFiltrados = Array.isArray(ejercicios) ? ejercicios.filter((ejercicio: any) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  }) : [];

  // Filtrar usuarios (solo mostrar usuarios, no entrenadores)
  const usuariosFiltrados = Array.isArray(usuarios) ? usuarios.filter((usuario: any) => usuario.rol !== "entrenador") : [];

  // Estadísticas
  const stats = {
    totalEjercicios: Array.isArray(ejercicios) ? ejercicios.length : 0,
    totalRutinas: Array.isArray(rutinas) ? rutinas.length : 0,
    rutinasAsignadas: Array.isArray(asignaciones) ? asignaciones.filter((a: any) => a.activa).length : 0,
    usuariosConRutinas: Array.isArray(asignaciones) ? new Set(asignaciones.filter((a: any) => a.activa).map((a: any) => a.usuarioId)).size : 0
  };

  const handleEditExercise = (ejercicio: any) => {
    console.log("Editando ejercicio:", ejercicio);
    setEditingExercise(ejercicio);
    setShowExerciseDialog(true);
  };

  const handleNewExercise = () => {
    console.log("Creando nuevo ejercicio");
    setEditingExercise(null);
    setShowExerciseDialog(true);
  };

  const handleEditRoutine = (rutina: any) => {
    setEditingRoutine(rutina);
    rutinaForm.reset({
      nombre: rutina.nombre,
      descripcion: rutina.descripcion || "",
      objetivo: rutina.objetivo,
      nivelDificultad: rutina.nivelDificultad,
      duracionSemanas: rutina.duracionSemanas,
      duracionDias: rutina.duracionDias || 15,
      diasPorSemana: rutina.diasPorSemana,
      tiempoEstimado: rutina.tiempoEstimado || 60,
      equipoNecesario: rutina.equipoNecesario || [],
      notasAdicionales: rutina.notasAdicionales || "",
      ejercicios: rutina.ejercicios || []
    });
    setShowRoutineDialog(true);
  };

  const handleUserSelect = (userId: number) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === usuariosFiltrados.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(usuariosFiltrados.map((u: any) => u.id));
    }
  };

  const handleAssignContent = (rutinaId: number) => {
    assignRoutineMutation.mutate({ rutinaId, usuarioIds: selectedUsers });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <MobileHeader 
        title="Gestión de Rutinas"
        showBackButton={true}
        onBackClick={() => setLocation("/trainer/dashboard")}
      />
      
      <main className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Estadísticas */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Dumbbell className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalEjercicios}</p>
                  <p className="text-sm text-gray-500">Ejercicios</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalRutinas}</p>
                  <p className="text-sm text-gray-500">Rutinas</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.rutinasAsignadas}</p>
                  <p className="text-sm text-gray-500">Asignadas</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.usuariosConRutinas}</p>
                  <p className="text-sm text-gray-500">Usuarios</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs de navegación */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-gray-50 p-1 m-4 rounded-lg">
              <TabsTrigger value="exercises" className="flex items-center gap-2">
                <Dumbbell className="w-4 h-4" />
                Ejercicios
              </TabsTrigger>
              <TabsTrigger value="routines" className="flex items-center gap-2">
                <Target className="w-4 h-4" />
                Rutinas
              </TabsTrigger>
              <TabsTrigger value="assignments" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Asignaciones
              </TabsTrigger>
            </TabsList>

            {/* Tab: Ejercicios */}
            <TabsContent value="exercises" className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Biblioteca de Ejercicios</h2>
                  <p className="text-gray-600">Gestiona y organiza tu colección de ejercicios</p>
                </div>
                <Button
                  onClick={handleNewExercise}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold h-11 px-6 shadow-lg shadow-blue-600/25"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Ejercicio
                </Button>
              </div>

              {/* Filtros */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Filtrar por categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las categorías</SelectItem>
                    <SelectItem value="pecho">Pecho</SelectItem>
                    <SelectItem value="espalda">Espalda</SelectItem>
                    <SelectItem value="hombros">Hombros</SelectItem>
                    <SelectItem value="biceps">Bíceps</SelectItem>
                    <SelectItem value="triceps">Tríceps</SelectItem>
                    <SelectItem value="abdomen">Abdomen</SelectItem>
                    <SelectItem value="gluteos">Glúteos</SelectItem>
                    <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                    <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                    <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Lista de ejercicios */}
              {ejerciciosLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...Array(6)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-4">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded mb-4"></div>
                        <div className="flex gap-2">
                          <div className="h-6 bg-gray-200 rounded flex-1"></div>
                          <div className="h-6 bg-gray-200 rounded flex-1"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : ejerciciosFiltrados.length === 0 ? (
                <div className="text-center py-12">
                  <Dumbbell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay ejercicios</h3>
                  <p className="text-gray-500 mb-4">
                    {searchTerm || categoryFilter !== "all" 
                      ? "No se encontraron ejercicios con los filtros aplicados" 
                      : "Comienza creando tu primer ejercicio"
                    }
                  </p>
                  <Button onClick={handleNewExercise}>
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Primer Ejercicio
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ejerciciosFiltrados.map((ejercicio: any) => (
                    <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="font-semibold text-gray-900 line-clamp-2">{ejercicio.nombre}</h3>
                          <div className="flex gap-1 ml-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditExercise(ejercicio)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteEjercicioMutation.mutate(ejercicio.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                        
                        <div className="flex gap-2 mb-3">
                          <Badge variant="secondary" className="text-xs">
                            {ejercicio.categoria?.replace('_', ' ')}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              ejercicio.nivelDificultad === 'principiante' ? 'border-green-200 text-green-700' :
                              ejercicio.nivelDificultad === 'intermedio' ? 'border-yellow-200 text-yellow-700' :
                              'border-red-200 text-red-700'
                            }`}
                          >
                            {ejercicio.nivelDificultad}
                          </Badge>
                        </div>
                        
                        {ejercicio.descripcion && (
                          <p className="text-sm text-gray-600 line-clamp-2 mb-3">{ejercicio.descripcion}</p>
                        )}
                        
                        <div className="flex items-center text-xs text-gray-500">
                          <Clock className="w-3 h-3 mr-1" />
                          Creado {new Date(ejercicio.createdAt).toLocaleDateString()}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Tab: Rutinas */}
            <TabsContent value="routines" className="p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Rutinas de Entrenamiento</h2>
                  <p className="text-gray-600">Crea y administra rutinas personalizadas</p>
                </div>
                <Button
                  onClick={() => setShowRoutineDialog(true)}
                  className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold h-11 px-6 shadow-lg shadow-purple-600/25"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Rutina
                </Button>
              </div>

              {/* Lista de rutinas */}
              {rutinasLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[...Array(4)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-6">
                        <div className="h-6 bg-gray-200 rounded mb-4"></div>
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded mb-4"></div>
                        <div className="flex gap-2">
                          <div className="h-8 bg-gray-200 rounded flex-1"></div>
                          <div className="h-8 bg-gray-200 rounded flex-1"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : Array.isArray(rutinas) && rutinas.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay rutinas</h3>
                  <p className="text-gray-500 mb-4">Comienza creando tu primera rutina de entrenamiento</p>
                  <Button onClick={() => setShowRoutineDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Crear Primera Rutina
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(rutinas as any[]).map((rutina: any) => (
                    <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="font-bold text-lg text-gray-900 mb-1">{rutina.nombre}</h3>
                            {rutina.descripcion && (
                              <p className="text-sm text-gray-600 line-clamp-2">{rutina.descripcion}</p>
                            )}
                          </div>
                          <div className="flex gap-1 ml-4">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEditRoutine(rutina)}
                              className="h-8 w-8 p-0"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteRutinaMutation.mutate(rutina.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4">
                          <div className="flex items-center gap-2">
                            <Target className="w-4 h-4 text-purple-600" />
                            <span className="text-sm text-gray-600 capitalize">{rutina.objetivo}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-gray-600 capitalize">{rutina.nivelDificultad}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-blue-600" />
                            <span className="text-sm text-gray-600">{rutina.duracionSemanas} semanas</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-orange-600" />
                            <span className="text-sm text-gray-600">{rutina.diasPorSemana}x/semana</span>
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedRoutine(rutina);
                              setShowAssignDialog(true);
                            }}
                            className="flex-1"
                          >
                            <UserCheck className="w-4 h-4 mr-2" />
                            Asignar
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1">
                            <Eye className="w-4 h-4 mr-2" />
                            Ver Detalles
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Tab: Asignaciones */}
            <TabsContent value="assignments" className="p-6 space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Asignaciones Activas</h2>
                <p className="text-gray-600">Monitorea el progreso de tus usuarios</p>
              </div>

              {Array.isArray(asignaciones) && asignaciones.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay asignaciones</h3>
                  <p className="text-gray-500">Las rutinas asignadas a usuarios aparecerán aquí</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {(asignaciones as any[]).map((asignacion: any) => (
                    <Card key={asignacion.id} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-lg text-gray-900">{asignacion.usuarioNombre}</h3>
                              <Badge variant={asignacion.activa ? "default" : "secondary"}>
                                {asignacion.activa ? "Activa" : "Completada"}
                              </Badge>
                            </div>
                            <p className="text-gray-600 mb-1">{asignacion.rutinaNombre}</p>
                            <p className="text-sm text-gray-500">
                              Asignada el {new Date(asignacion.fechaAsignacion).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-center">
                              <p className="text-2xl font-bold text-blue-600">{asignacion.progreso?.semanaActual || 1}</p>
                              <p className="text-xs text-gray-500">Semana</p>
                            </div>
                            <Button variant="outline" size="sm">
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Progreso
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Modal simplificado para crear/editar ejercicio */}
        <ExerciseCreationModal 
          open={showExerciseDialog} 
          onOpenChange={setShowExerciseDialog}
          editingExercise={editingExercise}
        />

        {/* Dialog para asignar rutina */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Asignar Rutina: {selectedRoutine?.nombre}</DialogTitle>
              <DialogDescription>
                Selecciona los usuarios a los que quieres asignar esta rutina
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Usuarios disponibles</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                >
                  {selectedUsers.length === usuariosFiltrados.length ? "Deseleccionar todos" : "Seleccionar todos"}
                </Button>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2">
                {usuariosFiltrados.map((usuario: any) => (
                  <div key={usuario.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                    <Checkbox
                      checked={selectedUsers.includes(usuario.id)}
                      onCheckedChange={() => handleUserSelect(usuario.id)}
                    />
                    <div className="flex-1">
                      <p className="font-medium">{usuario.nombre}</p>
                      <p className="text-sm text-gray-500">{usuario.email}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowAssignDialog(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={() => selectedRoutine && handleAssignContent(selectedRoutine.id)}
                  disabled={selectedUsers.length === 0 || assignRoutineMutation.isPending}
                >
                  {assignRoutineMutation.isPending ? "Asignando..." : `Asignar a ${selectedUsers.length} usuario(s)`}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation />
    </div>
  );
}