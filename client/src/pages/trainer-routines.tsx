import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Plus,
  Search,
  Filter,
  Dumbbell,
  Clock,
  Users,
  Edit,
  Trash2,
  Play,
  Copy,
  ChevronRight,
  Timer,
  Repeat,
  Target,
  Star
} from "lucide-react";
import type { User, Rutina, Ejercicio, InsertRutina } from "../../../shared/schema";

// Esquemas de validación
const exerciseInRoutineSchema = z.object({
  ejercicioId: z.number(),
  orden: z.number(),
  series: z.number().min(1, "Mínimo 1 serie"),
  repeticiones: z.number().min(1, "Mínimo 1 repetición"),
  duracion: z.number().min(0, "Duración no puede ser negativa"),
  descanso: z.number().min(0, "Descanso no puede ser negativo")
});

const routineFormSchema = z.object({
  nombre: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
  descripcion: z.string().optional(),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(5, "Mínimo 5 minutos"),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(exerciseInRoutineSchema).min(1, "Debe agregar al menos un ejercicio")
});

type RoutineFormData = z.infer<typeof routineFormSchema>;

export default function TrainerRoutinesPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Rutina | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Rutina | null>(null);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: rutinas = [], isLoading: loadingRoutines } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  // Form
  const form = useForm<RoutineFormData>({
    resolver: zodResolver(routineFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "intermedio",
      tiempoEstimado: 60,
      esPublica: false,
      ejercicios: []
    }
  });

  // Mutations
  const createRoutineMutation = useMutation({
    mutationFn: async (data: RoutineFormData) => {
      return await apiRequest("/api/rutinas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          creadoPor: user.id
        })
      });
    },
    onSuccess: () => {
      toast({
        title: "Rutina creada",
        description: "La rutina ha sido creada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowCreateDialog(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la rutina",
        variant: "destructive"
      });
    }
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/rutinas/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      toast({
        title: "Rutina eliminada",
        description: "La rutina ha sido eliminada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar la rutina",
        variant: "destructive"
      });
    }
  });

  // Filtrar rutinas
  const filteredRoutines = rutinas.filter((rutina: any) => {
    const matchesSearch = rutina.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDifficulty = filterDifficulty === "all" || rutina.dificultad === filterDifficulty;
    
    return matchesSearch && matchesDifficulty;
  });

  const onSubmit = (data: RoutineFormData) => {
    createRoutineMutation.mutate(data);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "principiante":
        return "bg-green-100 text-green-700 border-green-200";
      case "intermedio":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "avanzado":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const addExerciseToRoutine = (exercise: Ejercicio) => {
    const currentExercises = form.getValues("ejercicios") || [];
    const newExercise = {
      ejercicioId: exercise.id,
      orden: currentExercises.length + 1,
      series: exercise.series || 3,
      repeticiones: exercise.repeticiones || 12,
      duracion: exercise.duracion || 60,
      descanso: exercise.descanso || 60
    };
    
    form.setValue("ejercicios", [...currentExercises, newExercise]);
    setShowExerciseDialog(false);
  };

  const removeExerciseFromRoutine = (index: number) => {
    const currentExercises = form.getValues("ejercicios") || [];
    const updatedExercises = currentExercises.filter((_, i) => i !== index);
    // Reordenar los ejercicios
    const reorderedExercises = updatedExercises.map((ex, i) => ({ ...ex, orden: i + 1 }));
    form.setValue("ejercicios", reorderedExercises);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold mb-2">Gestión de Rutinas</h1>
                <p className="text-purple-100">Crea y administra rutinas de entrenamiento</p>
              </div>
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-2xl flex items-center justify-center">
                <Dumbbell className="w-8 h-8" />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{rutinas.length}</p>
                <p className="text-sm opacity-90">Total</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{rutinas.filter((r: any) => r.esPublica).length}</p>
                <p className="text-sm opacity-90">Públicas</p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold">{ejercicios.length}</p>
                <p className="text-sm opacity-90">Ejercicios</p>
              </div>
            </div>
          </div>
        </section>

        {/* Filtros y acciones */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-4">
              <div className="space-y-4">
                {/* Búsqueda */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar rutinas..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Filtros y botón crear */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <Filter className="w-4 h-4 text-gray-500" />
                      <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todas</SelectItem>
                          <SelectItem value="principiante">Principiante</SelectItem>
                          <SelectItem value="intermedio">Intermedio</SelectItem>
                          <SelectItem value="avanzado">Avanzado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                    <DialogTrigger asChild>
                      <Button>
                        <Plus className="w-4 h-4 mr-2" />
                        Nueva Rutina
                      </Button>
                    </DialogTrigger>
                    <CreateRoutineDialog
                      form={form}
                      onSubmit={onSubmit}
                      ejercicios={ejercicios}
                      isLoading={createRoutineMutation.isPending}
                      showExerciseDialog={showExerciseDialog}
                      setShowExerciseDialog={setShowExerciseDialog}
                      addExerciseToRoutine={addExerciseToRoutine}
                      removeExerciseFromRoutine={removeExerciseFromRoutine}
                    />
                  </Dialog>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de rutinas */}
        <section className="px-4">
          {loadingRoutines ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="bg-white">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-16 h-16 bg-gray-200 rounded-xl animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredRoutines.length > 0 ? (
            <div className="space-y-3">
              {filteredRoutines.map((rutina: any) => (
                <RoutineCard
                  key={rutina.id}
                  routine={rutina}
                  ejercicios={ejercicios}
                  getDifficultyColor={getDifficultyColor}
                  onEdit={() => {
                    setEditingRoutine(rutina);
                    // Cargar datos en el formulario para edición
                  }}
                  onDelete={() => deleteRoutineMutation.mutate(rutina.id)}
                  onViewDetails={() => setSelectedRoutine(rutina)}
                  onAssign={() => setLocation(`/trainer/users?assign=routine&id=${rutina.id}`)}
                />
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <Dumbbell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No se encontraron rutinas
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchQuery ? "Intenta con otros términos de búsqueda" : "Crea tu primera rutina de entrenamiento"}
                </p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Primera Rutina
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Rutina } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  Target, 
  Dumbbell, 
  Users,
  Eye,
  Edit,
  Trash2
} from "lucide-react";

const routineFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().min(1, "La descripción es requerida"),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(1, "El tiempo debe ser mayor a 0"),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    series: z.number(),
    repeticiones: z.string(),
    peso: z.number().optional(),
    tiempoDescanso: z.number().optional(),
    notas: z.string().optional()
  }))
});

type RoutineFormData = z.infer<typeof routineFormSchema>;

export default function TrainerRoutinesPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: rutinas = [], isLoading: loadingRoutines } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  // Form
  const form = useForm<RoutineFormData>({
    resolver: zodResolver(routineFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "intermedio",
      tiempoEstimado: 60,
      esPublica: false,
      ejercicios: []
    }
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Gestión de Rutinas</h1>
                  <p className="text-gray-600">Crea y administra rutinas de ejercicio para tus clientes</p>
                </div>
                <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
                  <Dumbbell className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Controles */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar rutinas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Dificultad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="principiante">Principiante</SelectItem>
                  <SelectItem value="intermedio">Intermedio</SelectItem>
                  <SelectItem value="avanzado">Avanzado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Rutina
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Rutina</DialogTitle>
                  <DialogDescription>
                    Diseña una rutina de ejercicios personalizada
                  </DialogDescription>
                </DialogHeader>
                <div className="p-4">
                  <p className="text-center text-muted-foreground">
                    Funcionalidad en desarrollo
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Lista de rutinas */}
          <div className="grid gap-4">
            {loadingRoutines ? (
              <div className="text-center py-8">Cargando rutinas...</div>
            ) : !rutinas || rutinas.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Dumbbell className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No hay rutinas creadas</h3>
                <p>Comienza creando tu primera rutina de ejercicios</p>
              </div>
            ) : (
              rutinas.map((rutina: Rutina) => (
                <Card key={rutina.id} className="border border-border hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg mb-2">{rutina.nombre}</h3>
                        <p className="text-muted-foreground mb-3">{rutina.descripcion}</p>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                          <div className="flex items-center gap-1">
                            <Target className="h-4 w-4" />
                            {rutina.dificultad}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {rutina.tiempoEstimado} min
                          </div>
                          {rutina.esPublica && (
                            <Badge variant="secondary" className="text-xs">
                              Pública
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          Ver
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}
    </div>
  );
}

interface RoutineCardProps {
  routine: any;
  ejercicios: Ejercicio[];
  getDifficultyColor: (difficulty: string) => string;
  onEdit: () => void;
  onDelete: () => void;
  onViewDetails: () => void;
  onAssign: () => void;
}

function RoutineCard({ 
  routine, 
  ejercicios, 
  getDifficultyColor, 
  onEdit, 
  onDelete, 
  onViewDetails, 
  onAssign 
}: RoutineCardProps) {
  const exerciseCount = routine.ejercicios?.length || 0;
  const totalTime = routine.tiempoEstimado || 0;

  return (
    <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start space-x-4">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
            <Dumbbell className="w-8 h-8 text-white" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900 truncate">{routine.nombre}</h3>
                <p className="text-sm text-gray-500 line-clamp-2 mt-1">{routine.descripcion}</p>
              </div>
              <Badge className={getDifficultyColor(routine.dificultad)}>
                {routine.dificultad}
              </Badge>
            </div>

            <div className="flex items-center space-x-4 mt-3 text-sm text-gray-500">
              <div className="flex items-center space-x-1">
                <Timer className="w-4 h-4" />
                <span>{totalTime} min</span>
              </div>
              <div className="flex items-center space-x-1">
                <Target className="w-4 h-4" />
                <span>{exerciseCount} ejercicios</span>
              </div>
              {routine.esPublica && (
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span>Pública</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-4">
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" onClick={onViewDetails}>
                  <Play className="w-3 h-3 mr-1" />
                  Ver
                </Button>
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <Edit className="w-3 h-3 mr-1" />
                  Editar
                </Button>
              </div>
              
              <div className="flex space-x-2">
                <Button size="sm" onClick={onAssign}>
                  <Users className="w-3 h-3 mr-1" />
                  Asignar
                </Button>
                <Button variant="outline" size="sm" onClick={onDelete}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface CreateRoutineDialogProps {
  form: any;
  onSubmit: (data: RoutineFormData) => void;
  ejercicios: Ejercicio[];
  isLoading: boolean;
  showExerciseDialog: boolean;
  setShowExerciseDialog: (show: boolean) => void;
  addExerciseToRoutine: (exercise: Ejercicio) => void;
  removeExerciseFromRoutine: (index: number) => void;
}

function CreateRoutineDialog({
  form,
  onSubmit,
  ejercicios,
  isLoading,
  showExerciseDialog,
  setShowExerciseDialog,
  addExerciseToRoutine,
  removeExerciseFromRoutine
}: CreateRoutineDialogProps) {
  const selectedExercises = form.watch("ejercicios") || [];

  return (
    <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Crear Nueva Rutina</DialogTitle>
      </DialogHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la Rutina</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej: Entrenamiento de Fuerza" {...field} />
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
                        <SelectValue placeholder="Seleccionar dificultad" />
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
              name="tiempoEstimado"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tiempo Estimado (minutos)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="60"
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
              name="esPublica"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Rutina Pública</FormLabel>
                    <p className="text-sm text-muted-foreground">
                      Otros entrenadores podrán ver y usar esta rutina
                    </p>
                  </div>
                </FormItem>
              )}
            />
          </div>

          {/* Ejercicios */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Ejercicios de la Rutina</h3>
              <Button 
                type="button" 
                variant="outline"
                onClick={() => setShowExerciseDialog(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar Ejercicio
              </Button>
            </div>

            {selectedExercises.length > 0 ? (
              <div className="space-y-3">
                {selectedExercises.map((exerciseData: any, index: number) => {
                  const exercise = ejercicios.find(e => e.id === exerciseData.ejercicioId);
                  return (
                    <ExerciseInRoutineCard
                      key={index}
                      exercise={exercise}
                      exerciseData={exerciseData}
                      index={index}
                      form={form}
                      onRemove={() => removeExerciseFromRoutine(index)}
                    />
                  );
                })}
              </div>
            ) : (
              <Card className="border-dashed">
                <CardContent className="p-8 text-center">
                  <Dumbbell className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No hay ejercicios agregados</p>
                  <p className="text-sm text-gray-400">Agrega ejercicios para crear la rutina</p>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline">
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creando..." : "Crear Rutina"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Dialog para seleccionar ejercicios */}
      <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Seleccionar Ejercicio</DialogTitle>
          </DialogHeader>
          
          <div className="max-h-96 overflow-y-auto space-y-2">
            {ejercicios.map((exercise) => (
              <Card 
                key={exercise.id}
                className="cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => addExerciseToRoutine(exercise)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{exercise.nombre}</h4>
                      <p className="text-sm text-gray-500">{exercise.descripcion}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline">{exercise.parteCuerpo}</Badge>
                        <Badge variant="outline">{exercise.dificultad}</Badge>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </DialogContent>
  );
}

interface ExerciseInRoutineCardProps {
  exercise: Ejercicio | undefined;
  exerciseData: any;
  index: number;
  form: any;
  onRemove: () => void;
}

function ExerciseInRoutineCard({ 
  exercise, 
  exerciseData, 
  index, 
  form, 
  onRemove 
}: ExerciseInRoutineCardProps) {
  if (!exercise) return null;

  return (
    <Card className="bg-gray-50">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-medium">{exercise.nombre}</h4>
            <p className="text-sm text-gray-500 mb-3">{exercise.descripcion}</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-700">Series</label>
                <Controller
                  name={`ejercicios.${index}.series`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      min="1"
                      className="mt-1"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                    />
                  )}
                />
              </div>
              
              <div>
                <label className="text-xs font-medium text-gray-700">Repeticiones</label>
                <Controller
                  name={`ejercicios.${index}.repeticiones`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      min="1"
                      className="mt-1"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                    />
                  )}
                />
              </div>
              
              <div>
                <label className="text-xs font-medium text-gray-700">Duración (seg)</label>
                <Controller
                  name={`ejercicios.${index}.duracion`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      min="0"
                      className="mt-1"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                    />
                  )}
                />
              </div>
              
              <div>
                <label className="text-xs font-medium text-gray-700">Descanso (seg)</label>
                <Controller
                  name={`ejercicios.${index}.descanso`}
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      type="number"
                      min="0"
                      className="mt-1"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                    />
                  )}
                />
              </div>
            </div>
          </div>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRemove}
            className="ml-4"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}