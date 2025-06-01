import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Search, 
  Plus, 
  Play, 
  Clock, 
  Target, 
  Edit, 
  Trash2, 
  Dumbbell,
  ArrowLeft,
  Image as ImageIcon,
  Filter,
  Timer,
  BarChart3,
  Users,
  Star
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { useLocation } from "wouter";
import type { Categoria, Ejercicio, InsertCategoria, InsertEjercicio } from "@shared/schema";

// Schemas for forms
const categoriaFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  icono: z.string().min(1, "El icono es requerido"),
  imagenUrl: z.string().optional(),
  color: z.string().default("bg-indigo-100 text-indigo-800")
});

const ejercicioFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  instrucciones: z.string().optional(),
  categoriaId: z.number().min(1, "La categoría es requerida"),
  parteCuerpo: z.string().min(1, "La parte del cuerpo es requerida"),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  equipamiento: z.string().optional(),
  duracion: z.number().optional(),
  repeticiones: z.number().optional(),
  series: z.number().optional(),
  descanso: z.number().optional(),
  calorias: z.number().optional(),
  imagenUrl: z.string().optional(),
  videoUrl: z.string().optional()
});

type View = 'categorias' | 'ejercicios' | 'preview';

export default function ExercisesPage() {
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentView, setCurrentView] = useState<View>('categorias');
  const [selectedCategory, setSelectedCategory] = useState<Categoria | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Ejercicio | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Categoria | null>(null);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);

  const isTrainer = user?.rol === "entrenador";

  // Queries
  const { data: categories = [] } = useQuery<Categoria[]>({
    queryKey: ["/api/categorias"],
  });

  const { data: exercises = [] } = useQuery<Ejercicio[]>({
    queryKey: ["/api/ejercicios"],
  });

  // Mutations
  const createCategoryMutation = useMutation({
    mutationFn: async (data: InsertCategoria) => {
      const response = await fetch("/api/categorias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Error al crear categoría");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setShowCategoryDialog(false);
      setEditingCategory(null);
      toast({ title: "Categoría creada exitosamente" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: InsertCategoria }) => {
      const response = await fetch(`/api/categorias/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Error al actualizar categoría");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setShowCategoryDialog(false);
      setEditingCategory(null);
      toast({ title: "Categoría actualizada exitosamente" });
    },
  });

  const createExerciseMutation = useMutation({
    mutationFn: async (data: InsertEjercicio) => {
      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Error al crear ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      toast({ title: "Ejercicio creado exitosamente" });
    },
  });

  const updateExerciseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: InsertEjercicio }) => {
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Error al actualizar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      toast({ title: "Ejercicio actualizado exitosamente" });
    },
  });

  // Forms
  const categoryForm = useForm<z.infer<typeof categoriaFormSchema>>({
    resolver: zodResolver(categoriaFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      icono: "💪",
      imagenUrl: "",
      color: "bg-indigo-100 text-indigo-800"
    },
  });

  const exerciseForm = useForm<z.infer<typeof ejercicioFormSchema>>({
    resolver: zodResolver(ejercicioFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      categoriaId: 0,
      parteCuerpo: "",
      dificultad: "principiante",
      equipamiento: "",
      duracion: 0,
      repeticiones: 0,
      series: 0,
      descanso: 0,
      calorias: 0,
      imagenUrl: "",
      videoUrl: ""
    },
  });

  const onCategorySubmit = (values: z.infer<typeof categoriaFormSchema>) => {
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data: values });
    } else {
      createCategoryMutation.mutate(values);
    }
  };

  const onExerciseSubmit = (values: z.infer<typeof ejercicioFormSchema>) => {
    if (editingExercise) {
      updateExerciseMutation.mutate({ id: editingExercise.id, data: values });
    } else {
      createExerciseMutation.mutate(values);
    }
  };

  const handleCategoryClick = (category: Categoria) => {
    setSelectedCategory(category);
    setCurrentView('ejercicios');
  };

  const handleExerciseClick = (exercise: Ejercicio) => {
    setSelectedExercise(exercise);
    setCurrentView('preview');
  };

  const handleBack = () => {
    if (currentView === 'preview') {
      setCurrentView('ejercicios');
      setSelectedExercise(null);
    } else if (currentView === 'ejercicios') {
      setCurrentView('categorias');
      setSelectedCategory(null);
    }
  };

  const filteredExercises = exercises.filter(exercise => {
    if (selectedCategory && exercise.categoriaId !== selectedCategory.id) return false;
    if (searchQuery) {
      return exercise.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
             exercise.descripcion?.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'principiante': return 'bg-green-100 text-green-800';
      case 'intermedio': return 'bg-yellow-100 text-yellow-800';
      case 'avanzado': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyStars = (difficulty: string) => {
    switch (difficulty) {
      case 'principiante': return 1;
      case 'intermedio': return 2;
      case 'avanzado': return 3;
      default: return 1;
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Inicia sesión</h2>
          <p className="text-gray-600">Debes iniciar sesión para ver los ejercicios</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />
      
      <div className="pt-16 pb-20 px-4">
        {/* Header with back button and title */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            {currentView !== 'categorias' && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleBack}
                className="p-2"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {currentView === 'categorias' && 'Workout types'}
                {currentView === 'ejercicios' && selectedCategory?.nombre}
                {currentView === 'preview' && selectedExercise?.nombre}
              </h1>
              {currentView === 'ejercicios' && (
                <p className="text-sm text-gray-500">
                  {filteredExercises.length} ejercicios disponibles
                </p>
              )}
            </div>
          </div>
          
          {isTrainer && currentView !== 'preview' && (
            <Button 
              onClick={() => {
                if (currentView === 'categorias') {
                  setEditingCategory(null);
                  categoryForm.reset();
                  setShowCategoryDialog(true);
                } else {
                  setEditingExercise(null);
                  exerciseForm.reset();
                  setShowExerciseDialog(true);
                }
              }}
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              {currentView === 'categorias' ? 'Categoría' : 'Ejercicio'}
            </Button>
          )}
        </div>

        {/* Search bar for exercises */}
        {currentView === 'ejercicios' && (
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Buscar ejercicios..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white"
            />
          </div>
        )}

        {/* Categories View */}
        {currentView === 'categorias' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <div className="flex gap-4 pb-4" style={{ width: 'max-content' }}>
                {categories.map((category) => (
                  <Card 
                    key={category.id} 
                    className="flex-shrink-0 w-48 h-32 cursor-pointer hover:shadow-lg transition-all duration-200 bg-gradient-to-br from-gray-100 to-gray-200 border-0 overflow-hidden"
                    onClick={() => handleCategoryClick(category)}
                  >
                    <CardContent className="p-0 h-full relative">
                      {category.imagenUrl ? (
                        <img 
                          src={category.imagenUrl} 
                          alt={category.nombre}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                          <span className="text-4xl">{category.icono}</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-end p-4">
                        <h3 className="text-white font-semibold text-lg">{category.nombre}</h3>
                        <p className="text-white text-sm opacity-90">
                          {exercises.filter(e => e.categoriaId === category.id).length} exercises
                        </p>
                      </div>
                      {isTrainer && (
                        <div className="absolute top-2 right-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingCategory(category);
                              categoryForm.reset({
                                nombre: category.nombre,
                                descripcion: category.descripcion || "",
                                icono: category.icono,
                                imagenUrl: category.imagenUrl || "",
                                color: category.color || "bg-indigo-100 text-indigo-800"
                              });
                              setShowCategoryDialog(true);
                            }}
                            className="p-1 h-6 w-6 bg-white/20 hover:bg-white/30"
                          >
                            <Edit className="h-3 w-3 text-white" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Exercises List View */}
        {currentView === 'ejercicios' && (
          <div className="space-y-4">
            {filteredExercises.map((exercise) => (
              <Card 
                key={exercise.id} 
                className="cursor-pointer hover:shadow-lg transition-all duration-200 border-0 bg-white"
                onClick={() => handleExerciseClick(exercise)}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="flex-shrink-0">
                      {exercise.imagenUrl ? (
                        <img 
                          src={exercise.imagenUrl} 
                          alt={exercise.nombre}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                          <Dumbbell className="h-8 w-8 text-white" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-gray-900">{exercise.nombre}</h3>
                        {isTrainer && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingExercise(exercise);
                              exerciseForm.reset({
                                nombre: exercise.nombre,
                                descripcion: exercise.descripcion || "",
                                instrucciones: exercise.instrucciones || "",
                                categoriaId: exercise.categoriaId,
                                parteCuerpo: exercise.parteCuerpo,
                                dificultad: exercise.dificultad,
                                equipamiento: exercise.equipamiento || "",
                                duracion: exercise.duracion || 0,
                                repeticiones: exercise.repeticiones || 0,
                                series: exercise.series || 0,
                                descanso: exercise.descanso || 0,
                                calorias: exercise.calorias || 0,
                                imagenUrl: exercise.imagenUrl || "",
                                videoUrl: exercise.videoUrl || ""
                              });
                              setShowExerciseDialog(true);
                            }}
                            className="p-1 h-6 w-6"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      
                      <p className="text-sm text-gray-600 line-clamp-2">{exercise.descripcion}</p>
                      
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Badge variant="secondary" className="text-xs px-2 py-1">
                            {exercise.parteCuerpo}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <Timer className="h-3 w-3" />
                          {exercise.duracion || 0}min
                        </div>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: getDifficultyStars(exercise.dificultad) }).map((_, i) => (
                            <Star key={i} className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          ))}
                          <span className="ml-1 text-xs">{exercise.dificultad}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Exercise Preview */}
        {currentView === 'preview' && selectedExercise && (
          <div className="space-y-6">
            <div className="relative">
              {selectedExercise.imagenUrl ? (
                <img 
                  src={selectedExercise.imagenUrl} 
                  alt={selectedExercise.nombre}
                  className="w-full h-80 rounded-2xl object-cover"
                />
              ) : (
                <div className="w-full h-80 rounded-2xl bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                  <Dumbbell className="h-20 w-20 text-white" />
                </div>
              )}
              <div className="absolute bottom-6 left-6 right-6">
                <div className="flex items-center justify-between">
                  <div className="flex gap-3">
                    <div className="bg-green-500 backdrop-blur-sm rounded-full px-4 py-2 text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                        <span className="text-sm font-medium">{selectedExercise.calorias || 165} kcal</span>
                      </div>
                    </div>
                    <div className="bg-green-500 backdrop-blur-sm rounded-full px-4 py-2 text-white">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        <span className="text-sm font-medium">{selectedExercise.duracion || 25}m</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="secondary" className="text-xs px-2 py-1 bg-blue-100 text-blue-800">
                      {selectedExercise.dificultad}
                    </Badge>
                    <Badge variant="secondary" className="text-xs px-2 py-1 bg-gray-100 text-gray-800">
                      Abs
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {Array.from({ length: getDifficultyStars(selectedExercise.dificultad) }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-sm text-gray-600 ml-1">4.8 (176 reviews)</span>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-3">{selectedExercise.nombre}</h2>
                <p className="text-gray-600 leading-relaxed">{selectedExercise.descripcion}</p>
              </div>

              {selectedExercise.instrucciones && (
                <div>
                  <p className="text-gray-600 leading-relaxed">{selectedExercise.instrucciones}</p>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-gray-100 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Workout program</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center">
                        <Dumbbell className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">Jumping Jacks</p>
                        <p className="text-sm text-gray-500">
                          {selectedExercise.series || 3} sets • {selectedExercise.repeticiones || 15} reps
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">${selectedExercise.calorias ? Math.floor(selectedExercise.calorias * 0.69) : 69}.00</p>
                      <p className="text-xs text-gray-500">/week</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="bg-blue-50 rounded-xl p-4 mb-2">
                    <Target className="h-6 w-6 text-blue-600 mx-auto" />
                  </div>
                  <p className="text-sm font-medium text-gray-900">{selectedExercise.series || 3}</p>
                  <p className="text-xs text-gray-500">Series</p>
                </div>
                <div className="text-center">
                  <div className="bg-green-50 rounded-xl p-4 mb-2">
                    <Timer className="h-6 w-6 text-green-600 mx-auto" />
                  </div>
                  <p className="text-sm font-medium text-gray-900">{selectedExercise.repeticiones || 15}</p>
                  <p className="text-xs text-gray-500">Reps</p>
                </div>
                <div className="text-center">
                  <div className="bg-purple-50 rounded-xl p-4 mb-2">
                    <Clock className="h-6 w-6 text-purple-600 mx-auto" />
                  </div>
                  <p className="text-sm font-medium text-gray-900">{selectedExercise.descanso || 60}s</p>
                  <p className="text-xs text-gray-500">Rest</p>
                </div>
              </div>

              {/* Instructor info */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-semibold">TC</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Tom Cruiser</p>
                  <p className="text-sm text-gray-500">Expert trainer</p>
                </div>
                <Button variant="outline" size="sm" className="rounded-full">
                  Follow
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Category Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Editar Categoría" : "Nueva Categoría"}
            </DialogTitle>
          </DialogHeader>
          <Form {...categoryForm}>
            <form onSubmit={categoryForm.handleSubmit(onCategorySubmit)} className="space-y-4">
              <FormField
                control={categoryForm.control}
                name="nombre"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nombre</FormLabel>
                    <FormControl>
                      <Input placeholder="Nombre de la categoría" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Descripción de la categoría" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="icono"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Icono (Emoji)</FormLabel>
                    <FormControl>
                      <Input placeholder="💪" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="imagenUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL de la imagen</FormLabel>
                    <FormControl>
                      <Input placeholder="https://ejemplo.com/imagen.jpg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                  className="flex-1"
                >
                  {editingCategory ? "Actualizar" : "Crear"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCategoryDialog(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Exercise Dialog */}
      <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
            </DialogTitle>
          </DialogHeader>
          <Form {...exerciseForm}>
            <form onSubmit={exerciseForm.handleSubmit(onExerciseSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre del ejercicio" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseForm.control}
                  name="categoriaId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoría</FormLabel>
                      <Select 
                        onValueChange={(value) => field.onChange(parseInt(value))} 
                        defaultValue={field.value?.toString()}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id.toString()}>
                              {category.nombre}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={exerciseForm.control}
                name="descripcion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descripción</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Descripción del ejercicio" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={exerciseForm.control}
                name="instrucciones"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instrucciones</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Instrucciones detalladas" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="parteCuerpo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parte del cuerpo</FormLabel>
                      <FormControl>
                        <Input placeholder="pecho, espalda, etc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseForm.control}
                  name="dificultad"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dificultad</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                <FormField
                  control={exerciseForm.control}
                  name="equipamiento"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipamiento</FormLabel>
                      <FormControl>
                        <Input placeholder="gimnasio, casa, etc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-4 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="series"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Series</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="3" 
                          {...field} 
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                          type="number" 
                          placeholder="12" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseForm.control}
                  name="duracion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duración (min)</FormLabel>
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
                  control={exerciseForm.control}
                  name="calorias"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Calorías</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="100" 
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
                control={exerciseForm.control}
                name="imagenUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL de la imagen</FormLabel>
                    <FormControl>
                      <Input placeholder="https://ejemplo.com/imagen.jpg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createExerciseMutation.isPending || updateExerciseMutation.isPending}
                  className="flex-1"
                >
                  {editingExercise ? "Actualizar" : "Crear"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowExerciseDialog(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPath={location} />
    </div>
  );
}