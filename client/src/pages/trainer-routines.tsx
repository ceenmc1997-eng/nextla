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
import { 
  Dumbbell, Plus, Search, Edit, Trash2, Eye, Clock, Users, Target, 
  ArrowUp, ArrowDown, X, PlayCircle, StopCircle 
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Rutina, Ejercicio, User } from "@shared/schema";

const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(5).max(300),
  imagenUrl: z.string().url().optional().or(z.literal("")),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(z.object({
    ejercicioId: z.number(),
    orden: z.number(),
    series: z.number().min(1),
    repeticiones: z.number().min(1),
    duracion: z.number().min(1),
    descanso: z.number().min(0)
  })).min(1, "Debe incluir al menos un ejercicio")
});

type RutinaForm = z.infer<typeof rutinaSchema>;

interface EjercicioEnRutina {
  ejercicioId: number;
  orden: number;
  series: number;
  repeticiones: number;
  duracion: number;
  descanso: number;
  ejercicio?: Ejercicio;
}

const DIFICULTADES = [
  { value: "principiante", label: "Principiante", color: "bg-green-100 text-green-800" },
  { value: "intermedio", label: "Intermedio", color: "bg-yellow-100 text-yellow-800" },
  { value: "avanzado", label: "Avanzado", color: "bg-red-100 text-red-800" }
];

export default function TrainerRoutines() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedRoutine, setSelectedRoutine] = useState<Rutina | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Rutina | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDificultad, setSelectedDificultad] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<number | null>(null);
  
  // Estados para el builder de rutinas
  const [ejerciciosEnRutina, setEjerciciosEnRutina] = useState<EjercicioEnRutina[]>([]);
  const [selectedEjercicio, setSelectedEjercicio] = useState<number | null>(null);

  const form = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "principiante",
      tiempoEstimado: 60,
      imagenUrl: "",
      esPublica: false,
      ejercicios: []
    }
  });

  // Queries
  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    queryFn: () => apiRequest("/api/rutinas")
  });

  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
    queryFn: () => apiRequest("/api/ejercicios")
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
    enabled: showAssignDialog
  });

  // Mutations
  const createRutinaMutation = useMutation({
    mutationFn: (data: RutinaForm) => apiRequest("/api/rutinas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowCreateDialog(false);
      setEjerciciosEnRutina([]);
      form.reset();
      toast({ title: "Rutina creada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al crear rutina", variant: "destructive" });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: RutinaForm }) => 
      apiRequest(`/api/rutinas/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setEditingRoutine(null);
      setShowCreateDialog(false);
      setEjerciciosEnRutina([]);
      form.reset();
      toast({ title: "Rutina actualizada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al actualizar rutina", variant: "destructive" });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/rutinas/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowDeleteDialog(false);
      setSelectedRoutine(null);
      toast({ title: "Rutina eliminada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar rutina", variant: "destructive" });
    }
  });

  const assignRutinaMutation = useMutation({
    mutationFn: (data: { usuarioId: number; rutinaId: number; fechaInicio?: string; fechaFin?: string }) => 
      apiRequest("/api/rutinas/asignar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }),
    onSuccess: () => {
      setShowAssignDialog(false);
      setSelectedUser(null);
      toast({ title: "Rutina asignada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al asignar rutina", variant: "destructive" });
    }
  });

  // Filtrar rutinas
  const filteredRutinas = rutinas.filter((rutina: Rutina) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDificultad = selectedDificultad === "all" || rutina.dificultad === selectedDificultad;
    
    return matchesSearch && matchesDificultad;
  });

  const handleCreateOrUpdate = (data: RutinaForm) => {
    const rutinaData = {
      ...data,
      ejercicios: ejerciciosEnRutina
    };

    if (editingRoutine) {
      updateRutinaMutation.mutate({ id: editingRoutine.id, data: rutinaData });
    } else {
      createRutinaMutation.mutate(rutinaData);
    }
  };

  const handleEdit = (rutina: Rutina) => {
    setEditingRoutine(rutina);
    form.reset({
      nombre: rutina.nombre,
      descripcion: rutina.descripcion || "",
      dificultad: rutina.dificultad as any,
      tiempoEstimado: rutina.tiempoEstimado || 60,
      imagenUrl: rutina.imagenUrl || "",
      esPublica: rutina.esPublica || false,
      ejercicios: rutina.ejercicios || []
    });
    
    // Cargar ejercicios de la rutina
    if (rutina.ejercicios && Array.isArray(rutina.ejercicios)) {
      setEjerciciosEnRutina(rutina.ejercicios);
    }
    
    setShowCreateDialog(true);
  };

  const handleDelete = (rutina: Rutina) => {
    setSelectedRoutine(rutina);
    setShowDeleteDialog(true);
  };

  const handleAssign = (rutina: Rutina) => {
    setSelectedRoutine(rutina);
    setShowAssignDialog(true);
  };

  const addEjercicioToRutina = () => {
    if (!selectedEjercicio) return;

    const nuevoEjercicio: EjercicioEnRutina = {
      ejercicioId: selectedEjercicio,
      orden: ejerciciosEnRutina.length + 1,
      series: 3,
      repeticiones: 10,
      duracion: 30,
      descanso: 60
    };

    setEjerciciosEnRutina([...ejerciciosEnRutina, nuevoEjercicio]);
    setSelectedEjercicio(null);
  };

  const removeEjercicioFromRutina = (index: number) => {
    const nuevosEjercicios = ejerciciosEnRutina.filter((_, i) => i !== index);
    // Reordenar
    const ejerciciosReordenados = nuevosEjercicios.map((ej, i) => ({
      ...ej,
      orden: i + 1
    }));
    setEjerciciosEnRutina(ejerciciosReordenados);
  };

  const moveEjercicio = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= ejerciciosEnRutina.length) return;

    const nuevosEjercicios = [...ejerciciosEnRutina];
    [nuevosEjercicios[index], nuevosEjercicios[newIndex]] = [nuevosEjercicios[newIndex], nuevosEjercicios[index]];
    
    // Reordenar números
    const ejerciciosReordenados = nuevosEjercicios.map((ej, i) => ({
      ...ej,
      orden: i + 1
    }));
    
    setEjerciciosEnRutina(ejerciciosReordenados);
  };

  const updateEjercicioParams = (index: number, field: string, value: number) => {
    const nuevosEjercicios = [...ejerciciosEnRutina];
    nuevosEjercicios[index] = {
      ...nuevosEjercicios[index],
      [field]: value
    };
    setEjerciciosEnRutina(nuevosEjercicios);
  };

  const getEjercicioNombre = (ejercicioId: number) => {
    const ejercicio = ejercicios.find((ej: Ejercicio) => ej.id === ejercicioId);
    return ejercicio?.nombre || "Ejercicio no encontrado";
  };

  const getDificultadColor = (dificultad: string) => {
    return DIFICULTADES.find(d => d.value === dificultad)?.color || "bg-gray-100 text-gray-800";
  };

  const calculateTotalTime = () => {
    return ejerciciosEnRutina.reduce((total, ej) => {
      return total + (ej.duracion * ej.series) + (ej.descanso * (ej.series - 1));
    }, 0);
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gestión de Rutinas</h1>
          <p className="text-muted-foreground">Crea y gestiona rutinas de entrenamiento</p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingRoutine(null);
              setEjerciciosEnRutina([]);
              form.reset();
            }}>
              <Plus className="w-4 h-4 mr-2" />
              Nueva Rutina
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRoutine ? "Editar Rutina" : "Crear Nueva Rutina"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreateOrUpdate)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de la rutina</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Rutina de fuerza" {...field} />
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
                </div>

                <FormField
                  control={form.control}
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Descripción de la rutina"
                          className="resize-none"
                          rows={2}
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
                    name="tiempoEstimado"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tiempo estimado (minutos)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="5"
                            max="300"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 60)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                    name="esPublica"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel>Rutina pública</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Visible para otros entrenadores
                          </div>
                        </div>
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="h-4 w-4"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                {/* Constructor de rutina */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Ejercicios de la rutina</h3>
                  
                  {/* Agregar ejercicio */}
                  <div className="flex gap-2">
                    <Select value={selectedEjercicio?.toString() || ""} onValueChange={(value) => setSelectedEjercicio(parseInt(value))}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Selecciona un ejercicio" />
                      </SelectTrigger>
                      <SelectContent>
                        {ejercicios.map((ejercicio: Ejercicio) => (
                          <SelectItem key={ejercicio.id} value={ejercicio.id.toString()}>
                            {ejercicio.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button type="button" onClick={addEjercicioToRutina} disabled={!selectedEjercicio}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Lista de ejercicios */}
                  {ejerciciosEnRutina.length > 0 && (
                    <div className="space-y-2">
                      {ejerciciosEnRutina.map((ejEnRutina, index) => (
                        <Card key={index} className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{getEjercicioNombre(ejEnRutina.ejercicioId)}</h4>
                            <div className="flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => moveEjercicio(index, 'up')}
                                disabled={index === 0}
                              >
                                <ArrowUp className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => moveEjercicio(index, 'down')}
                                disabled={index === ejerciciosEnRutina.length - 1}
                              >
                                <ArrowDown className="w-4 h-4" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => removeEjercicioFromRutina(index)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-4 gap-2">
                            <div>
                              <label className="text-xs text-muted-foreground">Series</label>
                              <Input
                                type="number"
                                min="1"
                                value={ejEnRutina.series}
                                onChange={(e) => updateEjercicioParams(index, 'series', parseInt(e.target.value) || 1)}
                                className="h-8"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Repeticiones</label>
                              <Input
                                type="number"
                                min="1"
                                value={ejEnRutina.repeticiones}
                                onChange={(e) => updateEjercicioParams(index, 'repeticiones', parseInt(e.target.value) || 1)}
                                className="h-8"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Duración (seg)</label>
                              <Input
                                type="number"
                                min="1"
                                value={ejEnRutina.duracion}
                                onChange={(e) => updateEjercicioParams(index, 'duracion', parseInt(e.target.value) || 1)}
                                className="h-8"
                              />
                            </div>
                            <div>
                              <label className="text-xs text-muted-foreground">Descanso (seg)</label>
                              <Input
                                type="number"
                                min="0"
                                value={ejEnRutina.descanso}
                                onChange={(e) => updateEjercicioParams(index, 'descanso', parseInt(e.target.value) || 0)}
                                className="h-8"
                              />
                            </div>
                          </div>
                        </Card>
                      ))}
                      
                      <div className="text-sm text-muted-foreground">
                        Tiempo estimado: {Math.round(calculateTotalTime() / 60)} minutos
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending || ejerciciosEnRutina.length === 0}
                  >
                    {editingRoutine ? "Actualizar" : "Crear"} Rutina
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Buscar rutinas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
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

      {/* Lista de rutinas */}
      {rutinasLoading ? (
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
      ) : filteredRutinas.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Dumbbell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No se encontraron rutinas</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchTerm || selectedDificultad !== "all"
                ? "Intenta ajustar los filtros de búsqueda"
                : "Comienza creando tu primera rutina"}
            </p>
            {!(searchTerm || selectedDificultad !== "all") && (
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Crear primera rutina
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRutinas.map((rutina: Rutina) => (
            <Card key={rutina.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-foreground line-clamp-1">{rutina.nombre}</h3>
                  <div className="flex gap-1 ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelectedRoutine(rutina);
                        setShowDetailsDialog(true);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(rutina)}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleAssign(rutina)}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Users className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(rutina)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {rutina.descripcion && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {rutina.descripcion}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 mb-3">
                  <Badge className={getDificultadColor(rutina.dificultad)}>
                    {DIFICULTADES.find(d => d.value === rutina.dificultad)?.label}
                  </Badge>
                  {rutina.esPublica && (
                    <Badge variant="outline">Pública</Badge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {rutina.tiempoEstimado}min
                  </div>
                  <div className="flex items-center gap-1">
                    <Target className="w-3 h-3" />
                    {rutina.ejercicios?.length || 0} ejercicios
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog de detalles */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedRoutine && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedRoutine.nombre}</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                {selectedRoutine.imagenUrl && (
                  <img 
                    src={selectedRoutine.imagenUrl} 
                    alt={selectedRoutine.nombre}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                )}

                {selectedRoutine.descripcion && (
                  <div>
                    <h4 className="font-semibold mb-2">Descripción</h4>
                    <p className="text-muted-foreground">{selectedRoutine.descripcion}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold mb-2">Detalles</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Dificultad:</span>
                        <Badge className={getDificultadColor(selectedRoutine.dificultad)}>
                          {DIFICULTADES.find(d => d.value === selectedRoutine.dificultad)?.label}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Tiempo estimado:</span>
                        <span>{selectedRoutine.tiempoEstimado} min</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Ejercicios:</span>
                        <span>{selectedRoutine.ejercicios?.length || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Pública:</span>
                        <span>{selectedRoutine.esPublica ? "Sí" : "No"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {selectedRoutine.ejercicios && selectedRoutine.ejercicios.length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2">Ejercicios</h4>
                    <div className="space-y-2">
                      {selectedRoutine.ejercicios.map((ejEnRutina: any, index: number) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                          <div>
                            <span className="font-medium">{getEjercicioNombre(ejEnRutina.ejercicioId)}</span>
                            <div className="text-xs text-muted-foreground">
                              {ejEnRutina.series} series × {ejEnRutina.repeticiones} reps
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {ejEnRutina.duracion}s / {ejEnRutina.descanso}s desc
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de asignación */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Rutina: {selectedRoutine?.nombre}</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Seleccionar usuario</label>
              <Select value={selectedUser?.toString() || ""} onValueChange={(value) => setSelectedUser(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un usuario" />
                </SelectTrigger>
                <SelectContent>
                  {usuarios.filter((usuario: User) => usuario.rol === "usuario").map((usuario: User) => (
                    <SelectItem key={usuario.id} value={usuario.id.toString()}>
                      {usuario.nombre} ({usuario.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAssignDialog(false)}>
                Cancelar
              </Button>
              <Button 
                onClick={() => {
                  if (selectedUser && selectedRoutine) {
                    assignRutinaMutation.mutate({
                      usuarioId: selectedUser,
                      rutinaId: selectedRoutine.id
                    });
                  }
                }}
                disabled={!selectedUser || assignRutinaMutation.isPending}
              >
                Asignar Rutina
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmación de eliminación */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar eliminación</DialogTitle>
          </DialogHeader>
          
          <p className="text-muted-foreground">
            ¿Estás seguro de que quieres eliminar la rutina "{selectedRoutine?.nombre}"? 
            Esta acción no se puede deshacer.
          </p>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={() => selectedRoutine && deleteRutinaMutation.mutate(selectedRoutine.id)}
              disabled={deleteRutinaMutation.isPending}
            >
              Eliminar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}