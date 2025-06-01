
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
  MoreVertical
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

type View = 'main' | 'preview';

export default function ExercisesPage() {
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
    if (searchQuery) {
      return exercise.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
             exercise.descripcion?.toLowerCase().includes(searchQuery.toLowerCase());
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
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <MobileHeader user={user} />
      
      <div className="pt-16 pb-20 px-4">
        {/* Main View */}
        {currentView === 'main' && (
          <>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                {selectedCategory && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setSelectedCategory(null)}
                    className="p-2 hover:bg-white/80 rounded-full"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                )}
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">
                    {selectedCategory ? selectedCategory.nombre : 'Ejercicios'}
                  </h1>
                  <p className="text-gray-600 mt-1">
                    {selectedCategory 
                      ? `${filteredExercises.length} ejercicios disponibles`
                      : 'Encuentra el ejercicio perfecto para tu entrenamiento'
                    }
                  </p>
                </div>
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
                    className="bg-white hover:bg-gray-50"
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
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Ejercicio
                  </Button>
                </div>
              )}
            </div>

            {/* Search bar */}
            <div className="relative mb-8">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                placeholder="Buscar ejercicios..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 py-4 bg-white border-gray-200 rounded-2xl text-lg shadow-sm focus:shadow-md transition-shadow"
              />
            </div>

            {/* Categories Section */}
            {!selectedCategory && (
              <div className="mb-8">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Categorías</h2>
                <div className="grid grid-cols-2 gap-4">
                  {categories.map((category) => (
                    <Card 
                      key={category.id} 
                      className="cursor-pointer hover:shadow-lg transition-all duration-300 border-0 bg-white overflow-hidden group"
                      onClick={() => handleCategoryClick(category)}
                    >
                      <CardContent className="p-0 h-32 relative">
                        {category.imagenUrl ? (
                          <div className="relative h-full">
                            <img 
                              src={category.imagenUrl} 
                              alt={category.nombre}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                          </div>
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center group-hover:from-blue-600 group-hover:to-purple-700 transition-colors duration-300">
                            <span className="text-4xl">{category.icono}</span>
                          </div>
                        )}
                        
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <h3 className="text-white font-bold text-sm mb-1">{category.nombre}</h3>
                          <p className="text-white/80 text-xs">
                            {exercises.filter(e => e.categoriaId === category.id).length} ejercicios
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
                              className="h-8 w-8 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-0"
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
            )}

            {/* Exercises Section */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">
                  {selectedCategory ? `Ejercicios de ${selectedCategory.nombre}` : 'Todos los ejercicios'}
                </h2>
                {selectedCategory && (
                  <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                    {filteredExercises.length} ejercicios
                  </Badge>
                )}
              </div>

              <div className="grid gap-4">
                {filteredExercises.map((exercise) => (
                  <Card 
                    key={exercise.id} 
                    className="cursor-pointer hover:shadow-lg transition-all duration-300 border-0 bg-white overflow-hidden group"
                    onClick={() => handleExerciseClick(exercise)}
                  >
                    <CardContent className="p-0">
                      <div className="flex">
                        <div className="flex-shrink-0 w-28 h-28 relative">
                          {exercise.imagenUrl ? (
                            <img 
                              src={exercise.imagenUrl} 
                              alt={exercise.nombre}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                              <Dumbbell className="h-8 w-8 text-white" />
                            </div>
                          )}
                          <div className={`absolute top-2 left-2 w-3 h-3 rounded-full ${getDifficultyColor(exercise.dificultad)}`} />
                        </div>
                        
                        <div className="flex-1 p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-bold text-gray-900 text-lg">{exercise.nombre}</h3>
                                <Star className="h-4 w-4 text-yellow-500 fill-current" />
                              </div>
                              <p className="text-gray-600 text-sm mb-3 line-clamp-2">{exercise.descripcion}</p>
                              
                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  <span>{exercise.duracion || 0}min</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Zap className="h-3 w-3" />
                                  <span>{exercise.calorias || 0}cal</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Target className="h-3 w-3" />
                                  <span>{exercise.series || 3}x{exercise.repeticiones || 15}</span>
                                </div>
                                <Badge 
                                  variant="secondary" 
                                  className={`text-xs text-white ${getDifficultyColor(exercise.dificultad)}`}
                                >
                                  {exercise.dificultad}
                                </Badge>
                              </div>
                            </div>

                            <div className="flex flex-col items-end gap-2">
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
                                  className="h-8 w-8 hover:bg-gray-100 rounded-full p-0"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-full p-0"
                              >
                                <Play className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </>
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
                <h1 className="text-2xl font-bold text-gray-900">{selectedExercise.nombre}</h1>
                <div className="flex items-center gap-2 mt-1">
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
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-white">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-current text-yellow-400" />
                        <span className="text-sm font-medium">4.8</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <TrendingUp className="h-4 w-4" />
                        <span className="text-sm">Popular</span>
                      </div>
                    </div>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full">
                      <Play className="h-4 w-4 mr-2" />
                      Iniciar
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Exercise Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <Target className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xl">{selectedExercise.series || 3}</p>
                      <p className="text-sm text-gray-500">Series</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <Timer className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xl">{selectedExercise.repeticiones || 15}</p>
                      <p className="text-sm text-gray-500">Repeticiones</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <Clock className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xl">{selectedExercise.duracion || 30}</p>
                      <p className="text-sm text-gray-500">Minutos</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <Zap className="h-6 w-6 text-orange-600" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-xl">{selectedExercise.calorias || 180}</p>
                      <p className="text-sm text-gray-500">Calorías</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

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

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl">
                <Play className="h-5 w-5 mr-2" />
                Comenzar ejercicio
              </Button>
              <Button variant="outline" className="px-6 py-3 rounded-xl border-gray-200">
                <Star className="h-5 w-5" />
              </Button>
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
