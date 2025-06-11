import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Dumbbell, Plus, Search, Filter, Edit, Trash2, Eye, Clock, Users, Target } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Ejercicio, Categoria } from "@shared/schema";

const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  instrucciones: z.string().optional(),
  categoriaId: z.number().min(1, "Selecciona una categoría"),
  parteCuerpo: z.enum(["pecho", "espalda", "hombros", "brazos", "piernas", "core", "cardio"]),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  equipamiento: z.enum(["casa", "gimnasio", "ambos"]).optional(),
  duracion: z.number().min(1).optional(),
  repeticiones: z.number().min(1).optional(),
  series: z.number().min(1).optional(),
  descanso: z.number().min(0).optional(),
  calorias: z.number().min(0).optional(),
  imagenUrl: z.string().url().optional().or(z.literal("")),
  videoUrl: z.string().url().optional().or(z.literal(""))
});

type EjercicioForm = z.infer<typeof ejercicioSchema>;

const PARTES_CUERPO = [
  { value: "pecho", label: "Pecho", color: "bg-red-100 text-red-800" },
  { value: "espalda", label: "Espalda", color: "bg-blue-100 text-blue-800" },
  { value: "hombros", label: "Hombros", color: "bg-yellow-100 text-yellow-800" },
  { value: "brazos", label: "Brazos", color: "bg-green-100 text-green-800" },
  { value: "piernas", label: "Piernas", color: "bg-purple-100 text-purple-800" },
  { value: "core", label: "Core", color: "bg-orange-100 text-orange-800" },
  { value: "cardio", label: "Cardio", color: "bg-pink-100 text-pink-800" }
];

const DIFICULTADES = [
  { value: "principiante", label: "Principiante", color: "bg-green-100 text-green-800" },
  { value: "intermedio", label: "Intermedio", color: "bg-yellow-100 text-yellow-800" },
  { value: "avanzado", label: "Avanzado", color: "bg-red-100 text-red-800" }
];

export default function TrainerExercises() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedExercise, setSelectedExercise] = useState<Ejercicio | null>(null);
  const [editingExercise, setEditingExercise] = useState<Ejercicio | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedParteCuerpo, setSelectedParteCuerpo] = useState<string>("all");
  const [selectedDificultad, setSelectedDificultad] = useState<string>("all");

  const form = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      categoriaId: 0,
      parteCuerpo: "pecho",
      dificultad: "principiante",
      equipamiento: "ambos",
      duracion: 30,
      repeticiones: 10,
      series: 3,
      descanso: 60,
      calorias: 50,
      imagenUrl: "",
      videoUrl: ""
    }
  });

  // Queries
  const { data: ejercicios = [], isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    queryFn: () => apiRequest("/api/ejercicios")
  });

  const { data: categorias = [] } = useQuery({
    queryKey: ["/api/categorias"],
    queryFn: () => apiRequest("/api/categorias")
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: (data: EjercicioForm) => apiRequest("/api/ejercicios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowCreateDialog(false);
      form.reset();
      toast({ title: "Ejercicio creado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al crear ejercicio", variant: "destructive" });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: EjercicioForm }) => 
      apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setEditingExercise(null);
      setShowCreateDialog(false);
      form.reset();
      toast({ title: "Ejercicio actualizado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al actualizar ejercicio", variant: "destructive" });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/ejercicios/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowDeleteDialog(false);
      setSelectedExercise(null);
      toast({ title: "Ejercicio eliminado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar ejercicio", variant: "destructive" });
    }
  });

  // Filtrar ejercicios
  const filteredEjercicios = ejercicios.filter((ejercicio: Ejercicio) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ejercicio.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "all" || ejercicio.categoriaId.toString() === selectedCategory;
    const matchesParteCuerpo = selectedParteCuerpo === "all" || ejercicio.parteCuerpo === selectedParteCuerpo;
    const matchesDificultad = selectedDificultad === "all" || ejercicio.dificultad === selectedDificultad;
    
    return matchesSearch && matchesCategory && matchesParteCuerpo && matchesDificultad;
  });

  const handleCreateOrUpdate = (data: EjercicioForm) => {
    if (editingExercise) {
      updateEjercicioMutation.mutate({ id: editingExercise.id, data });
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  const handleEdit = (ejercicio: Ejercicio) => {
    setEditingExercise(ejercicio);
    form.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      instrucciones: ejercicio.instrucciones || "",
      categoriaId: ejercicio.categoriaId,
      parteCuerpo: ejercicio.parteCuerpo as any,
      dificultad: ejercicio.dificultad as any,
      equipamiento: ejercicio.equipamiento as any || "ambos",
      duracion: ejercicio.duracion || 30,
      repeticiones: ejercicio.repeticiones || 10,
      series: ejercicio.series || 3,
      descanso: ejercicio.descanso || 60,
      calorias: ejercicio.calorias || 50,
      imagenUrl: ejercicio.imagenUrl || "",
      videoUrl: ejercicio.videoUrl || ""
    });
    setShowCreateDialog(true);
  };

  const handleDelete = (ejercicio: Ejercicio) => {
    setSelectedExercise(ejercicio);
    setShowDeleteDialog(true);
  };

  const getParteCuerpoColor = (parteCuerpo: string) => {
    return PARTES_CUERPO.find(p => p.value === parteCuerpo)?.color || "bg-gray-100 text-gray-800";
  };

  const getDificultadColor = (dificultad: string) => {
    return DIFICULTADES.find(d => d.value === dificultad)?.color || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Biblioteca de Ejercicios</h1>
          <p className="text-muted-foreground">Gestiona tu biblioteca de ejercicios</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingExercise(null);
              form.reset();
            }}>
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
              <form onSubmit={form.handleSubmit(handleCreateOrUpdate)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del ejercicio</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Press de banca" {...field} />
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
                              <SelectValue placeholder="Selecciona categoría" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categorias.map((categoria: Categoria) => (
                              <SelectItem key={categoria.id} value={categoria.id.toString()}>
                                {categoria.nombre}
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
                          placeholder="Descripción breve del ejercicio"
                          className="resize-none"
                          rows={2}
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
                          placeholder="Instrucciones detalladas para realizar el ejercicio"
                          className="resize-none"
                          rows={3}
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
                    name="parteCuerpo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Parte del cuerpo</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {PARTES_CUERPO.map((parte) => (
                              <SelectItem key={parte.value} value={parte.value}>
                                {parte.label}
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
                    name="dificultad"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dificultad</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {DIFICULTADES.map((dificultad) => (
                              <SelectItem key={dificultad.value} value={dificultad.value}>
                                {dificultad.label}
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
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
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
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <FormField
                    control={form.control}
                    name="series"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Series</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1"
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
                            min="1"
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
                    name="duracion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duración (seg)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1"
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
                        <FormLabel>Descanso (seg)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0"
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
                    name="calorias"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Calorías</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                        <FormLabel>URL de imagen (opcional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} />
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
                        <FormLabel>URL de video (opcional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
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

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Buscar ejercicios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Todas las categorías" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categorias.map((categoria: Categoria) => (
                  <SelectItem key={categoria.id} value={categoria.id.toString()}>
                    {categoria.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedParteCuerpo} onValueChange={setSelectedParteCuerpo}>
              <SelectTrigger>
                <SelectValue placeholder="Parte del cuerpo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las partes</SelectItem>
                {PARTES_CUERPO.map((parte) => (
                  <SelectItem key={parte.value} value={parte.value}>
                    {parte.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedDificultad} onValueChange={setSelectedDificultad}>
              <SelectTrigger>
                <SelectValue placeholder="Dificultad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las dificultades</SelectItem>
                {DIFICULTADES.map((dificultad) => (
                  <SelectItem key={dificultad.value} value={dificultad.value}>
                    {dificultad.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de ejercicios */}
      {ejerciciosLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded mb-2"></div>
                <div className="flex gap-2 mb-2">
                  <div className="h-6 w-16 bg-gray-200 rounded"></div>
                  <div className="h-6 w-20 bg-gray-200 rounded"></div>
                </div>
                <div className="h-8 w-full bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredEjercicios.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Dumbbell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No se encontraron ejercicios</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchTerm || selectedCategory !== "all" || selectedParteCuerpo !== "all" || selectedDificultad !== "all"
                ? "Intenta ajustar los filtros de búsqueda"
                : "Comienza creando tu primer ejercicio"}
            </p>
            {!(searchTerm || selectedCategory !== "all" || selectedParteCuerpo !== "all" || selectedDificultad !== "all") && (
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Crear primer ejercicio
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEjercicios.map((ejercicio: Ejercicio) => (
            <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-foreground line-clamp-1">{ejercicio.nombre}</h3>
                  <div className="flex gap-1 ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelectedExercise(ejercicio);
                        setShowDetailsDialog(true);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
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
                      onClick={() => handleDelete(ejercicio)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {ejercicio.descripcion && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {ejercicio.descripcion}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge className={getParteCuerpoColor(ejercicio.parteCuerpo)}>
                    {PARTES_CUERPO.find(p => p.value === ejercicio.parteCuerpo)?.label}
                  </Badge>
                  <Badge className={getDificultadColor(ejercicio.dificultad)}>
                    {DIFICULTADES.find(d => d.value === ejercicio.dificultad)?.label}
                  </Badge>
                  {ejercicio.equipamiento && (
                    <Badge variant="outline">
                      {ejercicio.equipamiento === "casa" ? "Casa" : ejercicio.equipamiento === "gimnasio" ? "Gimnasio" : "Ambos"}
                    </Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  {ejercicio.series && ejercicio.repeticiones && (
                    <div className="flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      {ejercicio.series}x{ejercicio.repeticiones}
                    </div>
                  )}
                  {ejercicio.duracion && (
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {ejercicio.duracion}s
                    </div>
                  )}
                  {ejercicio.calorias && (
                    <div className="flex items-center gap-1">
                      🔥 {ejercicio.calorias} cal
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog de detalles */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedExercise && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedExercise.nombre}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                {selectedExercise.imagenUrl && (
                  <img 
                    src={selectedExercise.imagenUrl} 
                    alt={selectedExercise.nombre}
                    className="w-full h-48 object-cover rounded-lg"
                  />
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
                    <p className="text-muted-foreground whitespace-pre-wrap">{selectedExercise.instrucciones}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Detalles</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Parte del cuerpo:</span>
                        <Badge className={getParteCuerpoColor(selectedExercise.parteCuerpo)}>
                          {PARTES_CUERPO.find(p => p.value === selectedExercise.parteCuerpo)?.label}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Dificultad:</span>
                        <Badge className={getDificultadColor(selectedExercise.dificultad)}>
                          {DIFICULTADES.find(d => d.value === selectedExercise.dificultad)?.label}
                        </Badge>
                      </div>
                      {selectedExercise.equipamiento && (
                        <div className="flex justify-between">
                          <span>Equipamiento:</span>
                          <Badge variant="outline">
                            {selectedExercise.equipamiento === "casa" ? "Casa" : 
                             selectedExercise.equipamiento === "gimnasio" ? "Gimnasio" : "Ambos"}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold mb-2">Parámetros</h4>
                    <div className="space-y-2 text-sm">
                      {selectedExercise.series && (
                        <div className="flex justify-between">
                          <span>Series:</span>
                          <span>{selectedExercise.series}</span>
                        </div>
                      )}
                      {selectedExercise.repeticiones && (
                        <div className="flex justify-between">
                          <span>Repeticiones:</span>
                          <span>{selectedExercise.repeticiones}</span>
                        </div>
                      )}
                      {selectedExercise.duracion && (
                        <div className="flex justify-between">
                          <span>Duración:</span>
                          <span>{selectedExercise.duracion}s</span>
                        </div>
                      )}
                      {selectedExercise.descanso && (
                        <div className="flex justify-between">
                          <span>Descanso:</span>
                          <span>{selectedExercise.descanso}s</span>
                        </div>
                      )}
                      {selectedExercise.calorias && (
                        <div className="flex justify-between">
                          <span>Calorías:</span>
                          <span>{selectedExercise.calorias} cal</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {selectedExercise.videoUrl && (
                  <div>
                    <h4 className="font-semibold mb-2">Video tutorial</h4>
                    <a 
                      href={selectedExercise.videoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Ver video en nueva pestaña
                    </a>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmación de eliminación */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
          </DialogHeader>
          
          <p className="text-muted-foreground">
            ¿Estás seguro de que quieres eliminar el ejercicio "{selectedExercise?.nombre}"? 
            Esta acción no se puede deshacer.
          </p>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => selectedExercise && deleteEjercicioMutation.mutate(selectedExercise.id)}
              disabled={deleteEjercicioMutation.isPending}
            >
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}