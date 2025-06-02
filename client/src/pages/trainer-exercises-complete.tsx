import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { insertEjercicioSchema, type Ejercicio, type Categoria } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Upload, 
  Image,
  Dumbbell,
  Clock,
  Target,
  Search,
  Filter
} from "lucide-react";

const ejercicioFormSchema = insertEjercicioSchema.extend({
  imagenFile: z.any().optional()
});

export default function TrainerExercisesComplete() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    parteCuerpo: "",
    dificultad: "",
    equipamiento: "",
    categoriaId: ""
  });

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: ejercicios = [], isLoading: loadingEjercicios } = useQuery<Ejercicio[]>({
    queryKey: ["/api/ejercicios"],
    enabled: !!user
  });

  const { data: categorias = [] } = useQuery<Categoria[]>({
    queryKey: ["/api/categorias"],
    enabled: !!user
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return await apiRequest("/api/ejercicios", {
        method: "POST",
        body: data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowCreateDialog(false);
      resetForm();
      toast({
        title: "Ejercicio creado",
        description: "El ejercicio se ha creado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al crear ejercicio",
        variant: "destructive"
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: { id: number; formData: FormData }) => {
      return await apiRequest(`/api/ejercicios/${data.id}`, {
        method: "PUT",
        body: data.formData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setEditingExercise(null);
      resetForm();
      toast({
        title: "Ejercicio actualizado",
        description: "El ejercicio se ha actualizado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al actualizar ejercicio",
        variant: "destructive"
      });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({
        title: "Ejercicio eliminado",
        description: "El ejercicio se ha eliminado exitosamente"
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Error al eliminar ejercicio",
        variant: "destructive"
      });
    }
  });

  // Form
  const form = useForm<z.infer<typeof ejercicioFormSchema>>({
    resolver: zodResolver(ejercicioFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      categoriaId: 0,
      parteCuerpo: "",
      dificultad: "",
      equipamiento: "",
      duracion: 0,
      repeticiones: 0,
      series: 0,
      descanso: 0,
      calorias: 0
    }
  });

  const resetForm = () => {
    form.reset();
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: z.infer<typeof ejercicioFormSchema>) => {
    const formData = new FormData();
    
    // Agregar todos los campos del ejercicio
    Object.entries(data).forEach(([key, value]) => {
      if (key !== 'imagenFile' && value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });

    // Agregar imagen si existe
    if (selectedImage) {
      formData.append('imagen', selectedImage);
    }

    if (editingExercise) {
      updateEjercicioMutation.mutate({ id: editingExercise.id, formData });
    } else {
      createEjercicioMutation.mutate(formData);
    }
  };

  const handleEdit = (ejercicio: Ejercicio) => {
    setEditingExercise(ejercicio);
    form.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      instrucciones: ejercicio.instrucciones || "",
      categoriaId: ejercicio.categoriaId,
      parteCuerpo: ejercicio.parteCuerpo,
      dificultad: ejercicio.dificultad,
      equipamiento: ejercicio.equipamiento || "",
      duracion: ejercicio.duracion || 0,
      repeticiones: ejercicio.repeticiones || 0,
      series: ejercicio.series || 0,
      descanso: ejercicio.descanso || 0,
      calorias: ejercicio.calorias || 0
    });
    if (ejercicio.imagenUrl) {
      setImagePreview(ejercicio.imagenUrl);
    }
    setShowCreateDialog(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
      deleteEjercicioMutation.mutate(id);
    }
  };

  // Filtrar ejercicios
  const filteredEjercicios = ejercicios.filter(ejercicio => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         ejercicio.descripcion?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilters = (!filters.parteCuerpo || ejercicio.parteCuerpo === filters.parteCuerpo) &&
                          (!filters.dificultad || ejercicio.dificultad === filters.dificultad) &&
                          (!filters.equipamiento || ejercicio.equipamiento === filters.equipamiento) &&
                          (!filters.categoriaId || ejercicio.categoriaId.toString() === filters.categoriaId);

    return matchesSearch && matchesFilters;
  });

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={() => setLocation("/trainer/dashboard")}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Dashboard</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Gestión de Ejercicios</h1>
            <p className="text-gray-600">Administra la biblioteca de ejercicios</p>
          </div>
        </div>

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Ejercicio
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <Tabs defaultValue="basic" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="basic">Información Básica</TabsTrigger>
                    <TabsTrigger value="details">Detalles</TabsTrigger>
                    <TabsTrigger value="media">Imagen</TabsTrigger>
                  </TabsList>

                  <TabsContent value="basic" className="space-y-4">
                    <FormField
                      control={form.control}
                      name="nombre"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre del Ejercicio</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: Press de Banca" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="descripcion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descripción</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Descripción breve del ejercicio"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="categoriaId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Categoría</FormLabel>
                          <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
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

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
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
                        control={form.control}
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
                  </TabsContent>

                  <TabsContent value="details" className="space-y-4">
                    <FormField
                      control={form.control}
                      name="instrucciones"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instrucciones</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Instrucciones detalladas de ejecución"
                              className="min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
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
                          <Select onValueChange={field.onChange} value={field.value || ""}>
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

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="series"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Series</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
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
                        name="repeticiones"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Repeticiones</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="duracion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración (segundos)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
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
                        name="descanso"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descanso (segundos)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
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
                      control={form.control}
                      name="calorias"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Calorías Aproximadas</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </TabsContent>

                  <TabsContent value="media" className="space-y-4">
                    <div className="space-y-4">
                      <Label>Imagen del Ejercicio</Label>
                      
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                        <div className="text-center">
                          {imagePreview ? (
                            <div className="space-y-4">
                              <img 
                                src={imagePreview} 
                                alt="Preview" 
                                className="mx-auto max-w-full h-48 object-cover rounded-lg"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => fileInputRef.current?.click()}
                              >
                                <Upload className="w-4 h-4 mr-2" />
                                Cambiar Imagen
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <Image className="w-12 h-12 mx-auto text-gray-400" />
                              <div>
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => fileInputRef.current?.click()}
                                >
                                  <Upload className="w-4 h-4 mr-2" />
                                  Subir Imagen
                                </Button>
                                <p className="text-sm text-gray-500 mt-2">
                                  PNG, JPG, GIF hasta 5MB
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex justify-end space-x-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowCreateDialog(false);
                      setEditingExercise(null);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                  >
                    {editingExercise ? "Actualizar" : "Crear"} Ejercicio
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters and Search */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col space-y-4 md:flex-row md:space-y-0 md:space-x-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar ejercicios..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex space-x-2">
              <Select value={filters.parteCuerpo} onValueChange={(value) => setFilters(prev => ({ ...prev, parteCuerpo: value }))}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Parte del cuerpo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas</SelectItem>
                  <SelectItem value="pecho">Pecho</SelectItem>
                  <SelectItem value="espalda">Espalda</SelectItem>
                  <SelectItem value="hombros">Hombros</SelectItem>
                  <SelectItem value="brazos">Brazos</SelectItem>
                  <SelectItem value="piernas">Piernas</SelectItem>
                  <SelectItem value="core">Core</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.dificultad} onValueChange={(value) => setFilters(prev => ({ ...prev, dificultad: value }))}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Dificultad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas</SelectItem>
                  <SelectItem value="principiante">Principiante</SelectItem>
                  <SelectItem value="intermedio">Intermedio</SelectItem>
                  <SelectItem value="avanzado">Avanzado</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={() => setFilters({ parteCuerpo: "", dificultad: "", equipamiento: "", categoriaId: "" })}
              >
                <Filter className="w-4 h-4 mr-2" />
                Limpiar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Exercises Grid */}
      {loadingEjercicios ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded mb-4"></div>
                <div className="flex space-x-2">
                  <div className="h-6 bg-gray-200 rounded flex-1"></div>
                  <div className="h-6 bg-gray-200 rounded flex-1"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-600">
              {filteredEjercicios.length} ejercicio{filteredEjercicios.length !== 1 ? 's' : ''} encontrado{filteredEjercicios.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredEjercicios.map((ejercicio) => {
              const categoria = categorias.find(c => c.id === ejercicio.categoriaId);
              
              return (
                <Card key={ejercicio.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  {ejercicio.imagenUrl && (
                    <div className="h-48 overflow-hidden">
                      <img 
                        src={ejercicio.imagenUrl} 
                        alt={ejercicio.nombre}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                  )}
                  
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold line-clamp-2">{ejercicio.nombre}</h3>
                      <div className="flex space-x-1 ml-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(ejercicio)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(ejercicio.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {ejercicio.descripcion && (
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                        {ejercicio.descripcion}
                      </p>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        {categoria && (
                          <Badge variant="secondary" className="text-xs">
                            {categoria.icono} {categoria.nombre}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          {ejercicio.parteCuerpo}
                        </Badge>
                      </div>

                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        {ejercicio.series && ejercicio.repeticiones && (
                          <div className="flex items-center">
                            <Target className="w-3 h-3 mr-1" />
                            {ejercicio.series}x{ejercicio.repeticiones}
                          </div>
                        )}
                        {ejercicio.duracion && (
                          <div className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {ejercicio.duracion}s
                          </div>
                        )}
                      </div>

                      <Badge 
                        variant={
                          ejercicio.dificultad === "principiante" ? "default" :
                          ejercicio.dificultad === "intermedio" ? "secondary" : 
                          "destructive"
                        }
                        className="text-xs"
                      >
                        {ejercicio.dificultad}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {filteredEjercicios.length === 0 && (
            <Card className="p-12 text-center">
              <Dumbbell className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No se encontraron ejercicios
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery || Object.values(filters).some(f => f) 
                  ? "Intenta ajustar tus filtros de búsqueda"
                  : "Comienza creando tu primer ejercicio"
                }
              </p>
              {!searchQuery && !Object.values(filters).some(f => f) && (
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Primer Ejercicio
                </Button>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}