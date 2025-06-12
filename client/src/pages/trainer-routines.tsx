import { useState, useEffect } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { 
  Plus, 
  Search, 
  Edit,
  Trash2,
  Dumbbell,
  Calendar,
  Target,
  Clock,
  Users,
  Play,
  X,
  CheckCircle,
  AlertCircle
} from "lucide-react";

import { apiRequest } from "@/lib/queryClient";

// Schemas
const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.string().min(1, "El objetivo es requerido"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(1, "El tiempo debe ser mayor a 0"),
});

const ejercicioRutinaSchema = z.object({
  series: z.number().min(1, "Las series deben ser al menos 1"),
  repeticiones: z.string().min(1, "Las repeticiones son requeridas"),
  descanso: z.number().min(0, "El descanso debe ser positivo"),
  notas: z.string().optional(),
});

type RutinaForm = z.infer<typeof rutinaSchema>;
type EjercicioRutinaForm = z.infer<typeof ejercicioRutinaSchema>;

interface Exercise {
  id: number;
  nombre: string;
  descripcion: string;
  categoria: string;
  grupoMuscular: string;
  equipamiento: string;
  imagenUrl?: string;
  videoUrl?: string;
  audioUrl?: string;
  instrucciones: string;
  nivelDificultad: string;
  creadoPor: number;
}

interface Routine {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivo: string;
  nivelDificultad: string;
  tiempoEstimado: number;
  creadoPor: number;
  activa: boolean;
  createdAt: string;
  ejercicios?: any[];
}

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // States
  const [activeTab, setActiveTab] = useState("routines");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [routineExercises, setRoutineExercises] = useState<(EjercicioRutinaForm & { ejercicio: Exercise })[]>([]);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);

  // Forms
  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      tiempoEstimado: 45,
    }
  });

  const exerciseForm = useForm<EjercicioRutinaForm>({
    resolver: zodResolver(ejercicioRutinaSchema),
    defaultValues: {
      series: 3,
      repeticiones: "12",
      descanso: 60,
      notas: "",
    }
  });

  // Queries
  const { data: rutinas, isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
  });

  const { data: ejercicios, isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
  });

  // Mutations
  const createRoutineMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: any[] }) => {
      return await apiRequest("POST", "/api/rutinas", data);
    },
    onSuccess: () => {
      toast({
        title: "Rutina creada",
        description: "La rutina se ha creado exitosamente",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowCreateDialog(false);
      resetForms();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Error al crear la rutina",
        variant: "destructive",
      });
    },
  });

  const updateRoutineMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RutinaForm & { ejercicios: any[] } }) => {
      return await apiRequest(`/api/rutinas/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Rutina actualizada",
        description: "La rutina se ha actualizado exitosamente",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowCreateDialog(false);
      resetForms();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Error al actualizar la rutina",
        variant: "destructive",
      });
    },
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/rutinas/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      toast({
        title: "Rutina eliminada",
        description: "La rutina se ha eliminado exitosamente",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Error al eliminar la rutina",
        variant: "destructive",
      });
    },
  });

  // Handlers
  const resetForms = () => {
    rutinaForm.reset();
    exerciseForm.reset();
    setRoutineExercises([]);
    setSelectedExercise(null);
    setEditingRoutine(null);
  };

  const handleCreateRoutine = () => {
    setEditingRoutine(null);
    resetForms();
    setShowCreateDialog(true);
  };

  const handleEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    rutinaForm.reset({
      nombre: routine.nombre,
      descripcion: routine.descripcion || "",
      objetivo: routine.objetivo,
      nivelDificultad: routine.nivelDificultad as "principiante" | "intermedio" | "avanzado",
      tiempoEstimado: routine.tiempoEstimado,
    });
    setRoutineExercises(routine.ejercicios || []);
    setShowCreateDialog(true);
  };

  const handleAddExercise = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    exerciseForm.reset({
      series: 3,
      repeticiones: "12",
      descanso: 60,
      notas: "",
    });
    setShowExerciseSelector(false);
  };

  const handleConfirmExercise = (data: EjercicioRutinaForm) => {
    if (selectedExercise) {
      const newExercise = {
        ...data,
        ejercicio: selectedExercise,
      };
      setRoutineExercises(prev => [...prev, newExercise]);
      setSelectedExercise(null);
      exerciseForm.reset();
    }
  };

  const handleRemoveExercise = (index: number) => {
    setRoutineExercises(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitRoutine = (data: RutinaForm) => {
    if (routineExercises.length === 0) {
      toast({
        title: "Error",
        description: "Debes agregar al menos un ejercicio a la rutina",
        variant: "destructive",
      });
      return;
    }

    const routineData = {
      ...data,
      ejercicios: routineExercises.map(ex => ({
        ejercicioId: ex.ejercicio.id,
        series: ex.series,
        repeticiones: ex.repeticiones,
        descanso: ex.descanso,
        notas: ex.notas,
      })),
    };

    if (editingRoutine) {
      updateRoutineMutation.mutate({ id: editingRoutine.id, data: routineData });
    } else {
      createRoutineMutation.mutate(routineData);
    }
  };

  const handleDeleteRoutine = (id: number) => {
    if (confirm("¿Estás seguro de que quieres eliminar esta rutina?")) {
      deleteRoutineMutation.mutate(id);
    }
  };

  // Filter functions
  const filteredRutinas = rutinas?.filter((rutina: Routine) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || rutina.objetivo === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredEjercicios = ejercicios?.filter((ejercicio: Exercise) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ejercicio.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || ejercicio.categoria === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <MobileHeader 
        title="Rutinas de Entrenamiento" 
        showBackButton={false}
        user={user}
      />
      
      <main className="container mx-auto px-4 py-6 pb-20">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="routines">Mis Rutinas</TabsTrigger>
            <TabsTrigger value="exercises">Ejercicios</TabsTrigger>
          </TabsList>

          <TabsContent value="routines" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar rutinas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Button onClick={handleCreateRoutine} className="gap-2">
                <Plus className="h-4 w-4" />
                Nueva Rutina
              </Button>
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
              >
                Todas
              </Button>
              <Button
                variant={selectedCategory === "fuerza" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("fuerza")}
              >
                Fuerza
              </Button>
              <Button
                variant={selectedCategory === "cardio" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("cardio")}
              >
                Cardio
              </Button>
              <Button
                variant={selectedCategory === "flexibilidad" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("flexibilidad")}
              >
                Flexibilidad
              </Button>
            </div>

            {rutinasLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredRutinas?.length === 0 ? (
              <Card className="p-8 text-center">
                <Dumbbell className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay rutinas</h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm ? "No se encontraron rutinas que coincidan con tu búsqueda" : "Aún no has creado ninguna rutina"}
                </p>
                <Button onClick={handleCreateRoutine} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Crear Primera Rutina
                </Button>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRutinas?.map((rutina: Routine) => (
                  <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{rutina.nombre}</CardTitle>
                          <CardDescription className="mt-1">
                            {rutina.descripcion}
                          </CardDescription>
                        </div>
                        <Badge variant={rutina.activa ? "default" : "secondary"}>
                          {rutina.activa ? "Activa" : "Inactiva"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <Target className="h-4 w-4 text-blue-500" />
                          <span className="capitalize">{rutina.objetivo}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-green-500" />
                          <span>{rutina.tiempoEstimado} min</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 text-sm">
                        <Badge variant="outline" className="text-xs">
                          {rutina.nivelDificultad}
                        </Badge>
                        <span className="text-gray-500">
                          {rutina.ejercicios?.length || 0} ejercicios
                        </span>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditRoutine(rutina)}
                          className="flex-1 gap-1"
                        >
                          <Edit className="h-3 w-3" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteRoutine(rutina.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="exercises" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
              >
                Todos
              </Button>
              <Button
                variant={selectedCategory === "fuerza" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("fuerza")}
              >
                Fuerza
              </Button>
              <Button
                variant={selectedCategory === "cardio" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("cardio")}
              >
                Cardio
              </Button>
              <Button
                variant={selectedCategory === "flexibilidad" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("flexibilidad")}
              >
                Flexibilidad
              </Button>
            </div>

            {ejerciciosLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredEjercicios?.length === 0 ? (
              <Card className="p-8 text-center">
                <Dumbbell className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay ejercicios</h3>
                <p className="text-gray-500">
                  {searchTerm ? "No se encontraron ejercicios que coincidan con tu búsqueda" : "No hay ejercicios disponibles"}
                </p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredEjercicios?.map((ejercicio: Exercise) => (
                  <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">{ejercicio.nombre}</CardTitle>
                      <CardDescription>{ejercicio.descripcion}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <Badge variant="outline" className="text-xs">
                          {ejercicio.categoria}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {ejercicio.grupoMuscular}
                        </Badge>
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Equipamiento:</strong> {ejercicio.equipamiento}
                      </div>
                      
                      <div className="text-sm text-gray-600">
                        <strong>Dificultad:</strong> {ejercicio.nivelDificultad}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Create/Edit Routine Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRoutine ? "Editar Rutina" : "Crear Nueva Rutina"}
              </DialogTitle>
            </DialogHeader>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Formulario de Rutina */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Información de la Rutina</h3>
                <Form {...rutinaForm}>
                  <form onSubmit={rutinaForm.handleSubmit(handleSubmitRoutine)} className="space-y-4">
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
                          <FormLabel>Descripción (Opcional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe el objetivo y características de la rutina..."
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={rutinaForm.control}
                      name="objetivo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Objetivo</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona el objetivo" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="fuerza">Fuerza</SelectItem>
                              <SelectItem value="cardio">Cardio</SelectItem>
                              <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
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
                          <FormLabel>Nivel de Dificultad</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona el nivel" />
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
                      control={rutinaForm.control}
                      name="tiempoEstimado"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tiempo Estimado (minutos)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="1" 
                              max="180"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-2">
                      <Button 
                        type="submit" 
                        disabled={createRoutineMutation.isPending || updateRoutineMutation.isPending}
                        className="flex-1"
                      >
                        {createRoutineMutation.isPending || updateRoutineMutation.isPending ? (
                          "Guardando..."
                        ) : editingRoutine ? (
                          "Actualizar Rutina"
                        ) : (
                          "Crear Rutina"
                        )}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setShowCreateDialog(false)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>

              {/* Ejercicios */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Ejercicios</h3>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => setShowExerciseSelector(true)}
                    className="gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    Agregar
                  </Button>
                </div>

                {routineExercises.length === 0 ? (
                  <Card className="p-6 text-center">
                    <Dumbbell className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">
                      No hay ejercicios agregados
                    </p>
                  </Card>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {routineExercises.map((ex, index) => (
                      <Card key={index} className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium">{ex.ejercicio.nombre}</h4>
                            <div className="text-sm text-gray-600 mt-1">
                              {ex.series} series × {ex.repeticiones} repeticiones
                            </div>
                            <div className="text-sm text-gray-600">
                              Descanso: {ex.descanso}s
                            </div>
                            {ex.notas && (
                              <div className="text-sm text-gray-600 italic mt-1">
                                "{ex.notas}"
                              </div>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveExercise(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Exercise Selector Dialog */}
        <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Seleccionar Ejercicio</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar ejercicios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                {filteredEjercicios?.map((ejercicio: Exercise) => (
                  <Card 
                    key={ejercicio.id} 
                    className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() => handleAddExercise(ejercicio)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{ejercicio.nombre}</h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {ejercicio.descripcion}
                        </p>
                        <div className="flex gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {ejercicio.categoria}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {ejercicio.grupoMuscular}
                          </Badge>
                        </div>
                      </div>
                      <Button size="sm" variant="outline">
                        Agregar
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Exercise Configuration Dialog */}
        <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Configurar Ejercicio</DialogTitle>
            </DialogHeader>

            {selectedExercise && (
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium">{selectedExercise.nombre}</h4>
                  <p className="text-sm text-gray-600 mt-1">
                    {selectedExercise.descripcion}
                  </p>
                </div>

                <Form {...exerciseForm}>
                  <form onSubmit={exerciseForm.handleSubmit(handleConfirmExercise)} className="space-y-4">
                    <FormField
                      control={exerciseForm.control}
                      name="series"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Series</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="1" 
                              max="10"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={exerciseForm.control}
                      name="repeticiones"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Repeticiones</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Ej: 12, 10-15, 30s"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={exerciseForm.control}
                      name="descanso"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descanso (segundos)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              max="300"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={exerciseForm.control}
                      name="notas"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notas (Opcional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Instrucciones específicas o modificaciones..."
                              rows={2}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex gap-2">
                      <Button type="submit" className="flex-1">
                        Agregar Ejercicio
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setSelectedExercise(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation />
    </div>
  );
}