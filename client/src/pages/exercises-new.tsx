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

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Inicia sesión</h2>
          <p className="text-gray-600">Debes iniciar sesión para ver los ejercicios</p>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "space-y-6" : "min-h-screen bg-gray-50"}>
      {!embedded && <MobileHeader user={user} />}

      <div className={embedded ? "px-4" : "pt-20 pb-20"}>
        {/* Main View */}
        {currentView === 'main' && (
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="px-4 sm:px-6 lg:px-8 py-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 mb-2">Biblioteca de Ejercicios</h1>
                  <p className="text-lg text-gray-600">Explora y descubre nuevos ejercicios para tus entrenamientos</p>
                </div>
                {isTrainer && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button 
                      onClick={() => {
                        setEditingCategory(null);
                        categoryForm.reset();
                        setShowCategoryDialog(true);
                      }}
                      variant="outline"
                      className="bg-white border-gray-300 hover:bg-gray-50 shadow-sm"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Nueva Categoría
                    </Button>
                    <Button 
                      onClick={() => {
                        setEditingExercise(null);
                        exerciseForm.reset();
                        setShowExerciseDialog(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Nuevo Ejercicio
                    </Button>
                  </div>
                )}
              </div>

              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mt-8">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <Input
                    placeholder="Buscar ejercicios por nombre, descripción o parte del cuerpo..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 py-4 bg-white border-gray-200 rounded-xl text-base placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500 shadow-sm"
                  />
                </div>
                <div className="flex gap-3">
                  <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                    <SelectTrigger className="w-40 bg-white border-gray-200 rounded-xl shadow-sm">
                      <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-gray-500" />
                        <SelectValue placeholder="Dificultad" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Todas</SelectItem>
                      <SelectItem value="principiante">Principiante</SelectItem>
                      <SelectItem value="intermedio">Intermedio</SelectItem>
                      <SelectItem value="avanzado">Avanzado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Categories Section */}
            {!selectedCategory && (
              <div className="px-4 sm:px-6 lg:px-8 mb-12">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-gray-900">Categorías de Ejercicios</h2>
                  <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {categories.length} categorías disponibles
                  </span>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                  {categories.map((category) => (
                    <Card 
                      key={category.id}
                      className="cursor-pointer group hover:shadow-xl transition-all duration-300 border-0 bg-white hover:-translate-y-1"
                      onClick={() => handleCategoryClick(category)}
                    >
                      <CardContent className="p-6 text-center relative">
                        <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-sm">
                          {category.imagenUrl ? (
                            <img 
                              src={category.imagenUrl} 
                              alt={category.nombre}
                              className="w-12 h-12 object-cover rounded-2xl"
                            />
                          ) : (
                            <span className="text-3xl">{category.icono}</span>
                          )}
                        </div>
                        <h3 className="font-bold text-gray-900 text-base mb-2">{category.nombre}</h3>
                        <p className="text-sm text-gray-500 mb-2">
                          {exercises.filter(ex => ex.categoriaId === category.id).length} ejercicios
                        </p>
                        {category.descripcion && (
                          <p className="text-xs text-gray-400 line-clamp-2">{category.descripcion}</p>
                        )}
                        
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
                            className="absolute top-3 right-3 h-8 w-8 bg-white/90 shadow-sm rounded-full p-0 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Exercises Section */}
            <div className="px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-900">
                  {selectedCategory ? (
                    <div className="flex items-center gap-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedCategory(null)}
                        className="h-10 w-10 p-0 hover:bg-gray-100 rounded-full"
                      >
                        <ArrowLeft className="h-5 w-5" />
                      </Button>
                      <span>Ejercicios de {selectedCategory.nombre}</span>
                    </div>
                  ) : (
                    'Todos los Ejercicios'
                  )}
                </h2>
                <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  {filteredExercises.length} ejercicios
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {filteredExercises.map((exercise) => (
                  <Card
                    key={exercise.id}
                    className="cursor-pointer group hover:shadow-2xl transition-all duration-300 border-0 bg-white overflow-hidden hover:-translate-y-2"
                    onClick={() => handleExerciseClick(exercise)}
                  >
                    <div className="relative">
                      {exercise.imagenUrl ? (
                        <div className="h-56 bg-cover bg-center relative" style={{ backgroundImage: `url(${exercise.imagenUrl})` }}>
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent"></div>
                        </div>
                      ) : (
                        <div className="h-56 bg-gradient-to-br from-blue-500 to-purple-600 relative flex items-center justify-center">
                          <Dumbbell className="h-16 w-16 text-white opacity-80" />
                        </div>
                      )}
                      
                      {/* Badges */}
                      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
                        <Badge className={`${getDifficultyBadge(exercise.dificultad)} text-xs px-3 py-1 rounded-full border shadow-sm`}>
                          {exercise.dificultad}
                        </Badge>
                        {exercise.duracion && (
                          <div className="bg-black/70 text-white text-xs px-3 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm">
                            <Clock className="h-3 w-3" />
                            {exercise.duracion}min
                          </div>
                        )}
                      </div>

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
                          className="absolute bottom-4 right-4 h-10 w-10 bg-white/90 shadow-lg rounded-full p-0 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <CardContent className="p-6">
                      <h3 className="font-bold text-gray-900 text-xl mb-3 line-clamp-1">{exercise.nombre}</h3>
                      
                      {exercise.descripcion && (
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2 leading-relaxed">{exercise.descripcion}</p>
                      )}

                      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                        <div className="flex items-center gap-2">
                          <Target className="h-4 w-4 text-blue-500" />
                          <span className="font-medium">{exercise.parteCuerpo}</span>
                        </div>
                        {exercise.calorias && (
                          <div className="flex items-center gap-1">
                            <Zap className="h-4 w-4 text-orange-500" />
                            <span className="font-medium">{exercise.calorias} cal</span>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div className="text-center bg-blue-50 rounded-xl py-3">
                          <p className="font-bold text-gray-900 text-lg">{exercise.series || '-'}</p>
                          <p className="text-gray-600 font-medium">Series</p>
                        </div>
                        <div className="text-center bg-green-50 rounded-xl py-3">
                          <p className="font-bold text-gray-900 text-lg">{exercise.repeticiones || '-'}</p>
                          <p className="text-gray-600 font-medium">Reps</p>
                        </div>
                        <div className="text-center bg-orange-50 rounded-xl py-3">
                          <p className="font-bold text-gray-900 text-lg">{exercise.descanso ? `${exercise.descanso}s` : '-'}</p>
                          <p className="text-gray-600 font-medium">Descanso</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {filteredExercises.length === 0 && (
                <div className="text-center py-20">
                  <div className="bg-gray-100 rounded-full w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                    <Dumbbell className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">No hay ejercicios disponibles</h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto">
                    {searchQuery ? 'No se encontraron ejercicios que coincidan con tu búsqueda.' : 'Aún no hay ejercicios en esta categoría.'}
                  </p>
                  {isTrainer && (
                    <Button 
                      onClick={() => {
                        setEditingExercise(null);
                        exerciseForm.reset();
                        setShowExerciseDialog(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Crear primer ejercicio
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Exercise Preview */}
        {currentView === 'preview' && selectedExercise && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <Card className="overflow-hidden border-0 shadow-2xl">
              {/* Header with Image/Video */}
              <div className="relative">
                {selectedExercise.imagenUrl ? (
                  <div className="h-80 sm:h-96 bg-cover bg-center relative" style={{ backgroundImage: `url(${selectedExercise.imagenUrl})` }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30"></div>
                  </div>
                ) : (
                  <div className="h-80 sm:h-96 bg-gradient-to-br from-blue-600 to-purple-700 relative flex items-center justify-center">
                    <Dumbbell className="h-24 w-24 text-white opacity-80" />
                  </div>
                )}
                
                <Button
                  onClick={handleBack}
                  variant="ghost"
                  size="sm"
                  className="absolute top-6 left-6 h-12 w-12 rounded-full bg-black/30 backdrop-blur-sm border-0 text-white hover:bg-black/50 p-0"
                >
                  <ArrowLeft className="h-6 w-6" />
                </Button>

                {/* Overlay Content */}
                <div className="absolute bottom-8 left-8 right-8 text-white">
                  <h1 className="text-4xl sm:text-5xl font-bold mb-4">{selectedExercise.nombre}</h1>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <Badge className={`${getDifficultyBadge(selectedExercise.dificultad).replace('text-', 'text-white bg-')} border-0 px-4 py-2`}>
                      {selectedExercise.dificultad}
                    </Badge>
                    <div className="flex items-center gap-2 bg-black/30 px-3 py-2 rounded-full backdrop-blur-sm">
                      <Target className="h-4 w-4" />
                      <span>{selectedExercise.parteCuerpo}</span>
                    </div>
                    {selectedExercise.duracion && (
                      <div className="flex items-center gap-2 bg-black/30 px-3 py-2 rounded-full backdrop-blur-sm">
                        <Clock className="h-4 w-4" />
                        <span>{selectedExercise.duracion} min</span>
                      </div>
                    )}
                    {selectedExercise.calorias && (
                      <div className="flex items-center gap-2 bg-black/30 px-3 py-2 rounded-full backdrop-blur-sm">
                        <Zap className="h-4 w-4" />
                        <span>{selectedExercise.calorias} cal</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <CardContent className="p-8 sm:p-12">
                {/* Stats Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-12">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-3xl p-6 text-center">
                    <TrendingUp className="h-8 w-8 text-blue-600 mx-auto mb-3" />
                    <p className="text-3xl font-bold text-gray-900 mb-1">{selectedExercise.series || '-'}</p>
                    <p className="text-sm text-gray-600 font-medium">Series</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-3xl p-6 text-center">
                    <Star className="h-8 w-8 text-green-600 mx-auto mb-3" />
                    <p className="text-3xl font-bold text-gray-900 mb-1">{selectedExercise.repeticiones || '-'}</p>
                    <p className="text-sm text-gray-600 font-medium">Repeticiones</p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-3xl p-6 text-center">
                    <Timer className="h-8 w-8 text-orange-600 mx-auto mb-3" />
                    <p className="text-3xl font-bold text-gray-900 mb-1">{selectedExercise.descanso ? `${selectedExercise.descanso}s` : '-'}</p>
                    <p className="text-sm text-gray-600 font-medium">Descanso</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-3xl p-6 text-center">
                    <Zap className="h-8 w-8 text-purple-600 mx-auto mb-3" />
                    <p className="text-3xl font-bold text-gray-900 mb-1">{selectedExercise.calorias || '-'}</p>
                    <p className="text-sm text-gray-600 font-medium">Calorías</p>
                  </div>
                </div>

                {/* Description */}
                {selectedExercise.descripcion && (
                  <div className="mb-10">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Descripción</h3>
                    <p className="text-gray-700 leading-relaxed text-lg">{selectedExercise.descripcion}</p>
                  </div>
                )}

                {/* Instructions */}
                {selectedExercise.instrucciones && (
                  <div className="mb-10">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Instrucciones</h3>
                    <div className="bg-blue-50 border-l-4 border-blue-500 rounded-r-2xl p-8">
                      <p className="text-gray-800 leading-relaxed text-lg">{selectedExercise.instrucciones}</p>
                    </div>
                  </div>
                )}

                {/* Equipment */}
                {selectedExercise.equipamiento && (
                  <div className="mb-10">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Equipamiento necesario</h3>
                    <div className="bg-gray-50 rounded-2xl p-8">
                      <p className="text-gray-800 text-lg">{selectedExercise.equipamiento}</p>
                    </div>
                  </div>
                )}

                {/* Video */}
                {selectedExercise.videoUrl && (
                  <div className="mb-10">
                    <h3 className="text-2xl font-bold text-gray-900 mb-6">Video demostrativo</h3>
                    <div className="relative bg-gray-100 rounded-3xl overflow-hidden">
                      <video 
                        src={selectedExercise.videoUrl} 
                        controls 
                        className="w-full h-auto"
                        poster={selectedExercise.imagenUrl}
                      >
                        Tu navegador no soporta el elemento video.
                      </video>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {!embedded && <BottomNavigation currentPath={location} />}

      {/* Category Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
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
                    <FormLabel>Icono</FormLabel>
                    <FormControl>
                      <Input placeholder="Emoji o icono" {...field} />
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
                    <FormLabel>URL de imagen</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-3 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCategoryDialog(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {editingCategory ? 'Actualizar' : 'Crear'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Exercise Dialog */}
      <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingExercise ? 'Editar Ejercicio' : 'Nuevo Ejercicio'}
            </DialogTitle>
          </DialogHeader>
          <Form {...exerciseForm}>
            <form onSubmit={exerciseForm.handleSubmit(onExerciseSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value.toString()}>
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
                      <Textarea placeholder="Instrucciones paso a paso" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="parteCuerpo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parte del cuerpo</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Pecho, Espalda, Piernas" {...field} />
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
                      <Select onValueChange={field.onChange} value={field.value}>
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
                  name="descanso"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descanso (seg)</FormLabel>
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="equipamiento"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Equipamiento</FormLabel>
                      <FormControl>
                        <Input placeholder="Mancuernas, peso corporal, etc." {...field} />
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
                      <FormLabel>Calorías estimadas</FormLabel>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="imagenUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL de imagen</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseForm.control}
                  name="videoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL de video</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-3 pt-6">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowExerciseDialog(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createExerciseMutation.isPending || updateExerciseMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {editingExercise ? 'Actualizar' : 'Crear'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}