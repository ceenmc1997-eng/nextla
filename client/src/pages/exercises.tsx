import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Search, 
  Plus, 
  Clock, 
  Target, 
  Edit, 
  Dumbbell,
  ArrowLeft,
  Timer,
  Zap,
  Play,
  Star,
  TrendingUp,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Filter
} from "lucide-react";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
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

type View = 'main' | 'preview';

interface ExercisesPageProps {
  embedded?: boolean;
}

export default function ExercisesPage({ embedded = false }: ExercisesPageProps) {
  const [location, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentView, setCurrentView] = useState<View>('main');
  const [selectedCategory, setSelectedCategory] = useState<Categoria | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Ejercicio | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Categoria | null>(null);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("");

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
  };

  const handleExerciseClick = (exercise: Ejercicio) => {
    setSelectedExercise(exercise);
    setCurrentView('preview');
  };

  const handleBack = () => {
    setCurrentView('main');
    setSelectedExercise(null);
  };

  const filteredExercises = exercises.filter(exercise => {
    if (selectedCategory && exercise.categoriaId !== selectedCategory.id) return false;
    if (selectedDifficulty && exercise.dificultad !== selectedDifficulty) return false;
    if (searchQuery) {
      return exercise.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
             exercise.descripcion?.toLowerCase().includes(searchQuery.toLowerCase()) ||
             exercise.parteCuerpo.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'principiante': return 'bg-green-500';
      case 'intermedio': return 'bg-orange-500';
      case 'avanzado': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getDifficultyBadge = (difficulty: string) => {
    switch (difficulty) {
      case 'principiante': return 'bg-green-100 text-green-800 border-green-200';
      case 'intermedio': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'avanzado': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Generar días de la semana para el calendario
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const goToPreviousWeek = () => {
    setSelectedDate(prev => addDays(prev, -7));
  };

  const goToNextWeek = () => {
    setSelectedDate(prev => addDays(prev, 7));
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Inicia sesión</h2>
          <p className="text-gray-600">Debes iniciar sesión para ver los ejercicios</p>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "space-y-6" : "min-h-screen bg-gradient-to-b from-gray-50 to-gray-100"}>
      {!embedded && <MobileHeader user={user} />}

      <div className={embedded ? "px-4" : "pt-20 pb-20 px-4"}>
        {/* Main View */}
        {currentView === 'main' && (
          <div className="bg-white rounded-3xl p-6 mx-4 my-6 shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 mb-1">📝 Biblioteca de Ejercicios</h1>
                <p className="text-gray-500 text-sm">Explora y descubre nuevos ejercicios</p>
              </div>
              {isTrainer && (
                <div className="flex gap-2">
                  <Button 
                    onClick={() => {
                      setEditingCategory(null);
                      categoryForm.reset();
                      setShowCategoryDialog(true);
                    }}
                    size="sm"
                    variant="outline"
                    className="bg-white hover:bg-gray-50 border-gray-200"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Categoría
                  </Button>
                  <Button 
                    onClick={() => {
                      setEditingExercise(null);
                      exerciseForm.reset();
                      setShowExerciseDialog(true);
                    }}
                    size="sm"
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Ejercicio
                  </Button>
                </div>
              )}
            </div>

            {/* Search bar */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                placeholder="Buscar ejercicios..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 py-4 bg-gray-50 border-0 rounded-2xl text-base placeholder:text-gray-400 focus:bg-white focus:shadow-sm transition-all"
              />
            </div>

            {/* Categories Section */}
            {!selectedCategory && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Mis actividades saludables</h2>
                  <Button variant="ghost" size="sm" className="text-blue-600 hover:bg-blue-50 rounded-xl">
                    Ver todo
                  </Button>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  {categories.slice(0, 4).map((category) => (
                    <div 
                      key={category.id}
                      className="cursor-pointer group"
                      onClick={() => handleCategoryClick(category)}
                    >
                      <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-4 group-hover:scale-105 transition-transform duration-200 relative overflow-hidden">
                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-3 shadow-sm">
                          {category.imagenUrl ? (
                            <img 
                              src={category.imagenUrl} 
                              alt={category.nombre}
                              className="w-8 h-8 object-cover rounded-lg"
                            />
                          ) : (
                            <span className="text-xl">{category.icono}</span>
                          )}
                        </div>
                        <h3 className="font-medium text-gray-900 text-sm leading-tight">{category.nombre}</h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {exercises.filter(ex => ex.categoriaId === category.id).length} ejercicios
                        </p>
                        {isTrainer && (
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
                            className="absolute top-2 right-2 h-6 w-6 bg-white/80 shadow-sm rounded-full p-0 hover:bg-white"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Services Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  {selectedCategory ? `Ejercicios de ${selectedCategory.nombre}` : 'Servicios comunes'}
                </h2>
                {selectedCategory && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setSelectedCategory(null)}
                    className="text-blue-600 hover:bg-blue-50 rounded-xl"
                  >
                    Ver todo
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                {filteredExercises.map((exercise) => (
                  <div
                    key={exercise.id}
                    className="bg-gradient-to-br from-orange-50 to-red-100 rounded-2xl p-4 cursor-pointer hover:scale-105 transition-transform duration-200 group relative overflow-hidden"
                    onClick={() => handleExerciseClick(exercise)}
                  >
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center mb-3 shadow-sm">
                      {exercise.imagenUrl ? (
                        <img 
                          src={exercise.imagenUrl} 
                          alt={exercise.nombre}
                          className="w-8 h-8 object-cover rounded-lg"
                        />
                      ) : (
                        <Dumbbell className="h-6 w-6 text-orange-600" />
                      )}
                    </div>
                    <h3 className="font-medium text-gray-900 text-sm leading-tight mb-1">{exercise.nombre}</h3>
                    <p className="text-xs text-gray-500 mb-2 line-clamp-2">{exercise.descripcion}</p>
                    
                    <div className="flex items-center gap-2 mb-2">
                      <Badge 
                        variant="secondary" 
                        className={`text-xs text-white ${getDifficultyColor(exercise.dificultad)} border-0`}
                      >
                        {exercise.dificultad}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Target className="h-3 w-3" />
                        <span>{exercise.parteCuerpo}</span>
                      </div>
                    </div>

                    {(exercise.series || exercise.repeticiones || exercise.duracion) && (
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        {exercise.series && (
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            <span>{exercise.series} series</span>
                          </div>
                        )}
                        {exercise.repeticiones && (
                          <div className="flex items-center gap-1">
                            <Timer className="h-3 w-3" />
                            <span>{exercise.repeticiones} reps</span>
                          </div>
                        )}
                        {exercise.duracion && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{exercise.duracion}min</span>
                          </div>
                        )}
                      </div>
                    )}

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
                            dificultad: exercise.dificultad as "principiante" | "intermedio" | "avanzado",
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
                        className="absolute top-2 right-2 h-6 w-6 bg-white/80 shadow-sm rounded-full p-0 hover:bg-white"
                      >
                        <MoreVertical className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {/* Show more categories if we have them */}
              {!selectedCategory && categories.length > 4 && (
                <div className="mt-6">
                  <h3 className="text-base font-medium text-gray-900 mb-3">Más categorías</h3>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {categories.slice(4).map((category) => (
                      <div 
                        key={category.id}
                        className="flex-shrink-0 cursor-pointer group"
                        onClick={() => handleCategoryClick(category)}
                      >
                        <div className="bg-gray-50 rounded-xl p-3 group-hover:bg-gray-100 transition-colors duration-200 min-w-[100px]">
                          <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center mb-2 shadow-sm mx-auto">
                            {category.imagenUrl ? (
                              <img 
                                src={category.imagenUrl} 
                                alt={category.nombre}
                                className="w-5 h-5 object-cover rounded"
                              />
                            ) : (
                              <span className="text-sm">{category.icono}</span>
                            )}
                          </div>
                          <p className="text-xs text-center text-gray-700 font-medium leading-tight">
                            {category.nombre}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Exercise Preview */}
        {currentView === 'preview' && selectedExercise && (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleBack}
                className="p-2 hover:bg-white/80 rounded-full"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-purple-600 rounded-full"></div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{selectedExercise.nombre}</h1>
                </div>
                <div className="flex items-center gap-2 ml-7">
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800 text-sm">
                    {selectedExercise.parteCuerpo}
                  </Badge>
                  <Badge 
                    variant="secondary" 
                    className={`text-white text-sm ${getDifficultyColor(selectedExercise.dificultad)}`}
                  >
                    {selectedExercise.dificultad}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Exercise Hero Image */}
            <Card className="overflow-hidden border-0 bg-white shadow-lg">
              <div className="relative h-64">
                {selectedExercise.imagenUrl ? (
                  <img 
                    src={selectedExercise.imagenUrl} 
                    alt={selectedExercise.nombre}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                    <Dumbbell className="h-20 w-20 text-white" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>
            </Card>



            {/* Description */}
            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-bold text-gray-900 mb-3 text-lg">Descripción</h3>
                <p className="text-gray-600 leading-relaxed">{selectedExercise.descripcion}</p>
              </CardContent>
            </Card>

            {/* Instructions */}
            {selectedExercise.instrucciones && (
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-6">
                  <h3 className="font-bold text-gray-900 mb-3 text-lg">Instrucciones</h3>
                  <p className="text-gray-600 leading-relaxed">{selectedExercise.instrucciones}</p>
                </CardContent>
              </Card>
            )}

            {/* Equipment & Muscles */}
            <div className="grid gap-4">
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-6">
                  <h3 className="font-bold text-gray-900 mb-3 text-lg">Equipamiento</h3>
                  <Badge variant="outline" className="text-sm">
                    {selectedExercise.equipamiento || "Sin equipamiento"}
                  </Badge>
                </CardContent>
              </Card>

              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-6">
                  <h3 className="font-bold text-gray-900 mb-3 text-lg">Músculos trabajados</h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-sm">{selectedExercise.parteCuerpo}</Badge>
                    <Badge variant="outline" className="text-sm">Core</Badge>
                    <Badge variant="outline" className="text-sm">Estabilizadores</Badge>
                  </div>
                </CardContent>
              </Card>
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
              </div>```python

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

      {!embedded && <BottomNavigation currentPath={location} />}
    </div>
  );
}