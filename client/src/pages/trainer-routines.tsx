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
  Save,
  X
} from "lucide-react";

// Schemas
const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["perdida_peso", "ganancia_muscular", "fuerza", "resistencia", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(15).max(300),
});

const ejercicioRutinaSchema = z.object({
  ejercicioId: z.number(),
  series: z.number().min(1),
  repeticiones: z.string(),
  descanso: z.number().optional(),
  notas: z.string().optional(),
});

type RutinaForm = z.infer<typeof rutinaSchema>;
type EjercicioRutinaForm = z.infer<typeof ejercicioRutinaSchema>;

interface Exercise {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  nivelDificultad: string;
  videoUrl?: string;
  imagenUrl?: string;
  creadoPor: number;
  activo: boolean;
  createdAt: string;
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

export default function TrainerRoutinesNew() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // States
  const [activeTab, setActiveTab] = useState("routines");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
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
    queryKey: ['/api/rutinas'],
    enabled: !!user
  });

  const { data: ejercicios, isLoading: ejerciciosLoading } = useQuery({
    queryKey: ['/api/ejercicios'],
    enabled: !!user
  });

  // Mutations
  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: any[] }) => {
      const response = await fetch('/api/rutinas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Error al crear rutina');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      toast({ title: "Rutina creada exitosamente" });
      resetForm();
      setActiveTab("routines");
    },
    onError: () => {
      toast({ 
        title: "Error al crear rutina", 
        variant: "destructive" 
      });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/rutinas/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Error al eliminar rutina');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      toast({ title: "Rutina eliminada exitosamente" });
    }
  });

  // Functions
  const resetForm = () => {
    rutinaForm.reset();
    setRoutineExercises([]);
    setEditingRoutine(null);
  };

  const onSubmitRutina = (data: RutinaForm) => {
    const rutinaCompleta = {
      ...data,
      ejercicios: routineExercises.map((ex, index) => ({
        ejercicioId: ex.ejercicioId,
        orden: index + 1,
        series: ex.series,
        repeticiones: ex.repeticiones,
        descanso: ex.descanso,
        notas: ex.notas,
      }))
    };
    createRutinaMutation.mutate(rutinaCompleta);
  };

  const addExerciseToRoutine = (exerciseData: EjercicioRutinaForm) => {
    if (!selectedExercise) return;
    
    const newExercise = {
      ...exerciseData,
      ejercicio: selectedExercise
    };
    
    setRoutineExercises(prev => [...prev, newExercise]);
    setShowExerciseSelector(false);
    setSelectedExercise(null);
    exerciseForm.reset();
  };

  const filteredRutinas = (rutinas as Routine[])?.filter((rutina: Routine) => {
    return rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase());
  }) || [];

  const filteredEjercicios = (ejercicios as Exercise[])?.filter((ejercicio: Exercise) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || ejercicio.categoria === selectedCategory;
    return matchesSearch && matchesCategory;
  }) || [];

  if (!user || user.rol !== 'entrenador') {
    setLocation('/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader />
      
      <main className="container mx-auto px-4 py-6 pb-20">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Gestión de Rutinas</h1>
            <p className="text-gray-600">Crea y administra rutinas de entrenamiento para tus clientes</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="routines">Mis Rutinas</TabsTrigger>
              <TabsTrigger value="create">Crear Rutina</TabsTrigger>
            </TabsList>

            {/* Tab de Rutinas */}
            <TabsContent value="routines" className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl shadow-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar rutinas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button 
                  onClick={() => setActiveTab("create")}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Rutina
                </Button>
              </div>

              <div className="grid gap-6">
                {rutinasLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-gray-600 mt-2">Cargando rutinas...</p>
                  </div>
                ) : filteredRutinas.length === 0 ? (
                  <div className="text-center py-12">
                    <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay rutinas</h3>
                    <p className="text-gray-600 mb-4">Comienza creando tu primera rutina de entrenamiento</p>
                    <Button onClick={() => setActiveTab("create")}>
                      <Plus className="w-4 h-4 mr-2" />
                      Crear Primera Rutina
                    </Button>
                  </div>
                ) : (
                  filteredRutinas.map((rutina: Routine) => (
                    <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
                                {rutina.nombre.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h3 className="text-xl font-semibold text-gray-900">{rutina.nombre}</h3>
                                <p className="text-gray-600">{rutina.descripcion || "Sin descripción"}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2 mb-4">
                              <Badge variant="outline" className="capitalize">
                                {rutina.objetivo}
                              </Badge>
                              <Badge variant="outline" className="capitalize">
                                {rutina.nivelDificultad}
                              </Badge>
                              <Badge variant="outline">
                                <Clock className="w-3 h-3 mr-1" />
                                {rutina.tiempoEstimado} min
                              </Badge>
                              <Badge variant="outline">
                                <Dumbbell className="w-3 h-3 mr-1" />
                                {rutina.ejercicios?.length || 0} ejercicios
                              </Badge>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingRoutine(rutina);
                                rutinaForm.reset({
                                  nombre: rutina.nombre,
                                  descripcion: rutina.descripcion || "",
                                  objetivo: rutina.objetivo as any,
                                  nivelDificultad: rutina.nivelDificultad as any,
                                  tiempoEstimado: rutina.tiempoEstimado,
                                });
                                setActiveTab("create");
                              }}
                            >
                              <Edit className="w-4 h-4 mr-2" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteRutinaMutation.mutate(rutina.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Eliminar
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>

            {/* Tab de Crear Rutina */}
            <TabsContent value="create" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Panel izquierdo - Información de la rutina */}
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        {editingRoutine ? "Editar Rutina" : "Nueva Rutina"}
                      </CardTitle>
                      <CardDescription>
                        Define los detalles básicos de la rutina
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Form {...rutinaForm}>
                        <form onSubmit={rutinaForm.handleSubmit(onSubmitRutina)} className="space-y-4">
                          <FormField
                            control={rutinaForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombre de la rutina</FormLabel>
                                <FormControl>
                                  <Input placeholder="Ej: Rutina de Fuerza Principiante" {...field} />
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
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Selecciona objetivo" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="perdida_peso">Pérdida de peso</SelectItem>
                                      <SelectItem value="ganancia_muscular">Ganancia muscular</SelectItem>
                                      <SelectItem value="fuerza">Fuerza</SelectItem>
                                      <SelectItem value="resistencia">Resistencia</SelectItem>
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
                                  <FormLabel>Nivel</FormLabel>
                                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                      <SelectTrigger>
                                        <SelectValue placeholder="Selecciona nivel" />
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
                            control={rutinaForm.control}
                            name="tiempoEstimado"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Tiempo estimado (minutos)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="15" 
                                    max="300" 
                                    placeholder="45"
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
                            name="descripcion"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Descripción (opcional)</FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Describe la rutina..."
                                    className="resize-none"
                                    rows={3}
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="flex justify-between pt-4">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                resetForm();
                                setActiveTab("routines");
                              }}
                            >
                              Cancelar
                            </Button>
                            
                            {createRutinaMutation.isPending ? (
                              <Button disabled>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                Creando...
                              </Button>
                            ) : (
                              <Button type="submit" disabled={routineExercises.length === 0}>
                                <Save className="w-4 h-4 mr-2" />
                                {editingRoutine ? "Actualizar" : "Crear"} Rutina
                              </Button>
                            )}
                          </div>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>

                  {/* Lista de ejercicios de la rutina */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Dumbbell className="w-5 h-5" />
                            Ejercicios ({routineExercises.length})
                          </CardTitle>
                          <CardDescription>
                            Agrega ejercicios con series y repeticiones
                          </CardDescription>
                        </div>
                        <Button
                          onClick={() => setShowExerciseSelector(true)}
                          size="sm"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Agregar
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {routineExercises.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                          <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                          <p className="text-gray-600">No hay ejercicios agregados</p>
                          <p className="text-sm text-gray-500">Agrega ejercicios para completar la rutina</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {routineExercises.map((exercise, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                              <div className="flex-1">
                                <h4 className="font-medium">{exercise.ejercicio.nombre}</h4>
                                <p className="text-sm text-gray-600">
                                  {exercise.series} series × {exercise.repeticiones} repeticiones
                                  {exercise.descanso && ` • ${exercise.descanso}s descanso`}
                                </p>
                                {exercise.notas && (
                                  <p className="text-xs text-gray-500 mt-1">{exercise.notas}</p>
                                )}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setRoutineExercises(prev => prev.filter((_, i) => i !== index));
                                }}
                                className="text-red-600 hover:text-red-700"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Panel derecho - Vista previa */}
                <div>
                  <Card className="sticky top-4">
                    <CardHeader>
                      <CardTitle>Vista Previa</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-semibold text-lg">{rutinaForm.watch("nombre") || "Nueva Rutina"}</h3>
                          <p className="text-gray-600">{rutinaForm.watch("descripcion") || "Sin descripción"}</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="text-center p-3 bg-blue-50 rounded">
                            <p className="text-2xl font-bold text-blue-600">{routineExercises.length}</p>
                            <p className="text-sm text-gray-600">Ejercicios</p>
                          </div>
                          <div className="text-center p-3 bg-green-50 rounded">
                            <p className="text-2xl font-bold text-green-600">{rutinaForm.watch("tiempoEstimado") || 0}</p>
                            <p className="text-sm text-gray-600">Minutos</p>
                          </div>
                        </div>

                        {routineExercises.length > 0 && (
                          <div>
                            <h4 className="font-medium mb-2">Ejercicios:</h4>
                            <div className="space-y-1 max-h-40 overflow-y-auto">
                              {routineExercises.map((exercise, index) => (
                                <div key={index} className="text-sm p-2 bg-gray-50 rounded">
                                  <span className="font-medium">{exercise.ejercicio.nombre}</span>
                                  <span className="text-gray-600 ml-2">
                                    {exercise.series}×{exercise.repeticiones}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* Modal de selección de ejercicios */}
      <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Agregar Ejercicio a la Rutina</DialogTitle>
          </DialogHeader>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Lista de ejercicios */}
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="pecho">Pecho</SelectItem>
                    <SelectItem value="espalda">Espalda</SelectItem>
                    <SelectItem value="piernas">Piernas</SelectItem>
                    <SelectItem value="hombros">Hombros</SelectItem>
                    <SelectItem value="brazos">Brazos</SelectItem>
                    <SelectItem value="core">Core</SelectItem>
                    <SelectItem value="cardio">Cardio</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 max-h-96 overflow-y-auto">
                {ejerciciosLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-gray-600 mt-2">Cargando ejercicios...</p>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="text-center py-8">
                    <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-600">No hay ejercicios disponibles</p>
                  </div>
                ) : (
                  filteredEjercicios.map((ejercicio: Exercise) => (
                    <Card
                      key={ejercicio.id}
                      className={`p-3 cursor-pointer transition-all ${
                        selectedExercise?.id === ejercicio.id ? 'border-blue-500 bg-blue-50' : 'hover:shadow-md'
                      }`}
                      onClick={() => setSelectedExercise(ejercicio)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                          {ejercicio.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium">{ejercicio.nombre}</h3>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {ejercicio.categoria}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {ejercicio.nivelDificultad}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>

            {/* Configuración del ejercicio */}
            <div className="space-y-4">
              <h3 className="font-semibold">Configuración del Ejercicio</h3>
              
              {!selectedExercise ? (
                <div className="text-center py-8 text-gray-500">
                  <Dumbbell className="mx-auto h-8 w-8 mb-2" />
                  <p>Selecciona un ejercicio para configurar</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-semibold">{selectedExercise.nombre}</h4>
                    <p className="text-sm text-blue-700">{selectedExercise.descripcion}</p>
                  </div>

                  <Form {...exerciseForm}>
                    <form onSubmit={exerciseForm.handleSubmit(addExerciseToRoutine)} className="space-y-4">
                      <div className="grid grid-cols-3 gap-4">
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
                                  max="20"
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
                              <FormLabel>Reps</FormLabel>
                              <FormControl>
                                <Input placeholder="12" {...field} />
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
                              <FormLabel>Descanso (s)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="0"
                                  max="600"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={exerciseForm.control}
                        name="notas"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Notas (opcional)</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Notas específicas para este ejercicio..."
                                className="resize-none"
                                rows={3}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex justify-between">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setShowExerciseSelector(false);
                            setSelectedExercise(null);
                            exerciseForm.reset();
                          }}
                        >
                          Cancelar
                        </Button>
                        <Button 
                          type="submit"
                          onClick={() => {
                            exerciseForm.setValue("ejercicioId", selectedExercise.id);
                          }}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Agregar Ejercicio
                        </Button>
                      </div>
                    </form>
                  </Form>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <TrainerBottomNavigation />
    </div>
  );
}