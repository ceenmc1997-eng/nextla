import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { Ejercicio, InsertEjercicio } from "@shared/schema";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertEjercicioSchema } from "@shared/schema";
import { Plus, Search, Edit2, Trash2, Play, Clock, Target, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const ejercicioCategories = [
  { value: "pecho", label: "Pecho", icon: "💪", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
  { value: "espalda", label: "Espalda", icon: "🏋️", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  { value: "hombros", label: "Hombros", icon: "🤸", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  { value: "brazos", label: "Brazos", icon: "💪", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  { value: "piernas", label: "Piernas", icon: "🦵", color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
  { value: "core", label: "Core", icon: "🎯", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" },
  { value: "cardio", label: "Cardio", icon: "❤️", color: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200" }
];

const dificultadOptions = [
  { value: "principiante", label: "Principiante", color: "bg-green-100 text-green-800" },
  { value: "intermedio", label: "Intermedio", color: "bg-yellow-100 text-yellow-800" },
  { value: "avanzado", label: "Avanzado", color: "bg-red-100 text-red-800" }
];

export default function Exercises() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>("todos");
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Ejercicio | null>(null);

  const { data: ejercicios = [], isLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    queryFn: () => apiRequest("/api/ejercicios"),
  });

  const createMutation = useMutation({
    mutationFn: (data: InsertEjercicio) =>
      apiRequest("/api/ejercicios", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setIsCreateModalOpen(false);
      toast({ title: "Ejercicio creado exitosamente" });
    },
    onError: (error: any) => {
      toast({
        title: "Error al crear ejercicio",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: InsertEjercicio }) =>
      apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setEditingExercise(null);
      toast({ title: "Ejercicio actualizado exitosamente" });
    },
    onError: (error: any) => {
      toast({
        title: "Error al actualizar ejercicio",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio eliminado exitosamente" });
    },
    onError: (error: any) => {
      toast({
        title: "Error al eliminar ejercicio",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<InsertEjercicio>({
    resolver: zodResolver(insertEjercicioSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      parteCuerpo: "",
      dificultad: "",
      equipamiento: "",
      duracion: undefined,
      repeticiones: undefined,
      series: undefined,
      descanso: undefined,
      imagenUrl: "",
      videoUrl: "",
      calorias: undefined,
    },
  });

  const filteredEjercicios = ejercicios.filter((ejercicio: Ejercicio) => {
    const matchesCategory = selectedCategory === "todos" || ejercicio.parteCuerpo === selectedCategory;
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ejercicio.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const isTrainer = user?.rol === "entrenador";

  const onSubmit = (data: InsertEjercicio) => {
    if (editingExercise) {
      updateMutation.mutate({ id: editingExercise.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (exercise: Ejercicio) => {
    setEditingExercise(exercise);
    form.reset({
      nombre: exercise.nombre,
      descripcion: exercise.descripcion || "",
      instrucciones: exercise.instrucciones || "",
      parteCuerpo: exercise.parteCuerpo,
      dificultad: exercise.dificultad,
      equipamiento: exercise.equipamiento || "",
      duracion: exercise.duracion || undefined,
      repeticiones: exercise.repeticiones || undefined,
      series: exercise.series || undefined,
      descanso: exercise.descanso || undefined,
      imagenUrl: exercise.imagenUrl || "",
      videoUrl: exercise.videoUrl || "",
      calorias: exercise.calorias || undefined,
    });
    setIsCreateModalOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
      deleteMutation.mutate(id);
    }
  };

  const getCategoryData = (category: string) => {
    return ejercicioCategories.find(cat => cat.value === category) || 
           { label: category, icon: "🏃", color: "bg-gray-100 text-gray-800" };
  };

  const getDifficultyData = (difficulty: string) => {
    return dificultadOptions.find(diff => diff.value === difficulty) ||
           { label: difficulty, color: "bg-gray-100 text-gray-800" };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Acceso Restringido</h2>
          <p className="text-muted-foreground mb-4">Necesitas iniciar sesión para ver los ejercicios</p>
          <Button onClick={() => window.location.href = '/auth'}>
            Iniciar Sesión
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {isMobile && <MobileHeader user={user} />}
      
      <div className={cn("container mx-auto p-6", isMobile && "pb-20")}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Ejercicios</h1>
            <p className="text-muted-foreground mt-1">
              {isTrainer ? "Gestiona la biblioteca de ejercicios" : "Explora los ejercicios disponibles"}
            </p>
          </div>
          
          {isTrainer && (
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => {
                  setEditingExercise(null);
                  form.reset();
                }}>
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar Ejercicio
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
                  </DialogTitle>
                </DialogHeader>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre del Ejercicio</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej. Flexiones de pecho" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="parteCuerpo"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Parte del Cuerpo</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona categoría" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {ejercicioCategories.map((cat) => (
                                  <SelectItem key={cat.value} value={cat.value}>
                                    {cat.icon} {cat.label}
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
                      control={form.control}
                      name="descripcion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descripción</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Descripción del ejercicio"
                              className="min-h-[80px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="instrucciones"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instrucciones</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Instrucciones paso a paso"
                              className="min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="dificultad"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Dificultad</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona dificultad" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {dificultadOptions.map((diff) => (
                                  <SelectItem key={diff.value} value={diff.value}>
                                    {diff.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="equipamiento"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Equipamiento</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Tipo de equipamiento" />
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

                      <FormField
                        control={form.control}
                        name="calorias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Calorías (estimadas)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="120"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <FormField
                        control={form.control}
                        name="series"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Series</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="3"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="repeticiones"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Repeticiones</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="12"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="duracion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración (seg)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="60"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="descanso"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descanso (seg)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="30"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="imagenUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>URL de Imagen</FormLabel>
                            <FormControl>
                              <Input placeholder="https://ejemplo.com/imagen.jpg" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="videoUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>URL de Video</FormLabel>
                            <FormControl>
                              <Input placeholder="https://ejemplo.com/video.mp4" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex justify-end space-x-2 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreateModalOpen(false)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        disabled={createMutation.isPending || updateMutation.isPending}
                      >
                        {editingExercise ? "Actualizar" : "Crear"} Ejercicio
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Buscar ejercicios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
            <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
              <TabsTrigger value="todos">Todos</TabsTrigger>
              {ejercicioCategories.map((category) => (
                <TabsTrigger key={category.value} value={category.value} className="text-xs">
                  <span className="hidden sm:inline">{category.icon}</span>
                  <span className="sm:ml-1">{category.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Exercises Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEjercicios.map((ejercicio: Ejercicio) => {
              const categoryData = getCategoryData(ejercicio.parteCuerpo);
              const difficultyData = getDifficultyData(ejercicio.dificultad);
              
              return (
                <Card key={ejercicio.id} className="hover:shadow-lg transition-shadow cursor-pointer group">
                  <CardContent className="p-0">
                    {ejercicio.imagenUrl && (
                      <div className="aspect-video bg-muted rounded-t-lg overflow-hidden">
                        <img
                          src={ejercicio.imagenUrl}
                          alt={ejercicio.nombre}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                    
                    <div className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1">{ejercicio.nombre}</h3>
                          <div className="flex flex-wrap gap-2 mb-2">
                            <Badge className={categoryData.color}>
                              {categoryData.icon} {categoryData.label}
                            </Badge>
                            <Badge className={difficultyData.color}>
                              {difficultyData.label}
                            </Badge>
                          </div>
                        </div>
                        
                        {isTrainer && (
                          <div className="flex space-x-1 ml-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEdit(ejercicio);
                              }}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(ejercicio.id);
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {ejercicio.descripcion && (
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                          {ejercicio.descripcion}
                        </p>
                      )}

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center space-x-4">
                          {ejercicio.duracion && (
                            <div className="flex items-center">
                              <Clock className="w-3 h-3 mr-1" />
                              {ejercicio.duracion}s
                            </div>
                          )}
                          {ejercicio.series && ejercicio.repeticiones && (
                            <div className="flex items-center">
                              <Target className="w-3 h-3 mr-1" />
                              {ejercicio.series}x{ejercicio.repeticiones}
                            </div>
                          )}
                          {ejercicio.calorias && (
                            <div className="flex items-center">
                              <Zap className="w-3 h-3 mr-1" />
                              {ejercicio.calorias} cal
                            </div>
                          )}
                        </div>
                      </div>

                      <Button
                        size="sm"
                        className="w-full mt-3"
                        onClick={() => setSelectedExercise(ejercicio)}
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Ver Detalles
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {filteredEjercicios.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏃‍♂️</div>
            <h3 className="text-lg font-semibold mb-2">No se encontraron ejercicios</h3>
            <p className="text-muted-foreground">
              {searchTerm || selectedCategory !== "todos"
                ? "Intenta ajustar tus filtros de búsqueda"
                : "No hay ejercicios disponibles en este momento"}
            </p>
          </div>
        )}

        {/* Exercise Details Modal */}
        <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            {selectedExercise && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    {selectedExercise.nombre}
                    <Badge className={getCategoryData(selectedExercise.parteCuerpo).color}>
                      {getCategoryData(selectedExercise.parteCuerpo).icon} {getCategoryData(selectedExercise.parteCuerpo).label}
                    </Badge>
                    <Badge className={getDifficultyData(selectedExercise.dificultad).color}>
                      {getDifficultyData(selectedExercise.dificultad).label}
                    </Badge>
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                  {selectedExercise.imagenUrl && (
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                      <img
                        src={selectedExercise.imagenUrl}
                        alt={selectedExercise.nombre}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {selectedExercise.descripcion && (
                    <div>
                      <h4 className="font-semibold mb-2">Descripción</h4>
                      <p className="text-muted-foreground">{selectedExercise.descripcion}</p>
                    </div>
                  )}

                  {selectedExercise.instrucciones && (
                    <div>
                      <h4 className="font-semibold mb-2">Instrucciones</h4>
                      <p className="text-muted-foreground whitespace-pre-line">{selectedExercise.instrucciones}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {selectedExercise.series && (
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{selectedExercise.series}</div>
                        <div className="text-xs text-muted-foreground">Series</div>
                      </div>
                    )}
                    {selectedExercise.repeticiones && (
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{selectedExercise.repeticiones}</div>
                        <div className="text-xs text-muted-foreground">Repeticiones</div>
                      </div>
                    )}
                    {selectedExercise.duracion && (
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{selectedExercise.duracion}s</div>
                        <div className="text-xs text-muted-foreground">Duración</div>
                      </div>
                    )}
                    {selectedExercise.calorias && (
                      <div className="text-center p-3 bg-muted rounded-lg">
                        <div className="text-2xl font-bold">{selectedExercise.calorias}</div>
                        <div className="text-xs text-muted-foreground">Calorías</div>
                      </div>
                    )}
                  </div>

                  {selectedExercise.equipamiento && (
                    <div>
                      <h4 className="font-semibold mb-2">Equipamiento</h4>
                      <Badge variant="secondary">{selectedExercise.equipamiento}</Badge>
                    </div>
                  )}

                  {selectedExercise.videoUrl && (
                    <div>
                      <h4 className="font-semibold mb-2">Video Tutorial</h4>
                      <a
                        href={selectedExercise.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        Ver video tutorial
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {isMobile && <BottomNavigation currentPath="/exercises" />}
    </div>
  );
}