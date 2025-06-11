import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { 
  Dumbbell, Plus, Search, Edit, Trash2, Eye, Clock, Users, Target, 
  ArrowUp, ArrowDown, X, PlayCircle, StopCircle, Activity, Settings,
  Calendar, CheckCircle, AlertCircle, TrendingUp, UserCheck, UserMinus,
  Filter, MoreVertical, Zap, Timer
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Rutina, Ejercicio, User } from "@shared/schema";

// Schema para crear rutinas
const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(5).max(300),
  imagenUrl: z.string().url().optional().or(z.literal("")),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    orden: z.number(),
    series: z.number().min(1),
    repeticiones: z.number().min(1),
    duracion: z.number().min(1),
    descanso: z.number().min(0)
  })).min(1, "Debe incluir al menos un ejercicio")
});

type RutinaForm = z.infer<typeof rutinaSchema>;

interface EjercicioEnRutina {
  ejercicioId: number;
  orden: number;
  series: number;
  repeticiones: number;
  duracion: number;
  descanso: number;
  ejercicio?: Ejercicio;
}

interface RutinaAsignada {
  id: number;
  usuarioId: number;
  rutinaId: number;
  entrenadorId: number;
  fechaInicio?: Date;
  fechaFin?: Date;
  fechaAsignacion: Date;
  activa: boolean;
  rutina?: Rutina;
  usuario?: User;
}

export default function TrainerExercises() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  
  // Estados para el manejo de la interfaz
  const [activeTab, setActiveTab] = useState("biblioteca");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [selectedRutina, setSelectedRutina] = useState<Rutina | null>(null);
  const [ejerciciosEnRutina, setEjerciciosEnRutina] = useState<EjercicioEnRutina[]>([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingRutina, setEditingRutina] = useState<Rutina | null>(null);

  // Queries para obtener datos
  const { data: rutinas = [], isLoading: loadingRutinas } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: ejercicios = [], isLoading: loadingEjercicios } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: asignaciones = [], isLoading: loadingAsignaciones } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user && user.rol === "entrenador"
  });

  // Form para crear/editar rutinas
  const form = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "principiante",
      tiempoEstimado: 30,
      imagenUrl: "",
      esPublica: false,
      ejercicios: []
    }
  });

  // Mutation para crear rutina
  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm) => {
      return apiRequest("/api/rutinas", {
        method: "POST",
        body: data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setIsCreateDialogOpen(false);
      setEjerciciosEnRutina([]);
      form.reset();
      toast({
        title: "Rutina creada",
        description: "La rutina se ha creado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo crear la rutina",
      });
    }
  });

  // Mutation para actualizar rutina
  const updateRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { id: number }) => {
      const { id, ...rutinaData } = data;
      return apiRequest(`/api/rutinas/${id}`, {
        method: "PUT",
        body: rutinaData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setIsCreateDialogOpen(false);
      setIsEditMode(false);
      setEditingRutina(null);
      setEjerciciosEnRutina([]);
      form.reset();
      toast({
        title: "Rutina actualizada",
        description: "La rutina se ha actualizado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo actualizar la rutina",
      });
    }
  });

  // Mutation para eliminar rutina
  const deleteRutinaMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/rutinas/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({
        title: "Rutina eliminada",
        description: "La rutina se ha eliminado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo eliminar la rutina",
      });
    }
  });

  // Mutation para asignar rutina
  const assignRutinaMutation = useMutation({
    mutationFn: async ({ rutinaId, usuarioId }: { rutinaId: number; usuarioId: number }) => {
      return apiRequest("/api/rutinas/asignar", {
        method: "POST",
        body: { rutinaId, usuarioId }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      setIsAssignDialogOpen(false);
      setSelectedRutina(null);
      toast({
        title: "Rutina asignada",
        description: "La rutina se ha asignado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo asignar la rutina",
      });
    }
  });

  // Mutation para desasignar rutina
  const unassignRutinaMutation = useMutation({
    mutationFn: async (asignacionId: number) => {
      return apiRequest(`/api/rutinas/desasignar/${asignacionId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      toast({
        title: "Rutina desasignada",
        description: "La rutina se ha desasignado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo desasignar la rutina",
      });
    }
  });

  // Funciones para manejar rutinas
  const handleEditRutina = (rutina: Rutina) => {
    setIsEditMode(true);
    setEditingRutina(rutina);
    setIsCreateDialogOpen(true);
    
    // Cargar datos en el formulario
    form.reset({
      nombre: rutina.nombre,
      descripcion: rutina.descripcion || "",
      dificultad: rutina.dificultad as any,
      tiempoEstimado: rutina.tiempoEstimado,
      imagenUrl: rutina.imagenUrl || "",
      esPublica: rutina.esPublica || false,
      ejercicios: []
    });

    // Cargar ejercicios de la rutina
    if (rutina.ejercicios) {
      setEjerciciosEnRutina(rutina.ejercicios.map((ej: any) => ({
        ejercicioId: ej.ejercicioId,
        orden: ej.orden,
        series: ej.series,
        repeticiones: ej.repeticiones,
        duracion: ej.duracion,
        descanso: ej.descanso,
        ejercicio: ejercicios.find((e: Ejercicio) => e.id === ej.ejercicioId)
      })));
    }
  };

  const handleDeleteRutina = (rutina: Rutina) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar la rutina "${rutina.nombre}"?`)) {
      deleteRutinaMutation.mutate(rutina.id);
    }
  };

  const handleAssignRutina = (rutina: Rutina) => {
    setSelectedRutina(rutina);
    setIsAssignDialogOpen(true);
  };

  const openCreateDialog = () => {
    setIsEditMode(false);
    setEditingRutina(null);
    setEjerciciosEnRutina([]);
    form.reset();
    setIsCreateDialogOpen(true);
  };

  const closeCreateDialog = () => {
    setIsCreateDialogOpen(false);
    setIsEditMode(false);
    setEditingRutina(null);
    setEjerciciosEnRutina([]);
    form.reset();
  };

  // Agregar ejercicio a la rutina
  const agregarEjercicio = () => {
    const nuevoEjercicio: EjercicioEnRutina = {
      ejercicioId: 0,
      orden: ejerciciosEnRutina.length + 1,
      series: 3,
      repeticiones: 10,
      duracion: 60,
      descanso: 60
    };
    setEjerciciosEnRutina([...ejerciciosEnRutina, nuevoEjercicio]);
  };

  const eliminarEjercicio = (index: number) => {
    const nuevosEjercicios = ejerciciosEnRutina.filter((_, i) => i !== index);
    setEjerciciosEnRutina(nuevosEjercicios.map((ej, i) => ({ ...ej, orden: i + 1 })));
  };

  const actualizarEjercicio = (index: number, campo: keyof EjercicioEnRutina, valor: any) => {
    const nuevosEjercicios = [...ejerciciosEnRutina];
    nuevosEjercicios[index] = { ...nuevosEjercicios[index], [campo]: valor };
    
    if (campo === "ejercicioId") {
      nuevosEjercicios[index].ejercicio = ejercicios.find((e: Ejercicio) => e.id === valor);
    }
    
    setEjerciciosEnRutina(nuevosEjercicios);
  };

  // Filtrar rutinas
  const filteredRutinas = rutinas.filter((rutina: Rutina) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (rutina.descripcion || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = selectedDifficulty === "all" || rutina.dificultad === selectedDifficulty;
    
    return matchesSearch && matchesDifficulty;
  });

  // Estadísticas
  const totalRutinas = rutinas.length;
  const rutinasPorDificultad = {
    principiante: rutinas.filter((r: Rutina) => r.dificultad === "principiante").length,
    intermedio: rutinas.filter((r: Rutina) => r.dificultad === "intermedio").length,
    avanzado: rutinas.filter((r: Rutina) => r.dificultad === "avanzado").length
  };
  const totalAsignaciones = asignaciones.length;
  const asignacionesActivas = asignaciones.filter((a: RutinaAsignada) => a.activa).length;

  const onSubmit = async (data: RutinaForm) => {
    const rutinaData = {
      ...data,
      ejercicios: ejerciciosEnRutina.filter(ej => ej.ejercicioId > 0)
    };

    if (rutinaData.ejercicios.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Debes agregar al menos un ejercicio a la rutina",
      });
      return;
    }

    if (isEditMode && editingRutina) {
      updateRutinaMutation.mutate({ ...rutinaData, id: editingRutina.id });
    } else {
      createRutinaMutation.mutate(rutinaData);
    }
  };

  // Función para obtener el color de la dificultad
  const getDificultadColor = (dificultad: string) => {
    switch (dificultad) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (!user || user.rol !== "entrenador") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Acceso restringido</h2>
          <p className="text-gray-600">Solo los entrenadores pueden acceder a esta sección.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 pb-20">
      <MobileHeader title="Rutinas de Ejercicios" />
      <div className="container mx-auto px-4 pt-20 pb-8">
        {/* Header con estadísticas */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl text-white shadow-lg">
              <Dumbbell className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Rutinas de Ejercicios</h1>
              <p className="text-gray-600">Crea y asigna rutinas personalizadas a tus usuarios</p>
            </div>
          </div>

          {/* Tarjetas de estadísticas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm font-medium">Total Rutinas</p>
                    <p className="text-3xl font-bold">{totalRutinas}</p>
                  </div>
                  <Dumbbell className="h-8 w-8 text-orange-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Principiante</p>
                    <p className="text-3xl font-bold">{rutinasPorDificultad.principiante}</p>
                  </div>
                  <Target className="h-8 w-8 text-green-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Asignaciones</p>
                    <p className="text-3xl font-bold">{totalAsignaciones}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Activas</p>
                    <p className="text-3xl font-bold">{asignacionesActivas}</p>
                  </div>
                  <Activity className="h-8 w-8 text-purple-200" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Tabs de navegación */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-lg border-0">
            <TabsList className="grid w-full grid-cols-2 bg-gray-100">
              <TabsTrigger value="biblioteca" className="data-[state=active]:bg-white">
                <Dumbbell className="h-4 w-4 mr-2" />
                Biblioteca de Rutinas
              </TabsTrigger>
              <TabsTrigger value="asignaciones" className="data-[state=active]:bg-white">
                <Users className="h-4 w-4 mr-2" />
                Asignaciones
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab de Biblioteca de Rutinas */}
          <TabsContent value="biblioteca" className="space-y-6">
            {/* Controles de búsqueda y filtros */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                  <div className="flex flex-col sm:flex-row gap-4 items-center flex-1">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Buscar rutinas..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-white"
                      />
                    </div>
                    
                    <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                      <SelectTrigger className="w-full sm:w-48 bg-white">
                        <SelectValue placeholder="Dificultad" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las dificultades</SelectItem>
                        <SelectItem value="principiante">Principiante</SelectItem>
                        <SelectItem value="intermedio">Intermedio</SelectItem>
                        <SelectItem value="avanzado">Avanzado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button onClick={openCreateDialog} className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white shadow-lg">
                    <Plus className="h-4 w-4 mr-2" />
                    Nueva Rutina
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Lista de rutinas */}
            <div className="grid gap-6">
              {loadingRutinas ? (
                <div className="text-center py-12">
                  <div className="animate-spin h-8 w-8 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                  <p className="text-gray-600">Cargando rutinas...</p>
                </div>
              ) : filteredRutinas.length === 0 ? (
                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
                  <CardContent className="p-12 text-center">
                    <Dumbbell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay rutinas</h3>
                    <p className="text-gray-600 mb-6">
                      {searchTerm || selectedDifficulty !== "all"
                        ? "No se encontraron rutinas con los filtros aplicados" 
                        : "Aún no has creado ninguna rutina. ¡Crea tu primera rutina!"
                      }
                    </p>
                    <Button onClick={openCreateDialog} className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Crear Primera Rutina
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredRutinas.map((rutina: Rutina) => (
                    <Card key={rutina.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-200">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">{rutina.nombre}</h3>
                            <div className="flex flex-wrap gap-2 mb-3">
                              <Badge className={getDificultadColor(rutina.dificultad)}>
                                {rutina.dificultad}
                              </Badge>
                              <Badge variant="outline" className="text-gray-600">
                                <Timer className="h-3 w-3 mr-1" />
                                {rutina.tiempoEstimado} min
                              </Badge>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-1 ml-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAssignRutina(rutina)}
                              className="border-green-200 text-green-700 hover:bg-green-50 h-8 w-8 p-0"
                            >
                              <UserCheck className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditRutina(rutina)}
                              className="border-blue-200 text-blue-700 hover:bg-blue-50 h-8 w-8 p-0"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteRutina(rutina)}
                              className="border-red-200 text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        
                        {rutina.descripcion && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3">{rutina.descripcion}</p>
                        )}
                        
                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Activity className="h-3 w-3" />
                            <span>{rutina.ejercicios?.length || 0} ejercicios</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{rutina.tiempoEstimado} min</span>
                          </div>
                        </div>
                        
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>{rutina.esPublica ? "Pública" : "Privada"}</span>
                            <span>{rutina.createdAt ? format(new Date(rutina.createdAt), "dd MMM yyyy", { locale: es }) : "N/A"}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab de Asignaciones */}
          <TabsContent value="asignaciones" className="space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Rutinas Asignadas
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                {loadingAsignaciones ? (
                  <div className="text-center py-8">
                    <div className="animate-spin h-6 w-6 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Cargando asignaciones...</p>
                  </div>
                ) : asignaciones.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay asignaciones</h3>
                    <p className="text-gray-600">Aún no has asignado rutinas a ningún usuario.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {asignaciones.map((asignacion: RutinaAsignada) => (
                      <div key={asignacion.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-900">{asignacion.rutina?.nombre}</h4>
                            <Badge className={asignacion.activa ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                              {asignacion.activa ? "Activa" : "Inactiva"}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600">
                            Usuario: {asignacion.usuario?.nombre} • 
                            Asignada: {format(new Date(asignacion.fechaAsignacion), "dd MMM yyyy", { locale: es })}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => unassignRutinaMutation.mutate(asignacion.id)}
                          className="border-red-200 text-red-700 hover:bg-red-50"
                        >
                          <UserMinus className="h-4 w-4 mr-2" />
                          Desasignar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Dialog para crear/editar rutina */}
        <Dialog open={isCreateDialogOpen} onOpenChange={closeCreateDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5" />
                {isEditMode ? "Editar Rutina" : "Crear Nueva Rutina"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de la rutina</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Rutina de fuerza completa..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="tiempoEstimado"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tiempo estimado (minutos)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="30"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe los objetivos y características de la rutina..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dificultad</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona dificultad" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="principiante">Principiante</SelectItem>
                            <SelectItem value="intermedio">Intermedio</SelectItem>
                            <SelectItem value="avanzado">Avanzado</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="imagenUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>URL de imagen (opcional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Ejercicios de la rutina */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Ejercicios de la rutina</h3>
                    <Button type="button" onClick={agregarEjercicio} variant="outline">
                      <Plus className="h-4 w-4 mr-2" />
                      Agregar Ejercicio
                    </Button>
                  </div>
                  
                  {ejerciciosEnRutina.length === 0 ? (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <Dumbbell className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-600">No hay ejercicios en esta rutina</p>
                      <Button type="button" onClick={agregarEjercicio} variant="outline" className="mt-4">
                        <Plus className="h-4 w-4 mr-2" />
                        Agregar Primer Ejercicio
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {ejerciciosEnRutina.map((ejercicioEnRutina, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-4 space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium">Ejercicio {index + 1}</h4>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => eliminarEjercicio(index)}
                              className="border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div className="lg:col-span-2">
                              <label className="block text-sm font-medium text-gray-700 mb-1">Ejercicio</label>
                              <Select
                                value={ejercicioEnRutina.ejercicioId.toString()}
                                onValueChange={(value) => actualizarEjercicio(index, "ejercicioId", parseInt(value))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Seleccionar ejercicio" />
                                </SelectTrigger>
                                <SelectContent>
                                  {ejercicios.map((ejercicio: Ejercicio) => (
                                    <SelectItem key={ejercicio.id} value={ejercicio.id.toString()}>
                                      {ejercicio.nombre}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Series</label>
                              <Input
                                type="number"
                                value={ejercicioEnRutina.series}
                                onChange={(e) => actualizarEjercicio(index, "series", parseInt(e.target.value) || 1)}
                                min="1"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Repeticiones</label>
                              <Input
                                type="number"
                                value={ejercicioEnRutina.repeticiones}
                                onChange={(e) => actualizarEjercicio(index, "repeticiones", parseInt(e.target.value) || 1)}
                                min="1"
                              />
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Descanso (seg)</label>
                              <Input
                                type="number"
                                value={ejercicioEnRutina.descanso}
                                onChange={(e) => actualizarEjercicio(index, "descanso", parseInt(e.target.value) || 0)}
                                min="0"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                    className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
                  >
                    {createRutinaMutation.isPending || updateRutinaMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                        {isEditMode ? "Actualizando..." : "Creando..."}
                      </div>
                    ) : (
                      <>
                        {isEditMode ? "Actualizar Rutina" : "Crear Rutina"}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar rutina */}
        <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Asignar Rutina: {selectedRutina?.nombre}</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <p className="text-gray-600">Selecciona los usuarios a los que quieres asignar esta rutina:</p>
              
              {loadingUsuarios ? (
                <div className="text-center py-4">
                  <div className="animate-spin h-6 w-6 border-4 border-orange-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                  <p className="text-gray-600">Cargando usuarios...</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {usuarios.filter((u: User) => u.rol === "usuario").map((usuario: User) => (
                    <div key={usuario.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div>
                        <p className="font-medium">{usuario.nombre}</p>
                        <p className="text-sm text-gray-600">{usuario.email}</p>
                      </div>
                      <Button
                        onClick={() => selectedRutina && assignRutinaMutation.mutate({ 
                          rutinaId: selectedRutina.id, 
                          usuarioId: usuario.id 
                        })}
                        disabled={assignRutinaMutation.isPending}
                        size="sm"
                        className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
                      >
                        {assignRutinaMutation.isPending ? (
                          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                        ) : (
                          "Asignar"
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      <TrainerBottomNavigation currentPath={location} />
    </div>
  );
}