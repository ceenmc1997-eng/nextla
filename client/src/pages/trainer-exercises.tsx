import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { 
  Dumbbell, Plus, Search, Edit, Trash2, Eye, Clock, Target, 
  Activity, Settings, Calendar, CheckCircle, AlertCircle, 
  TrendingUp, Filter, MoreVertical, Zap, Timer, Users, PlayCircle
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Ejercicio, Categoria } from "@shared/schema";

// Schema para crear/editar ejercicios
const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  instrucciones: z.string().optional(),
  categoriaId: z.number().min(1, "Selecciona una categoría"),
  parteCuerpo: z.enum(["pecho", "espalda", "hombros", "brazos", "piernas", "core", "cardio", "cuerpo completo", "abdomen"]),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  equipamiento: z.enum(["sin equipamiento", "mancuernas", "barras", "máquinas", "bandas elásticas", "kettlebells", "esterilla", "banca"]),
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
  { value: "cardio", label: "Cardio", color: "bg-pink-100 text-pink-800" },
  { value: "cuerpo completo", label: "Cuerpo Completo", color: "bg-indigo-100 text-indigo-800" },
  { value: "abdomen", label: "Abdomen", color: "bg-teal-100 text-teal-800" }
];

const DIFICULTADES = [
  { value: "principiante", label: "Principiante", color: "bg-green-100 text-green-800" },
  { value: "intermedio", label: "Intermedio", color: "bg-yellow-100 text-yellow-800" },
  { value: "avanzado", label: "Avanzado", color: "bg-red-100 text-red-800" }
];

const EQUIPAMIENTOS = [
  { value: "sin equipamiento", label: "Sin equipamiento" },
  { value: "mancuernas", label: "Mancuernas" },
  { value: "barras", label: "Barras" },
  { value: "máquinas", label: "Máquinas" },
  { value: "bandas elásticas", label: "Bandas elásticas" },
  { value: "kettlebells", label: "Kettlebells" },
  { value: "esterilla", label: "Esterilla" },
  { value: "banca", label: "Banca" }
];

export default function TrainerExercises() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  
  // Estados para el manejo de la interfaz
  const [activeTab, setActiveTab] = useState("biblioteca");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedParteCuerpo, setSelectedParteCuerpo] = useState<string>("all");
  const [selectedDificultad, setSelectedDificultad] = useState<string>("all");
  const [selectedEquipamiento, setSelectedEquipamiento] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingEjercicio, setEditingEjercicio] = useState<Ejercicio | null>(null);

  // Queries para obtener datos
  const { data: ejercicios = [], isLoading: loadingEjercicios } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: categorias = [], isLoading: loadingCategorias } = useQuery({
    queryKey: ["/api/categorias"],
    enabled: !!user && user.rol === "entrenador"
  });

  // Form para crear/editar ejercicios
  const form = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      categoriaId: 0,
      parteCuerpo: "pecho",
      dificultad: "principiante",
      equipamiento: "sin equipamiento",
      duracion: 60,
      repeticiones: 10,
      series: 3,
      descanso: 60,
      calorias: 50,
      imagenUrl: "",
      videoUrl: ""
    }
  });

  // Mutation para crear ejercicio
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      return apiRequest("/api/ejercicios", {
        method: "POST",
        body: data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Ejercicio creado",
        description: "El ejercicio se ha creado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo crear el ejercicio",
      });
    }
  });

  // Mutation para actualizar ejercicio
  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm & { id: number }) => {
      const { id, ...ejercicioData } = data;
      return apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        body: ejercicioData
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setIsCreateDialogOpen(false);
      setIsEditMode(false);
      setEditingEjercicio(null);
      form.reset();
      toast({
        title: "Ejercicio actualizado",
        description: "El ejercicio se ha actualizado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo actualizar el ejercicio",
      });
    }
  });

  // Mutation para eliminar ejercicio
  const deleteEjercicioMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/ejercicios/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({
        title: "Ejercicio eliminado",
        description: "El ejercicio se ha eliminado correctamente",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo eliminar el ejercicio",
      });
    }
  });

  // Funciones para manejar ejercicios
  const handleEditEjercicio = (ejercicio: Ejercicio) => {
    setIsEditMode(true);
    setEditingEjercicio(ejercicio);
    setIsCreateDialogOpen(true);
    
    // Cargar datos en el formulario
    form.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      instrucciones: ejercicio.instrucciones || "",
      categoriaId: ejercicio.categoriaId,
      parteCuerpo: ejercicio.parteCuerpo as any,
      dificultad: ejercicio.dificultad as any,
      equipamiento: ejercicio.equipamiento as any,
      duracion: ejercicio.duracion || 60,
      repeticiones: ejercicio.repeticiones || 10,
      series: ejercicio.series || 3,
      descanso: ejercicio.descanso || 60,
      calorias: ejercicio.calorias || 50,
      imagenUrl: ejercicio.imagenUrl || "",
      videoUrl: ejercicio.videoUrl || ""
    });
  };

  const handleDeleteEjercicio = (ejercicio: Ejercicio) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar el ejercicio "${ejercicio.nombre}"?`)) {
      deleteEjercicioMutation.mutate(ejercicio.id);
    }
  };

  const openCreateDialog = () => {
    setIsEditMode(false);
    setEditingEjercicio(null);
    form.reset();
    setIsCreateDialogOpen(true);
  };

  const closeCreateDialog = () => {
    setIsCreateDialogOpen(false);
    setIsEditMode(false);
    setEditingEjercicio(null);
    form.reset();
  };

  // Filtrar ejercicios
  const filteredEjercicios = ejercicios.filter((ejercicio: Ejercicio) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ejercicio.descripcion || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesParteCuerpo = selectedParteCuerpo === "all" || ejercicio.parteCuerpo === selectedParteCuerpo;
    const matchesDificultad = selectedDificultad === "all" || ejercicio.dificultad === selectedDificultad;
    const matchesEquipamiento = selectedEquipamiento === "all" || ejercicio.equipamiento === selectedEquipamiento;
    
    return matchesSearch && matchesParteCuerpo && matchesDificultad && matchesEquipamiento;
  });

  // Estadísticas
  const totalEjercicios = ejercicios.length;
  const ejerciciosPorDificultad = {
    principiante: ejercicios.filter((e: Ejercicio) => e.dificultad === "principiante").length,
    intermedio: ejercicios.filter((e: Ejercicio) => e.dificultad === "intermedio").length,
    avanzado: ejercicios.filter((e: Ejercicio) => e.dificultad === "avanzado").length
  };
  const partesCuerpoUnicas = new Set(ejercicios.map((e: Ejercicio) => e.parteCuerpo)).size;

  const onSubmit = async (data: EjercicioForm) => {
    if (isEditMode && editingEjercicio) {
      updateEjercicioMutation.mutate({ ...data, id: editingEjercicio.id });
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  // Función para obtener el color de la parte del cuerpo
  const getParteCuerpoColor = (parteCuerpo: string) => {
    const parte = PARTES_CUERPO.find(p => p.value === parteCuerpo);
    return parte?.color || "bg-gray-100 text-gray-800";
  };

  // Función para obtener el color de la dificultad
  const getDificultadColor = (dificultad: string) => {
    const dif = DIFICULTADES.find(d => d.value === dificultad);
    return dif?.color || "bg-gray-100 text-gray-800";
  };

  if (!user || user.rol !== "entrenador") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Acceso restringido</h2>
          <p className="text-gray-600">Solo los entrenadores pueden acceder a esta sección.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 pb-20">
      <MobileHeader title="Ejercicios" />
      <div className="container mx-auto px-4 pt-20 pb-8">
        {/* Header con estadísticas */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl text-white shadow-lg">
              <Dumbbell className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Biblioteca de Ejercicios</h1>
              <p className="text-gray-600">Gestiona y crea ejercicios personalizados para tus rutinas</p>
            </div>
          </div>

          {/* Tarjetas de estadísticas */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Total Ejercicios</p>
                    <p className="text-3xl font-bold">{totalEjercicios}</p>
                  </div>
                  <Dumbbell className="h-8 w-8 text-green-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Principiante</p>
                    <p className="text-3xl font-bold">{ejerciciosPorDificultad.principiante}</p>
                  </div>
                  <Target className="h-8 w-8 text-blue-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-orange-100 text-sm font-medium">Intermedio</p>
                    <p className="text-3xl font-bold">{ejerciciosPorDificultad.intermedio}</p>
                  </div>
                  <Activity className="h-8 w-8 text-orange-200" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-r from-red-500 to-red-600 text-white border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Avanzado</p>
                    <p className="text-3xl font-bold">{ejerciciosPorDificultad.avanzado}</p>
                  </div>
                  <Zap className="h-8 w-8 text-red-200" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Controles de búsqueda y filtros */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 items-center flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white"
                  />
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <Select value={selectedParteCuerpo} onValueChange={setSelectedParteCuerpo}>
                    <SelectTrigger className="w-full sm:w-48 bg-white">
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
                    <SelectTrigger className="w-full sm:w-48 bg-white">
                      <SelectValue placeholder="Dificultad" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las dificultades</SelectItem>
                      {DIFICULTADES.map((dif) => (
                        <SelectItem key={dif.value} value={dif.value}>
                          {dif.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={selectedEquipamiento} onValueChange={setSelectedEquipamiento}>
                    <SelectTrigger className="w-full sm:w-48 bg-white">
                      <SelectValue placeholder="Equipamiento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todo equipamiento</SelectItem>
                      {EQUIPAMIENTOS.map((equip) => (
                        <SelectItem key={equip.value} value={equip.value}>
                          {equip.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <Button onClick={openCreateDialog} className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg">
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Ejercicio
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Lista de ejercicios */}
        <div className="grid gap-6">
          {loadingEjercicios ? (
            <div className="text-center py-12">
              <div className="animate-spin h-8 w-8 border-4 border-green-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-600">Cargando ejercicios...</p>
            </div>
          ) : filteredEjercicios.length === 0 ? (
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardContent className="p-12 text-center">
                <Dumbbell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No hay ejercicios</h3>
                <p className="text-gray-600 mb-6">
                  {searchTerm || selectedParteCuerpo !== "all" || selectedDificultad !== "all" || selectedEquipamiento !== "all"
                    ? "No se encontraron ejercicios con los filtros aplicados" 
                    : "Aún no has creado ningún ejercicio. ¡Crea tu primer ejercicio!"
                  }
                </p>
                <Button onClick={openCreateDialog} className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Primer Ejercicio
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEjercicios.map((ejercicio: Ejercicio) => (
                <Card key={ejercicio.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">{ejercicio.nombre}</h3>
                        <div className="flex flex-wrap gap-2 mb-3">
                          <Badge className={getParteCuerpoColor(ejercicio.parteCuerpo)}>
                            {ejercicio.parteCuerpo}
                          </Badge>
                          <Badge className={getDificultadColor(ejercicio.dificultad)}>
                            {ejercicio.dificultad}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 ml-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditEjercicio(ejercicio)}
                          className="border-blue-200 text-blue-700 hover:bg-blue-50 h-8 w-8 p-0"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteEjercicio(ejercicio)}
                          className="border-red-200 text-red-700 hover:bg-red-50 h-8 w-8 p-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    
                    {ejercicio.descripcion && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">{ejercicio.descripcion}</p>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4 text-sm text-gray-500">
                      {ejercicio.duracion && (
                        <div className="flex items-center gap-1">
                          <Timer className="h-3 w-3" />
                          <span>{ejercicio.duracion}s</span>
                        </div>
                      )}
                      {ejercicio.repeticiones && (
                        <div className="flex items-center gap-1">
                          <Target className="h-3 w-3" />
                          <span>{ejercicio.repeticiones} reps</span>
                        </div>
                      )}
                      {ejercicio.series && (
                        <div className="flex items-center gap-1">
                          <Activity className="h-3 w-3" />
                          <span>{ejercicio.series} series</span>
                        </div>
                      )}
                      {ejercicio.calorias && (
                        <div className="flex items-center gap-1">
                          <Zap className="h-3 w-3" />
                          <span>{ejercicio.calorias} cal</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="font-medium">{ejercicio.equipamiento}</span>
                        <span>{ejercicio.createdAt ? format(new Date(ejercicio.createdAt), "dd MMM yyyy", { locale: es }) : "N/A"}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Dialog para crear/editar ejercicio */}
        <Dialog open={isCreateDialogOpen} onOpenChange={closeCreateDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5" />
                {isEditMode ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del ejercicio</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Push-ups, Sentadillas..." {...field} />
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
                          placeholder="Describe el ejercicio, sus beneficios y técnica..."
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
                          placeholder="Paso a paso para ejecutar el ejercicio correctamente..."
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona parte" />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona dificultad" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {DIFICULTADES.map((dif) => (
                              <SelectItem key={dif.value} value={dif.value}>
                                {dif.label}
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
                              <SelectValue placeholder="Selecciona equipamiento" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {EQUIPAMIENTOS.map((equip) => (
                              <SelectItem key={equip.value} value={equip.value}>
                                {equip.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <FormField
                    control={form.control}
                    name="duracion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duración (segundos)</FormLabel>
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
                    name="repeticiones"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Repeticiones</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="10"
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
                    control={form.control}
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

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="calorias"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Calorías quemadas</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="50"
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
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    Cancelar
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                    className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  >
                    {createEjercicioMutation.isPending || updateEjercicioMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                        {isEditMode ? "Actualizando..." : "Creando..."}
                      </div>
                    ) : (
                      <>
                        {isEditMode ? "Actualizar Ejercicio" : "Crear Ejercicio"}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
      
      <TrainerBottomNavigation currentPath={location} />
    </div>
  );
}