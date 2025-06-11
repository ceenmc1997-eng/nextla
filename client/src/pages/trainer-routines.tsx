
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
  X
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

// Esquemas de validación
const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  categoria: z.enum(["pecho", "espalda", "piernas", "brazos", "core", "cardio"]),
  tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "resistencia"]),
  equipoNecesario: z.array(z.string()).default([]),
  instrucciones: z.string().optional(),
  musculosPrimarios: z.array(z.string()).default([]),
  musculosSecundarios: z.array(z.string()).default([]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  videoUrl: z.string().optional(),
  imagenUrl: z.string().optional()
});

const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  duracionSemanas: z.number().min(1).max(52),
  diasPorSemana: z.number().min(1).max(7),
  tiempoEstimado: z.number().optional(),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional(),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    dia: z.number().min(1).max(7),
    orden: z.number().min(1),
    series: z.number().min(1),
    repeticiones: z.string(),
    peso: z.string().optional(),
    descanso: z.number().optional(),
    notas: z.string().optional(),
    tiempoEjecucion: z.number().optional()
  })).default([])
});

type EjercicioForm = z.infer<typeof ejercicioSchema>;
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
    enabled: !!user
  });

  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user
  });

  // Forms
  const ejercicioForm = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      categoria: "pecho",
      tipoEjercicio: "fuerza",
      equipoNecesario: [],
      instrucciones: "",
      musculosPrimarios: [],
      musculosSecundarios: [],
      nivelDificultad: "principiante",
      videoUrl: "",
      imagenUrl: ""
    }
  });

  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      duracionSemanas: 4,
      diasPorSemana: 3,
      tiempoEstimado: 60,
      equipoNecesario: [],
      notasAdicionales: "",
      ejercicios: []
    }
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      const response = await apiRequest("/api/ejercicios", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      ejercicioForm.reset();
      setEditingExercise(null);
      toast({ title: "✅ Ejercicio creado exitosamente" });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: EjercicioForm }) => {
      const response = await apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      ejercicioForm.reset();
      setEditingExercise(null);
      toast({ title: "✅ Ejercicio actualizado exitosamente" });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE"
      });
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "✅ Ejercicio eliminado exitosamente" });
    }
  });

  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm) => {
      const response = await apiRequest("/api/rutinas", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response;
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
      const response = await apiRequest(`/api/rutinas/${id}`, {
        method: "PUT",
        body: JSON.stringify(data)
      });
      return response;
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
      const response = await apiRequest(`/api/rutinas/${id}`, {
        method: "DELETE"
      });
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
  const ejerciciosFiltrados = ejercicios.filter((ejercicio: any) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Filtrar usuarios (solo mostrar usuarios, no entrenadores)
  const usuariosFiltrados = usuarios.filter((usuario: any) => usuario.rol !== "entrenador");

  // Estadísticas
  const stats = {
    totalEjercicios: ejercicios.length,
    totalRutinas: rutinas.length,
    rutinasAsignadas: asignaciones.filter((a: any) => a.activa).length,
    usuariosConRutinas: new Set(asignaciones.filter((a: any) => a.activa).map((a: any) => a.usuarioId)).size
  };

  const handleEditExercise = (ejercicio: any) => {
    setEditingExercise(ejercicio);
    ejercicioForm.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      categoria: ejercicio.categoria,
      tipoEjercicio: ejercicio.tipoEjercicio,
      equipoNecesario: ejercicio.equipoNecesario || [],
      instrucciones: ejercicio.instrucciones || "",
      musculosPrimarios: ejercicio.musculosPrimarios || [],
      musculosSecundarios: ejercicio.musculosSecundarios || [],
      nivelDificultad: ejercicio.nivelDificultad,
      videoUrl: ejercicio.videoUrl || "",
      imagenUrl: ejercicio.imagenUrl || ""
    });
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
      setSelectedUsers(usuariosFiltrados.map(u => u.id));
    }
  };

  const handleAssignContent = (rutinaId: number) => {
    assignRoutineMutation.mutate({ rutinaId, usuarioIds: selectedUsers });
  };

  if (ejerciciosLoading || rutinasLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando entrenamientos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/routines" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-blue-600 rounded-3xl p-4 sm:p-6 text-white shadow-lg mx-4 mt-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                <Dumbbell className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">Gestión de Entrenamientos</h1>
                <p className="text-white/90 text-sm">Ejercicios, rutinas y asignaciones</p>
              </div>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.totalEjercicios}</div>
              <div className="text-white/80 text-xs">Ejercicios</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.totalRutinas}</div>
              <div className="text-white/80 text-xs">Rutinas</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.rutinasAsignadas}</div>
              <div className="text-white/80 text-xs">Asignadas</div>
            </div>
            <div className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
              <div className="text-2xl font-bold">{stats.usuariosConRutinas}</div>
              <div className="text-white/80 text-xs">Usuarios</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="p-4">
          <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
              <TabsTrigger value="routines">Rutinas</TabsTrigger>
              <TabsTrigger value="assignments">Asignaciones</TabsTrigger>
            </TabsList>

            {/* Tab de Ejercicios */}
            <TabsContent value="exercises" className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex-1 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Buscar ejercicios..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las categorías</SelectItem>
                      <SelectItem value="pecho">Pecho</SelectItem>
                      <SelectItem value="espalda">Espalda</SelectItem>
                      <SelectItem value="piernas">Piernas</SelectItem>
                      <SelectItem value="brazos">Brazos</SelectItem>
                      <SelectItem value="core">Core</SelectItem>
                      <SelectItem value="cardio">Cardio</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={() => {
                  setEditingExercise(null);
                  ejercicioForm.reset();
                  setShowExerciseDialog(true);
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nuevo Ejercicio
                </Button>
              </div>

              {/* Lista de ejercicios */}
              <div className="grid gap-4">
                {ejerciciosFiltrados.map((ejercicio: any) => (
                  <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{ejercicio.nombre}</h3>
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.categoria}
                            </Badge>
                            <Badge variant="secondary" className="capitalize">
                              {ejercicio.nivelDificultad}
                            </Badge>
                          </div>
                          {ejercicio.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{ejercicio.descripcion}</p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {ejercicio.musculosPrimarios?.map((musculo: string, index: number) => (
                              <span key={index} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                {musculo}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleEditExercise(ejercicio)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => deleteEjercicioMutation.mutate(ejercicio.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Tab de Rutinas */}
            <TabsContent value="routines" className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-semibold">Rutinas Creadas</h2>
                <Button onClick={() => {
                  setEditingRoutine(null);
                  rutinaForm.reset();
                  setShowRoutineDialog(true);
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Rutina
                </Button>
              </div>

              <div className="grid gap-4">
                {rutinas.map((rutina: any) => (
                  <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold">{rutina.nombre}</h3>
                            <Badge variant="outline" className="capitalize">
                              {rutina.objetivo}
                            </Badge>
                            <Badge variant="secondary" className="capitalize">
                              {rutina.nivelDificultad}
                            </Badge>
                          </div>
                          {rutina.descripcion && (
                            <p className="text-sm text-gray-600 mb-2">{rutina.descripcion}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {rutina.duracionSemanas} semanas
                            </span>
                            <span className="flex items-center gap-1">
                              <Activity className="w-4 h-4" />
                              {rutina.diasPorSemana} días/semana
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {rutina.tiempoEstimado}min
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              setSelectedRoutine(rutina);
                              setShowAssignDialog(true);
                            }}
                          >
                            <Users className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleEditRoutine(rutina)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => deleteRutinaMutation.mutate(rutina.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Tab de Asignaciones */}
            <TabsContent value="assignments" className="space-y-4">
              <h2 className="text-lg font-semibold">Rutinas Asignadas</h2>
              
              <div className="grid gap-4">
                {asignaciones.filter((a: any) => a.activa).map((asignacion: any) => {
                  const usuario = usuarios.find((u: any) => u.id === asignacion.usuarioId);
                  const rutina = rutinas.find((r: any) => r.id === asignacion.rutinaId);
                  
                  return (
                    <Card key={asignacion.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">{usuario?.nombre}</h3>
                            <p className="text-sm text-gray-600">{rutina?.nombre}</p>
                            <p className="text-xs text-gray-500">
                              Asignada el {new Date(asignacion.fechaAsignacion).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Badge variant="default">Activa</Badge>
                            <Button variant="outline" size="sm">
                              Ver Progreso
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Dialog para crear/editar ejercicio */}
        <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </DialogTitle>
              <DialogDescription>
                {editingExercise ? "Modifica los datos del ejercicio" : "Agrega un nuevo ejercicio a tu biblioteca personal"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...ejercicioForm}>
              <form onSubmit={ejercicioForm.handleSubmit((data) => {
                if (editingExercise) {
                  updateEjercicioMutation.mutate({ id: editingExercise.id, data });
                } else {
                  createEjercicioMutation.mutate(data);
                }
              })} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={ejercicioForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Press de banca" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={ejercicioForm.control}
                    name="categoria"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoría</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona categoría" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pecho">Pecho</SelectItem>
                            <SelectItem value="espalda">Espalda</SelectItem>
                            <SelectItem value="piernas">Piernas</SelectItem>
                            <SelectItem value="brazos">Brazos</SelectItem>
                            <SelectItem value="core">Core</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={ejercicioForm.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Descripción del ejercicio..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={ejercicioForm.control}
                    name="tipoEjercicio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="fuerza">Fuerza</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                            <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
                            <SelectItem value="resistencia">Resistencia</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={ejercicioForm.control}
                    name="nivelDificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dificultad</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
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
                  control={ejercicioForm.control}
                  name="instrucciones"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Instrucciones</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Cómo realizar el ejercicio..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => {
                    setShowExerciseDialog(false);
                    setEditingExercise(null);
                    ejercicioForm.reset();
                  }}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}>
                    {createEjercicioMutation.isPending || updateEjercicioMutation.isPending ? "Guardando..." : editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para crear/editar rutina */}
        <Dialog open={showRoutineDialog} onOpenChange={setShowRoutineDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingRoutine ? "Editar Rutina" : "Crear Nueva Rutina"}
              </DialogTitle>
              <DialogDescription>
                {editingRoutine ? "Modifica la información de la rutina" : "Información básica de la rutina (podrás agregar ejercicios después)"}
              </DialogDescription>
            </DialogHeader>
            
            <Form {...rutinaForm}>
              <form onSubmit={rutinaForm.handleSubmit((data) => {
                if (editingRoutine) {
                  updateRutinaMutation.mutate({ id: editingRoutine.id, data });
                } else {
                  createRutinaMutation.mutate(data);
                }
              })} className="space-y-4">
                <FormField
                  control={rutinaForm.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre de la Rutina</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Rutina de Fuerza Básica" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={rutinaForm.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe el objetivo y características de la rutina..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={rutinaForm.control}
                    name="objetivo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Objetivo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="fuerza">Fuerza</SelectItem>
                            <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                            <SelectItem value="resistencia">Resistencia</SelectItem>
                            <SelectItem value="perdida_peso">Pérdida de Peso</SelectItem>
                            <SelectItem value="general">General</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={rutinaForm.control}
                    name="nivelDificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dificultad</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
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

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={rutinaForm.control}
                    name="duracionSemanas"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duración (semanas)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={rutinaForm.control}
                    name="diasPorSemana"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Días/semana</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={rutinaForm.control}
                    name="tiempoEstimado"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tiempo (min)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => {
                    setShowRoutineDialog(false);
                    setEditingRoutine(null);
                    rutinaForm.reset();
                  }}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}>
                    {createRutinaMutation.isPending || updateRutinaMutation.isPending ? "Guardando..." : editingRoutine ? "Actualizar Rutina" : "Crear Rutina"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar rutina */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Asignar Rutina: {selectedRoutine?.nombre}</DialogTitle>
              <DialogDescription>
                Selecciona los usuarios a los que quieres asignar esta rutina
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Botón para seleccionar todos */}
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={handleSelectAll}
                  className="flex items-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  {selectedUsers.length === usuariosFiltrados.length ? "Deseleccionar todos" : "Seleccionar todos"}
                </Button>
                <Badge variant="secondary">
                  {selectedUsers.length} de {usuariosFiltrados.length} seleccionados
                </Badge>
              </div>

              {/* Lista de usuarios */}
              <div className="grid gap-3 max-h-96 overflow-y-auto">
                {usuariosFiltrados.map((usuario: any) => (
                  <div key={usuario.id} className="border rounded-lg p-3">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <Checkbox
                        checked={selectedUsers.includes(usuario.id)}
                        onCheckedChange={() => handleUserSelect(usuario.id)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-medium">{usuario.nombre}</h4>
                            <p className="text-sm text-gray-600">{usuario.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {usuario.objetivo?.replace('_', ' ')}
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                {usuario.experiencia}
                              </Badge>
                            </div>
                          </div>
                          {selectedUsers.includes(usuario.id) && (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          )}
                        </div>
                      </div>
                    </label>
                  </div>
                ))}
              </div>

              {/* Botones de acción */}
              <div className="flex space-x-3 pt-4 border-t">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowAssignDialog(false);
                    setSelectedUsers([]);
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  className="flex-1"
                  disabled={selectedUsers.length === 0 || assignRoutineMutation.isPending}
                  onClick={() => handleAssignContent(selectedRoutine?.id)}
                >
                  {assignRoutineMutation.isPending ? "Asignando..." : `Asignar a ${selectedUsers.length} usuario(s)`}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}
