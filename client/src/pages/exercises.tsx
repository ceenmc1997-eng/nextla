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
  Filter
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
  imagenUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  calorias: z.number().optional()
});

export default function ExercisesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();
  
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<Ejercicio | null>(null);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Categoria | null>(null);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: categorias = [], isLoading: loadingCategorias } = useQuery<Categoria[]>({
    queryKey: ["/api/categorias"],
  });

  const { data: ejercicios = [], isLoading: loadingEjercicios } = useQuery<Ejercicio[]>({
    queryKey: ["/api/ejercicios"],
  });

  // Mutations for categories
  const createCategoriaMutation = useMutation({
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
      setShowCategoryForm(false);
      toast({ title: "Categoría creada exitosamente" });
    },
  });

  const updateCategoriaMutation = useMutation({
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
      setEditingCategory(null);
      setShowCategoryForm(false);
      toast({ title: "Categoría actualizada exitosamente" });
    },
  });

  const deleteCategoriaMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/categorias/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Error al eliminar categoría");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      toast({ title: "Categoría eliminada exitosamente" });
    },
  });

  // Mutations for exercises
  const createEjercicioMutation = useMutation({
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
      setShowExerciseForm(false);
      toast({ title: "Ejercicio creado exitosamente" });
    },
  });

  const updateEjercicioMutation = useMutation({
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
      setEditingExercise(null);
      setShowExerciseForm(false);
      toast({ title: "Ejercicio actualizado exitosamente" });
    },
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Error al eliminar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio eliminado exitosamente" });
    },
  });

  // Form handlers
  const categoryForm = useForm<z.infer<typeof categoriaFormSchema>>({
    resolver: zodResolver(categoriaFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      icono: "💪",
      imagenUrl: "",
      color: "bg-indigo-100 text-indigo-800"
    }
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
      imagenUrl: "",
      videoUrl: "",
      calorias: 0
    }
  });

  // Filter exercises by category and search
  const filteredEjercicios = ejercicios.filter((ejercicio) => {
    const matchesCategory = selectedCategory ? ejercicio.categoriaId === selectedCategory : true;
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ejercicio.descripcion && ejercicio.descripcion.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleCategorySubmit = (data: z.infer<typeof categoriaFormSchema>) => {
    if (editingCategory) {
      updateCategoriaMutation.mutate({ id: editingCategory.id, data });
    } else {
      createCategoriaMutation.mutate(data);
    }
  };

  const handleExerciseSubmit = (data: z.infer<typeof ejercicioFormSchema>) => {
    if (editingExercise) {
      updateEjercicioMutation.mutate({ id: editingExercise.id, data });
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  const getDifficultyColor = (dificultad: string) => {
    switch (dificultad) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const currentPath = location;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <MobileHeader user={user} />
      
      <main className="pb-20 pt-16">
        <div className="px-4 py-6">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Ejercicios
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {selectedCategory ? "Ejercicios por categoría" : "Explora todos los ejercicios disponibles"}
              </p>
            </div>
            
            {user.rol === "entrenador" && (
              <div className="flex space-x-2">
                <Button
                  onClick={() => {
                    setEditingCategory(null);
                    categoryForm.reset();
                    setShowCategoryForm(true);
                  }}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Categoría
                </Button>
                <Button
                  onClick={() => {
                    setEditingExercise(null);
                    exerciseForm.reset();
                    setShowExerciseForm(true);
                  }}
                  size="sm"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Ejercicio
                </Button>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Buscar ejercicios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Categories Section */}
          {!selectedCategory && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Categorías de Ejercicio
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedCategory(null)}
                >
                  Ver todos
                </Button>
              </div>
              
              {loadingCategorias ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="bg-gray-200 dark:bg-gray-700 rounded-2xl h-32"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {categorias.map((categoria) => (
                    <Card
                      key={categoria.id}
                      className="cursor-pointer hover:shadow-lg transition-all duration-200 border-0 rounded-2xl overflow-hidden"
                      onClick={() => setSelectedCategory(categoria.id)}
                    >
                      <div className="relative h-32 bg-gradient-to-br from-indigo-500 to-purple-600">
                        {categoria.imagenUrl ? (
                          <img
                            src={categoria.imagenUrl}
                            alt={categoria.nombre}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <span className="text-4xl">{categoria.icono}</span>
                          </div>
                        )}
                        
                        {user.rol === "entrenador" && (
                          <div className="absolute top-2 right-2 flex space-x-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="w-8 h-8 p-0 bg-white bg-opacity-20 hover:bg-opacity-30"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingCategory(categoria);
                                categoryForm.reset({
                                  nombre: categoria.nombre,
                                  descripcion: categoria.descripcion || "",
                                  icono: categoria.icono,
                                  imagenUrl: categoria.imagenUrl || "",
                                  color: categoria.color
                                });
                                setShowCategoryForm(true);
                              }}
                            >
                              <Edit className="w-3 h-3 text-white" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="w-8 h-8 p-0 bg-white bg-opacity-20 hover:bg-opacity-30"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm("¿Estás seguro de eliminar esta categoría?")) {
                                  deleteCategoriaMutation.mutate(categoria.id);
                                }
                              }}
                            >
                              <Trash2 className="w-3 h-3 text-white" />
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                          {categoria.nombre}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {ejercicios.filter(e => e.categoriaId === categoria.id).length} ejercicios
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Back to Categories Button */}
          {selectedCategory && (
            <div className="mb-6">
              <Button
                variant="ghost"
                onClick={() => setSelectedCategory(null)}
                className="mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver a categorías
              </Button>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {categorias.find(c => c.id === selectedCategory)?.nombre} - Ejercicios
              </h2>
            </div>
          )}

          {/* Exercises Grid */}
          {loadingEjercicios ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <div className="h-48 bg-gray-200 dark:bg-gray-700 rounded-t-lg"></div>
                  <CardHeader>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEjercicios.map((ejercicio) => (
                <Card 
                  key={ejercicio.id} 
                  className="overflow-hidden hover:shadow-lg transition-all duration-200 cursor-pointer"
                  onClick={() => setSelectedExercise(ejercicio)}
                >
                  <div className="relative h-48 bg-gray-100 dark:bg-gray-800">
                    {ejercicio.imagenUrl ? (
                      <img
                        src={ejercicio.imagenUrl}
                        alt={ejercicio.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Dumbbell className="w-12 h-12 text-gray-400" />
                      </div>
                    )}
                    
                    {user.rol === "entrenador" && (
                      <div className="absolute top-2 right-2 flex space-x-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-8 h-8 p-0 bg-white bg-opacity-80 hover:bg-opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingExercise(ejercicio);
                            exerciseForm.reset({
                              nombre: ejercicio.nombre,
                              descripcion: ejercicio.descripcion || "",
                              instrucciones: ejercicio.instrucciones || "",
                              categoriaId: ejercicio.categoriaId,
                              parteCuerpo: ejercicio.parteCuerpo,
                              dificultad: ejercicio.dificultad as "principiante" | "intermedio" | "avanzado",
                              equipamiento: ejercicio.equipamiento || "",
                              duracion: ejercicio.duracion || 0,
                              repeticiones: ejercicio.repeticiones || 0,
                              series: ejercicio.series || 0,
                              descanso: ejercicio.descanso || 0,
                              imagenUrl: ejercicio.imagenUrl || "",
                              videoUrl: ejercicio.videoUrl || "",
                              calorias: ejercicio.calorias || 0
                            });
                            setShowExerciseForm(true);
                          }}
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="w-8 h-8 p-0 bg-white bg-opacity-80 hover:bg-opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm("¿Estás seguro de eliminar este ejercicio?")) {
                              deleteEjercicioMutation.mutate(ejercicio.id);
                            }
                          }}
                        >
                          <Trash2 className="w-3 h-3 text-red-600" />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg text-gray-900 dark:text-white">
                        {ejercicio.nombre}
                      </CardTitle>
                      <Badge className={getDifficultyColor(ejercicio.dificultad)}>
                        {ejercicio.dificultad}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                      {ejercicio.duracion && (
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {Math.floor(ejercicio.duracion / 60)}min
                        </div>
                      )}
                      {ejercicio.repeticiones && (
                        <div className="flex items-center">
                          <Target className="w-4 h-4 mr-1" />
                          {ejercicio.repeticiones} reps
                        </div>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {ejercicio.descripcion}
                    </p>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}

          {filteredEjercicios.length === 0 && !loadingEjercicios && (
            <div className="text-center py-12">
              <Dumbbell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No se encontraron ejercicios
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                {selectedCategory 
                  ? "No hay ejercicios en esta categoría"
                  : "Intenta con otros términos de búsqueda"
                }
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Exercise Detail Modal */}
      <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedExercise && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  {selectedExercise.nombre}
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6">
                {selectedExercise.imagenUrl && (
                  <div className="w-full h-64 rounded-lg overflow-hidden">
                    <img
                      src={selectedExercise.imagenUrl}
                      alt={selectedExercise.nombre}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                
                <div className="flex flex-wrap gap-2">
                  <Badge className={getDifficultyColor(selectedExercise.dificultad)}>
                    {selectedExercise.dificultad}
                  </Badge>
                  <Badge variant="outline">
                    {selectedExercise.parteCuerpo}
                  </Badge>
                  {selectedExercise.equipamiento && (
                    <Badge variant="outline">
                      {selectedExercise.equipamiento}
                    </Badge>
                  )}
                </div>
                
                {selectedExercise.descripcion && (
                  <div>
                    <h4 className="font-semibold mb-2">Descripción</h4>
                    <p className="text-gray-600 dark:text-gray-400">
                      {selectedExercise.descripcion}
                    </p>
                  </div>
                )}
                
                {selectedExercise.instrucciones && (
                  <div>
                    <h4 className="font-semibold mb-2">Instrucciones</h4>
                    <p className="text-gray-600 dark:text-gray-400 whitespace-pre-line">
                      {selectedExercise.instrucciones}
                    </p>
                  </div>
                )}
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {selectedExercise.series && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {selectedExercise.series}
                      </div>
                      <div className="text-sm text-gray-500">Series</div>
                    </div>
                  )}
                  {selectedExercise.repeticiones && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {selectedExercise.repeticiones}
                      </div>
                      <div className="text-sm text-gray-500">Repeticiones</div>
                    </div>
                  )}
                  {selectedExercise.duracion && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {Math.floor(selectedExercise.duracion / 60)}
                      </div>
                      <div className="text-sm text-gray-500">Minutos</div>
                    </div>
                  )}
                  {selectedExercise.calorias && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-indigo-600">
                        {selectedExercise.calorias}
                      </div>
                      <div className="text-sm text-gray-500">Calorías</div>
                    </div>
                  )}
                </div>
                
                {selectedExercise.videoUrl && (
                  <div>
                    <h4 className="font-semibold mb-2">Video</h4>
                    <Button
                      onClick={() => window.open(selectedExercise.videoUrl, '_blank')}
                      className="w-full"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Ver video del ejercicio
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Category Form Modal */}
      <Dialog open={showCategoryForm} onOpenChange={setShowCategoryForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Editar Categoría" : "Nueva Categoría"}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...categoryForm}>
            <form onSubmit={categoryForm.handleSubmit(handleCategorySubmit)} className="space-y-4">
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
                      <Textarea placeholder="Descripción opcional" {...field} />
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
                    <FormLabel>URL de Imagen</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCategoryForm(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createCategoriaMutation.isPending || updateCategoriaMutation.isPending}
                  className="flex-1"
                >
                  {editingCategory ? "Actualizar" : "Crear"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Exercise Form Modal */}
      <Dialog open={showExerciseForm} onOpenChange={setShowExerciseForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingExercise ? "Editar Ejercicio" : "Nuevo Ejercicio"}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...exerciseForm}>
            <form onSubmit={exerciseForm.handleSubmit(handleExerciseSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona una categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categorias.map((categoria) => (
                            <SelectItem key={categoria.id} value={categoria.id.toString()}>
                              {categoria.icono} {categoria.nombre}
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
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="parteCuerpo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parte del Cuerpo</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pecho">Pecho</SelectItem>
                          <SelectItem value="espalda">Espalda</SelectItem>
                          <SelectItem value="hombros">Hombros</SelectItem>
                          <SelectItem value="brazos">Brazos</SelectItem>
                          <SelectItem value="piernas">Piernas</SelectItem>
                          <SelectItem value="core">Core</SelectItem>
                          <SelectItem value="cardio">Cardio</SelectItem>
                        </SelectContent>
                      </Select>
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
                            <SelectValue placeholder="Selecciona" />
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
                control={exerciseForm.control}
                name="equipamiento"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Equipamiento</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="casa">Casa</SelectItem>
                        <SelectItem value="gimnasio">Gimnasio</SelectItem>
                        <SelectItem value="ambos">Ambos</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="series"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Series</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="3" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                        <Input type="number" placeholder="12" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                      <FormLabel>Duración (seg)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="60" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                        <Input type="number" placeholder="30" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={exerciseForm.control}
                  name="imagenUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL de Imagen</FormLabel>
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
                      <FormLabel>URL de Video</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={exerciseForm.control}
                name="calorias"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Calorías estimadas</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="50" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowExerciseForm(false)}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                  className="flex-1"
                >
                  {editingExercise ? "Actualizar" : "Crear"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}