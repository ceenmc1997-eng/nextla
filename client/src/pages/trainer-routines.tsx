import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { 
  Dumbbell, Plus, Search, Edit, Trash2, Eye, Clock, Users, Target, 
  ArrowUp, ArrowDown, X, PlayCircle, StopCircle, Activity, Settings,
  Calendar, CheckCircle, AlertCircle, TrendingUp, UserCheck, UserMinus,
  Filter, MoreVertical, Zap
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

export default function TrainerRoutines() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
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
      const rutinaData = {
        ...data,
        creadoPor: user?.id,
        ejercicios: ejerciciosEnRutina
      };
      return apiRequest("/api/rutinas", {
        method: "POST",
        body: rutinaData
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
        body: {
          ...rutinaData,
          ejercicios: ejerciciosEnRutina
        }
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
    mutationFn: async (data: { usuarioId: number; rutinaId: number; fechaInicio?: Date; fechaFin?: Date }) => {
      return apiRequest("/api/rutinas/asignar", {
        method: "POST",
        body: {
          ...data,
          entrenadorId: user?.id
        }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      setIsAssignDialogOpen(false);
      setSelectedRutina(null);
      toast({
        title: "Rutina asignada",
        description: "La rutina se ha asignado correctamente al usuario",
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
    mutationFn: (data: { usuarioId: number; rutinaId: number }) => 
      apiRequest("/api/rutinas/desasignar", { method: "POST", body: data }),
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

  // Funciones para manejar ejercicios en la rutina
  const addEjercicioToRutina = (ejercicio: Ejercicio) => {
    const nuevoEjercicio: EjercicioEnRutina = {
      ejercicioId: ejercicio.id,
      orden: ejerciciosEnRutina.length + 1,
      series: ejercicio.series || 3,
      repeticiones: ejercicio.repeticiones || 10,
      duracion: ejercicio.duracion || 60,
      descanso: ejercicio.descanso || 60,
      ejercicio
    };
    setEjerciciosEnRutina([...ejerciciosEnRutina, nuevoEjercicio]);
  };

  const removeEjercicioFromRutina = (index: number) => {
    const nuevosEjercicios = ejerciciosEnRutina.filter((_, i) => i !== index);
    // Reordenar
    const ejerciciosReordenados = nuevosEjercicios.map((ej, i) => ({
      ...ej,
      orden: i + 1
    }));
    setEjerciciosEnRutina(ejerciciosReordenados);
  };

  const moveEjercicio = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= ejerciciosEnRutina.length) return;

    const newEjercicios = [...ejerciciosEnRutina];
    [newEjercicios[index], newEjercicios[newIndex]] = [newEjercicios[newIndex], newEjercicios[index]];
    
    // Reordenar
    const ejerciciosReordenados = newEjercicios.map((ej, i) => ({
      ...ej,
      orden: i + 1
    }));
    setEjerciciosEnRutina(ejerciciosReordenados);
  };

  const updateEjercicioEnRutina = (index: number, field: string, value: number) => {
    const nuevosEjercicios = [...ejerciciosEnRutina];
    nuevosEjercicios[index] = {
      ...nuevosEjercicios[index],
      [field]: value
    };
    setEjerciciosEnRutina(nuevosEjercicios);
  };

  // Funciones para manejar rutinas
  const handleEditRutina = (rutina: Rutina) => {
    setIsEditMode(true);
    setEditingRutina(rutina);
    setIsCreateDialogOpen(true);
    
    // Cargar datos en el formulario
    form.reset({
      nombre: rutina.nombre,
      descripcion: rutina.descripcion || "",
      dificultad: rutina.dificultad as "principiante" | "intermedio" | "avanzado",
      tiempoEstimado: rutina.tiempoEstimado || 30,
      imagenUrl: rutina.imagenUrl || "",
      esPublica: false,
      ejercicios: []
    });

    // Cargar ejercicios si existen
    if (rutina.ejercicios && Array.isArray(rutina.ejercicios)) {
      const ejerciciosConDatos = rutina.ejercicios.map(ej => ({
        ...ej,
        ejercicio: ejercicios.find(e => e.id === ej.ejercicioId)
      }));
      setEjerciciosEnRutina(ejerciciosConDatos);
    }
  };

  const handleDeleteRutina = (rutina: Rutina) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar la rutina "${rutina.nombre}"?`)) {
      deleteRutinaMutation.mutate(rutina.id);
    }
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

  // Filtrar rutinas
  const filteredRutinas = rutinas.filter((rutina: Rutina) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (rutina.descripcion || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = selectedDifficulty === "all" || rutina.dificultad === selectedDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  // Filtrar usuarios no entrenadores
  const usuariosClientes = usuarios.filter((u: User) => u.rol !== "entrenador");

  // Estadísticas
  const totalRutinas = rutinas.length;
  const rutinasActivas = asignaciones.filter((a: RutinaAsignada) => a.activa).length;
  const usuariosConRutinas = new Set(asignaciones.filter((a: RutinaAsignada) => a.activa).map((a: RutinaAsignada) => a.usuarioId)).size;

  const onSubmit = async (data: RutinaForm) => {
    if (ejerciciosEnRutina.length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Debe incluir al menos un ejercicio en la rutina",
      });
      return;
    }

    const rutinaData = {
      ...data,
      ejercicios: ejerciciosEnRutina
    };

    if (isEditMode && editingRutina) {
      updateRutinaMutation.mutate({ ...rutinaData, id: editingRutina.id });
    } else {
      createRutinaMutation.mutate(rutinaData);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header con estadísticas */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl text-white shadow-lg">
              <Dumbbell className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Gestión de Rutinas</h1>
              <p className="text-gray-600">Crea y administra rutinas de entrenamiento personalizadas</p>
            </div>
          </div>

          {/* Tarjetas de estadísticas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Total Rutinas</p>
                    <p className="text-3xl font-bold">{totalRutinas}</p>
                  </div>
                  <Dumbbell className="h-8 w-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Rutinas Activas</p>
                    <p className="text-3xl font-bold">{rutinasActivas}</p>
                  </div>
                  <Activity className="h-8 w-8 text-green-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Usuarios Entrenando</p>
                    <p className="text-3xl font-bold">{usuariosConRutinas}</p>
                  </div>
                  <Users className="h-8 w-8 text-purple-200" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Tabs principales */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-white shadow-sm">
            <TabsTrigger value="biblioteca" className="data-[state=active]:bg-blue-500 data-[state=active]:text-white">
              <Dumbbell className="h-4 w-4 mr-2" />
              Biblioteca de Rutinas
            </TabsTrigger>
            <TabsTrigger value="asignaciones" className="data-[state=active]:bg-purple-500 data-[state=active]:text-white">
              <Users className="h-4 w-4 mr-2" />
              Asignaciones
            </TabsTrigger>
          </TabsList>

          {/* Tab: Biblioteca de Rutinas */}
          <TabsContent value="biblioteca" className="space-y-6">
            {/* Controles de búsqueda y filtros */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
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
                        <SelectValue placeholder="Filtrar por dificultad" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las dificultades</SelectItem>
                        <SelectItem value="principiante">Principiante</SelectItem>
                        <SelectItem value="intermedio">Intermedio</SelectItem>
                        <SelectItem value="avanzado">Avanzado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={openCreateDialog} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg">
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
                  <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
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
                    <Button onClick={openCreateDialog} className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      Crear Primera Rutina
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                filteredRutinas.map((rutina: Rutina) => (
                  <Card key={rutina.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-200">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-xl font-semibold text-gray-900">{rutina.nombre}</h3>
                            <Badge variant={
                              rutina.dificultad === "principiante" ? "secondary" :
                              rutina.dificultad === "intermedio" ? "default" : "destructive"
                            }>
                              {rutina.dificultad}
                            </Badge>
                          </div>
                          
                          {rutina.descripcion && (
                            <p className="text-gray-600 mb-4">{rutina.descripcion}</p>
                          )}
                          
                          <div className="flex items-center gap-6 text-sm text-gray-500">
                            <div className="flex items-center gap-1">
                              <Clock className="h-4 w-4" />
                              <span>{rutina.tiempoEstimado || 30} min</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Target className="h-4 w-4" />
                              <span>{rutina.ejercicios?.length || 0} ejercicios</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{rutina.createdAt ? format(new Date(rutina.createdAt), "dd MMM yyyy", { locale: es }) : "N/A"}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedRutina(rutina);
                              setIsAssignDialogOpen(true);
                            }}
                            className="border-green-200 text-green-700 hover:bg-green-50"
                          >
                            <UserCheck className="h-4 w-4 mr-1" />
                            Asignar
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditRutina(rutina)}
                            className="border-blue-200 text-blue-700 hover:bg-blue-50"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteRutina(rutina)}
                            className="border-red-200 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Tab: Asignaciones */}
          <TabsContent value="asignaciones" className="space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />
                  Rutinas Asignadas
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAsignaciones ? (
                  <div className="text-center py-8">
                    <div className="animate-spin h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-gray-600">Cargando asignaciones...</p>
                  </div>
                ) : asignaciones.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay rutinas asignadas</h3>
                    <p className="text-gray-600">Aún no has asignado rutinas a ningún usuario.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {asignaciones.map((asignacion: RutinaAsignada) => {
                      const usuario = usuarios.find((u: User) => u.id === asignacion.usuarioId);
                      const rutina = rutinas.find((r: Rutina) => r.id === asignacion.rutinaId);
                      
                      return (
                        <div key={asignacion.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-lg border border-gray-200">
                          <div className="flex items-center gap-4">
                            <div className="flex-shrink-0">
                              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold">
                                {usuario?.nombre?.charAt(0) || "U"}
                              </div>
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">{usuario?.nombre || "Usuario desconocido"}</h4>
                              <p className="text-sm text-gray-600">{rutina?.nombre || "Rutina no encontrada"}</p>
                              <p className="text-xs text-gray-500">
                                Asignada el {format(new Date(asignacion.fechaAsignacion), "dd MMM yyyy", { locale: es })}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={asignacion.activa ? "default" : "secondary"}>
                              {asignacion.activa ? "Activa" : "Inactiva"}
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => unassignRutinaMutation.mutate({
                                usuarioId: asignacion.usuarioId,
                                rutinaId: asignacion.rutinaId
                              })}
                              className="border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <UserMinus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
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
                          <Input placeholder="Ej: Rutina de fuerza principiante" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="dificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dificultad</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona la dificultad" />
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
                </div>

                <FormField
                  control={form.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe los objetivos y características de esta rutina..."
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

                {/* Sección de ejercicios */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Ejercicios de la rutina</h3>
                    <span className="text-sm text-gray-500">
                      {ejerciciosEnRutina.length} ejercicio{ejerciciosEnRutina.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Lista de ejercicios en la rutina */}
                  {ejerciciosEnRutina.length > 0 && (
                    <div className="space-y-3 max-h-60 overflow-y-auto border rounded-lg p-4 bg-gray-50">
                      {ejerciciosEnRutina.map((ejRutina, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => moveEjercicio(index, 'up')}
                              disabled={index === 0}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => moveEjercicio(index, 'down')}
                              disabled={index === ejerciciosEnRutina.length - 1}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>
                          
                          <div className="flex-1">
                            <p className="font-medium">{ejRutina.ejercicio?.nombre}</p>
                            <div className="flex gap-4 mt-1">
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-gray-500">Series:</span>
                                <Input
                                  type="number"
                                  value={ejRutina.series}
                                  onChange={(e) => updateEjercicioEnRutina(index, 'series', parseInt(e.target.value) || 1)}
                                  className="w-16 h-6 text-xs"
                                  min="1"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-gray-500">Reps:</span>
                                <Input
                                  type="number"
                                  value={ejRutina.repeticiones}
                                  onChange={(e) => updateEjercicioEnRutina(index, 'repeticiones', parseInt(e.target.value) || 1)}
                                  className="w-16 h-6 text-xs"
                                  min="1"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-gray-500">Duración (s):</span>
                                <Input
                                  type="number"
                                  value={ejRutina.duracion}
                                  onChange={(e) => updateEjercicioEnRutina(index, 'duracion', parseInt(e.target.value) || 1)}
                                  className="w-20 h-6 text-xs"
                                  min="1"
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-xs text-gray-500">Descanso (s):</span>
                                <Input
                                  type="number"
                                  value={ejRutina.descanso}
                                  onChange={(e) => updateEjercicioEnRutina(index, 'descanso', parseInt(e.target.value) || 0)}
                                  className="w-20 h-6 text-xs"
                                  min="0"
                                />
                              </div>
                            </div>
                          </div>
                          
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeEjercicioFromRutina(index)}
                            className="text-red-600 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Selector de ejercicios */}
                  <div className="border rounded-lg p-4">
                    <h4 className="font-medium mb-3">Agregar ejercicios</h4>
                    <div className="grid gap-2 max-h-40 overflow-y-auto">
                      {ejercicios.filter((ej: Ejercicio) => 
                        !ejerciciosEnRutina.some(ejRutina => ejRutina.ejercicioId === ej.id)
                      ).map((ejercicio: Ejercicio) => (
                        <div key={ejercicio.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                          <div>
                            <p className="font-medium text-sm">{ejercicio.nombre}</p>
                            <p className="text-xs text-gray-500">{ejercicio.parteCuerpo} • {ejercicio.dificultad}</p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => addEjercicioToRutina(ejercicio)}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700"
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
              <DialogTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5" />
                Asignar Rutina: {selectedRutina?.nombre}
              </DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <p className="text-gray-600">Selecciona el usuario al que deseas asignar esta rutina:</p>
              
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {usuariosClientes.map((usuario: User) => (
                  <div key={usuario.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                        {usuario.nombre.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium">{usuario.nombre}</p>
                        <p className="text-sm text-gray-500">{usuario.email}</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => {
                        if (selectedRutina) {
                          assignRutinaMutation.mutate({
                            usuarioId: usuario.id,
                            rutinaId: selectedRutina.id
                          });
                        }
                      }}
                      disabled={assignRutinaMutation.isPending}
                      size="sm"
                      className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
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
              
              {usuariosClientes.length === 0 && (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600">No hay usuarios disponibles para asignar rutinas.</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}