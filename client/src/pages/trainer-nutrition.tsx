
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDietaSchema, type InsertDieta, type User } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Calendar as CalendarIcon, Users, Utensils, Target, Clock, ChefHat, Check, AlertTriangle, Eye, CheckCircle, User as UserIcon, Search, Filter, Dumbbell, Trash2, Edit, ToggleLeft, ToggleRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

const comidaSchema = z.object({
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  nombre: z.string().min(1, "El nombre es requerido"),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()).min(1, "Debe tener al menos un ingrediente"),
  instrucciones: z.string().min(1, "Las instrucciones son requeridas")
});

const asignacionSchema = z.object({
  usuarioId: z.number(),
  dietaId: z.number(),
  fechaInicio: z.date().optional(),
  fechaFin: z.date().optional()
});

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Estados para modales
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showUserDietDetails, setShowUserDietDetails] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  
  // Estados para formularios
  const [comidas, setComidas] = useState<z.infer<typeof comidaSchema>[]>([]);
  const [currentComida, setCurrentComida] = useState<Partial<z.infer<typeof comidaSchema>>>({
    tipo: "desayuno",
    calorias: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    ingredientes: [],
    nombre: "",
    instrucciones: ""
  });
  const [ingredienteActual, setIngredienteActual] = useState("");
  
  // Estados para filtros
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "completed">("all");

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  const { data: dietas, isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: user?.rol === "entrenador"
  });

  const { data: usuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: user?.rol === "entrenador"
  });

  const { data: usuariosConDietas, isLoading: usuariosConDietasLoading } = useQuery({
    queryKey: ["/api/usuarios-con-dietas"],
    queryFn: async () => {
      const usuariosResponse = await apiRequest("/api/usuarios");
      const usuariosConDietasData = await Promise.all(
        usuariosResponse
          .filter((u: User) => u.rol === "usuario")
          .map(async (usuario: User) => {
            try {
              const dietas = await apiRequest(`/api/dietas/usuario/${usuario.id}`);
              return {
                usuario,
                dietas: Array.isArray(dietas) ? dietas : []
              };
            } catch (error) {
              return {
                usuario,
                dietas: []
              };
            }
          })
      );
      return usuariosConDietasData;
    },
    enabled: user?.rol === "entrenador"
  });

  const dietForm = useForm<InsertDieta>({
    resolver: zodResolver(insertDietaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      comidas: []
    }
  });

  const assignForm = useForm<z.infer<typeof asignacionSchema>>({
    resolver: zodResolver(asignacionSchema),
    defaultValues: {
      usuarioId: 0,
      dietaId: 0
    }
  });

  const createDietMutation = useMutation({
    mutationFn: async (data: InsertDieta) => {
      return await apiRequest("/api/dietas", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Dieta creada",
        description: "La dieta ha sido creada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      setShowCreateDialog(false);
      dietForm.reset();
      setComidas([]);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la dieta",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      return await apiRequest("/api/dietas/asignar", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Dieta asignada",
        description: "La dieta ha sido asignada exitosamente al usuario"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios-con-dietas"] });
      setShowAssignDialog(false);
      assignForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  const deleteDietMutation = useMutation({
    mutationFn: async (dietaId: number) => {
      return await apiRequest(`/api/dietas/${dietaId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      toast({
        title: "Dieta eliminada",
        description: "La dieta ha sido eliminada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar la dieta",
        variant: "destructive"
      });
    }
  });

  const toggleDietStatusMutation = useMutation({
    mutationFn: async ({ asignacionId, activa }: { asignacionId: number, activa: boolean }) => {
      const action = activa ? "activar" : "desactivar";
      return await apiRequest(`/api/dietas/${action}/${asignacionId}`, {
        method: "PUT"
      });
    },
    onSuccess: () => {
      toast({
        title: "Estado actualizado",
        description: "El estado de la dieta ha sido actualizado"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios-con-dietas"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado de la dieta",
        variant: "destructive"
      });
    }
  });

  const removeAssignmentMutation = useMutation({
    mutationFn: async (asignacionId: number) => {
      return await apiRequest(`/api/dietas/asignacion/${asignacionId}`, {
        method: "DELETE"
      });
    },
    onSuccess: () => {
      toast({
        title: "Asignación eliminada",
        description: "La asignación de dieta ha sido eliminada"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios-con-dietas"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar la asignación",
        variant: "destructive"
      });
    }
  });

  const agregarIngrediente = () => {
    if (ingredienteActual.trim()) {
      setCurrentComida(prev => ({
        ...prev,
        ingredientes: [...(prev.ingredientes || []), ingredienteActual.trim()]
      }));
      setIngredienteActual("");
    }
  };

  const eliminarIngrediente = (index: number) => {
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: prev.ingredientes?.filter((_, i) => i !== index) || []
    }));
  };

  const agregarComida = () => {
    if (currentComida.nombre && currentComida.instrucciones && currentComida.ingredientes?.length) {
      const nuevaComida = {
        ...currentComida,
        calorias: Number(currentComida.calorias) || 0,
        proteinas: Number(currentComida.proteinas) || 0,
        carbohidratos: Number(currentComida.carbohidratos) || 0,
        grasas: Number(currentComida.grasas) || 0
      } as z.infer<typeof comidaSchema>;

      setComidas(prev => [...prev, nuevaComida]);
      setCurrentComida({
        tipo: "desayuno",
        calorias: 0,
        proteinas: 0,
        carbohidratos: 0,
        grasas: 0,
        ingredientes: [],
        nombre: "",
        instrucciones: ""
      });
    }
  };

  const eliminarComida = (index: number) => {
    setComidas(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmitDiet = (data: InsertDieta) => {
    if (comidas.length === 0) {
      toast({
        title: "Error",
        description: "Debe agregar al menos una comida",
        variant: "destructive"
      });
      return;
    }

    createDietMutation.mutate({
      ...data,
      comidas
    });
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    assignDietMutation.mutate(data);
  };

  // Filtrar usuarios para la búsqueda
  const filteredUsuarios = usuariosConDietas?.filter(item => {
    const matchesSearch = item.usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.usuario.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (filterStatus === "all") return matchesSearch;
    if (filterStatus === "active") return matchesSearch && item.dietas.some(d => d.activa);
    if (filterStatus === "completed") return matchesSearch && item.dietas.length > 0;
    
    return matchesSearch;
  }) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900">Gestión de Nutrición</h1>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {dietas?.length || 0} dietas creadas
            </Badge>
          </div>
        </div>
      </div>

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Gestión de Nutrición</h1>
                  <p className="text-gray-600">Crea y asigna planes de dieta personalizados</p>
                </div>
                <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
                  <ChefHat className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          <Tabs defaultValue="dietas" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="dietas">Mis Dietas</TabsTrigger>
              <TabsTrigger value="usuarios">Usuarios y Asignaciones</TabsTrigger>
            </TabsList>

            <TabsContent value="dietas" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Dietas Disponibles</h2>
                  <p className="text-muted-foreground">Gestiona todas las dietas creadas</p>
                </div>
                <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Nueva Dieta
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>
                        {selectedDiet ? "Editar Dieta" : "Crear Nueva Dieta"}
                      </DialogTitle>
                      <DialogDescription>
                        {selectedDiet 
                          ? "Modifica el plan de nutrición existente" 
                          : "Diseña un plan de nutrición completo con comidas detalladas"
                        }
                      </DialogDescription>
                    </DialogHeader>

                    <Form {...dietForm}>
                      <form onSubmit={dietForm.handleSubmit(onSubmitDiet)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField
                            control={dietForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombre de la Dieta</FormLabel>
                                <FormControl>
                                  <Input placeholder="Ej: Plan de Pérdida de Peso" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={dietForm.control}
                            name="objetivoCaloriasdiarias"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Objetivo Calórico Diario</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    placeholder="2000" 
                                    {...field}
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={dietForm.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descripción</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe los objetivos y características de esta dieta..."
                                  className="min-h-[100px]"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Separator />

                        <div>
                          <h3 className="text-lg font-semibold mb-4">Agregar Comidas</h3>

                          <Card className="mb-4">
                            <CardHeader>
                              <CardTitle className="text-base">Nueva Comida</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <Label>Tipo de Comida</Label>
                                  <Select 
                                    value={currentComida.tipo} 
                                    onValueChange={(value: any) => setCurrentComida(prev => ({ ...prev, tipo: value }))}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="desayuno">Desayuno</SelectItem>
                                      <SelectItem value="almuerzo">Almuerzo</SelectItem>
                                      <SelectItem value="merienda">Merienda</SelectItem>
                                      <SelectItem value="cena">Cena</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                <div>
                                  <Label>Nombre del Platillo</Label>
                                  <Input 
                                    value={currentComida.nombre || ""} 
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                                    placeholder="Ej: Ensalada de pollo a la parrilla"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                  <Label>Calorías</Label>
                                  <Input 
                                    type="number"
                                    value={currentComida.calorias || ""} 
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                                  />
                                </div>
                                <div>
                                  <Label>Proteínas (g)</Label>
                                  <Input 
                                    type="number"
                                    value={currentComida.proteinas || ""} 
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                                  />
                                </div>
                                <div>
                                  <Label>Carbohidratos (g)</Label>
                                  <Input 
                                    type="number"
                                    value={currentComida.carbohidratos || ""} 
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                                  />
                                </div>
                                <div>
                                  <Label>Grasas (g)</Label>
                                  <Input 
                                    type="number"
                                    value={currentComida.grasas || ""} 
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                                  />
                                </div>
                              </div>

                              <div>
                                <Label>Ingredientes</Label>
                                <div className="flex gap-2 mb-2">
                                  <Input 
                                    value={ingredienteActual} 
                                    onChange={(e) => setIngredienteActual(e.target.value)}
                                    placeholder="Agregar ingrediente..."
                                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), agregarIngrediente())}
                                  />
                                  <Button type="button" onClick={agregarIngrediente}>Agregar</Button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {currentComida.ingredientes?.map((ingrediente, index) => (
                                    <Badge key={index} variant="secondary" className="cursor-pointer" onClick={() => eliminarIngrediente(index)}>
                                      {ingrediente} ✕
                                    </Badge>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <Label>Instrucciones de Preparación</Label>
                                <Textarea 
                                  value={currentComida.instrucciones || ""} 
                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, instrucciones: e.target.value }))}
                                  placeholder="Describe cómo preparar este platillo..."
                                  className="min-h-[80px]"
                                />
                              </div>

                              <Button type="button" onClick={agregarComida} className="w-full">
                                <Plus className="h-4 w-4 mr-2" />
                                Agregar Comida
                              </Button>
                            </CardContent>
                          </Card>

                          {comidas.length > 0 && (
                            <div>
                              <h4 className="text-md font-semibold mb-2">Comidas Agregadas ({comidas.length})</h4>
                              <div className="grid gap-3">
                                {comidas.map((comida, index) => (
                                  <Card key={index} className="border-l-4 border-l-primary">
                                    <CardContent className="p-4">
                                      <div className="flex justify-between items-start mb-2">
                                        <div className="flex-1">
                                          <h5 className="font-semibold">{comida.nombre}</h5>
                                          <Badge variant="outline" className="text-xs">{comida.tipo}</Badge>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <div className="text-right text-sm">
                                            <div className="font-semibold">{comida.calorias} cal</div>
                                            <div className="text-muted-foreground">
                                              P: {comida.proteinas}g | C: {comida.carbohidratos}g | G: {comida.grasas}g
                                            </div>
                                          </div>
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => eliminarComida(index)}
                                            className="text-red-600 hover:text-red-700"
                                          >
                                            <Trash2 className="h-4 w-4" />
                                          </Button>
                                        </div>
                                      </div>
                                      <div className="text-sm text-muted-foreground mb-2">
                                        <strong>Ingredientes:</strong> {comida.ingredientes.join(", ")}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        <strong>Instrucciones:</strong> {comida.instrucciones}
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" onClick={() => {
                            setShowCreateDialog(false);
                            setSelectedDiet(null);
                            setComidas([]);
                            dietForm.reset();
                          }}>
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={createDietMutation.isPending}>
                            {createDietMutation.isPending 
                              ? (selectedDiet ? "Actualizando..." : "Creando...") 
                              : (selectedDiet ? "Actualizar Dieta" : "Crear Dieta")
                            }
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <Card>
                <CardContent>
                  {dietasLoading ? (
                    <div className="text-center py-8">Cargando dietas...</div>
                  ) : !dietas || !Array.isArray(dietas) || dietas.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <ChefHat className="mx-auto h-12 w-12 mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No hay dietas creadas</h3>
                      <p>Comienza creando tu primera dieta personalizada</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {dietas.map((dieta: any) => (
                        <Card key={dieta.id} className="border border-border hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg mb-2">{dieta.nombre}</h3>
                                <p className="text-muted-foreground mb-3">{dieta.descripcion}</p>

                                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                                  <div className="flex items-center gap-1">
                                    <Target className="h-4 w-4" />
                                    {dieta.objetivoCaloriasdiarias} cal/día
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Utensils className="h-4 w-4" />
                                    {dieta.comidas?.length || 0} comidas
                                  </div>
                                </div>

                                {dieta.comidas && dieta.comidas.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {dieta.comidas.map((comida: any, index: number) => (
                                      <Badge key={index} variant="secondary" className="text-xs">
                                        {comida.nombre}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="flex gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    setSelectedDiet(dieta);
                                    setShowAssignDialog(true);
                                  }}
                                >
                                  <Users className="h-4 w-4 mr-1" />
                                  Asignar
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    setSelectedDiet(dieta);
                                    // Llenar el formulario con los datos de la dieta
                                    dietForm.reset({
                                      nombre: dieta.nombre,
                                      descripcion: dieta.descripcion,
                                      objetivoCaloriasdiarias: dieta.objetivoCaloriasdiarias,
                                      comidas: dieta.comidas || []
                                    });
                                    setComidas(dieta.comidas || []);
                                    setShowCreateDialog(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  Ver/Editar
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    if (confirm("¿Estás seguro de que quieres eliminar esta dieta?")) {
                                      deleteDietMutation.mutate(dieta.id);
                                    }
                                  }}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4 mr-1" />
                                  Eliminar
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="usuarios" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Usuarios y Asignaciones</h2>
                  <p className="text-muted-foreground">Gestiona las dietas asignadas a cada usuario</p>
                </div>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Buscar usuarios..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                  <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="active">Con dietas activas</SelectItem>
                      <SelectItem value="completed">Con dietas</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Card>
                <CardContent className="p-6">
                  {usuariosConDietasLoading ? (
                    <div className="text-center py-8">Cargando usuarios...</div>
                  ) : filteredUsuarios.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <UserIcon className="mx-auto h-12 w-12 mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No se encontraron usuarios</h3>
                      <p>No hay usuarios que coincidan con los criterios de búsqueda</p>
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {filteredUsuarios.map((asignacion: any, index: number) => (
                        <Card key={index} className="border border-border hover:shadow-sm transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                  <UserIcon className="w-6 h-6 text-primary" />
                                </div>
                                <div>
                                  <h4 className="font-semibold">{asignacion.usuario.nombre}</h4>
                                  <p className="text-sm text-muted-foreground">{asignacion.usuario.email}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className="text-xs">
                                      {asignacion.dietas.length} dieta(s) asignada(s)
                                    </Badge>
                                    {asignacion.dietas.some((d: any) => d.activa) && (
                                      <Badge className="text-xs bg-green-100 text-green-800">
                                        Activa
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(asignacion);
                                  setShowUserDietDetails(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Ver Detalles
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Dialog para asignar dieta */}
          <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Asignar Dieta</DialogTitle>
                <DialogDescription>
                  Asigna la dieta "{selectedDiet?.nombre}" a un usuario
                </DialogDescription>
              </DialogHeader>

              <Form {...assignForm}>
                <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-4">
                  <FormField
                    control={assignForm.control}
                    name="usuarioId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Usuario</FormLabel>
                        <Select onValueChange={(value) => field.onChange(Number(value))}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona un usuario" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {usuarios?.filter((u: User) => u.rol === "usuario").map((usuario: User) => (
                              <SelectItem key={usuario.id} value={usuario.id.toString()}>
                                {usuario.nombre} ({usuario.email})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={assignForm.control}
                    name="fechaInicio"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Fecha de Inicio (Opcional)</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP", { locale: es })
                                ) : (
                                  <span>Selecciona una fecha</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date < new Date()}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={assignForm.control}
                    name="fechaFin"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>Fecha de Fin (Opcional)</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant="outline"
                                className={cn(
                                  "w-full pl-3 text-left font-normal",
                                  !field.value && "text-muted-foreground"
                                )}
                              >
                                {field.value ? (
                                  format(field.value, "PPP", { locale: es })
                                ) : (
                                  <span>Selecciona una fecha</span>
                                )}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date < new Date()}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setShowAssignDialog(false)}>
                      Cancelar
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={assignDietMutation.isPending}
                      onClick={() => assignForm.setValue("dietaId", selectedDiet?.id)}
                    >
                      {assignDietMutation.isPending ? "Asignando..." : "Asignar Dieta"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          {/* Dialog para ver detalles de dietas del usuario */}
          <Dialog open={showUserDietDetails} onOpenChange={setShowUserDietDetails}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Dietas de {selectedUser?.usuario?.nombre}</DialogTitle>
                <DialogDescription>
                  Detalles de las dietas asignadas a este usuario
                </DialogDescription>
              </DialogHeader>

              {selectedUser && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-muted/30 rounded-lg">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <UserIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{selectedUser.usuario.nombre}</h4>
                      <p className="text-sm text-muted-foreground">{selectedUser.usuario.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {selectedUser.dietas.length} dieta(s) total
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {selectedUser.dietas.filter((d: any) => d.activa).length} activa(s)
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedUser.dietas.map((dietaAsig: any, index: number) => (
                      <Card key={index} className="border border-border">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <h5 className="font-semibold">{dietaAsig.dieta?.nombre}</h5>
                              <p className="text-sm text-muted-foreground">{dietaAsig.dieta?.descripcion}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={dietaAsig.activa ? "default" : "secondary"}>
                                {dietaAsig.activa ? "Activa" : "Inactiva"}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-1">
                              <Target className="h-4 w-4" />
                              {dietaAsig.dieta?.objetivoCaloriasdiarias} cal/día
                            </div>
                            <div className="flex items-center gap-1">
                              <Utensils className="h-4 w-4" />
                              {dietaAsig.dieta?.comidas?.length || 0} comidas
                            </div>
                          </div>

                          {dietaAsig.fechaAsignacion && (
                            <p className="text-xs text-muted-foreground mb-3">
                              Asignada el: {format(new Date(dietaAsig.fechaAsignacion), "PPP", { locale: es })}
                            </p>
                          )}

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                toggleDietStatusMutation.mutate({
                                  asignacionId: dietaAsig.id,
                                  activa: !dietaAsig.activa
                                });
                              }}
                              disabled={toggleDietStatusMutation.isPending}
                              className={dietaAsig.activa ? "text-orange-600 hover:text-orange-700" : "text-green-600 hover:text-green-700"}
                            >
                              {dietaAsig.activa ? (
                                <>
                                  <ToggleLeft className="h-4 w-4 mr-1" />
                                  Desactivar
                                </>
                              ) : (
                                <>
                                  <ToggleRight className="h-4 w-4 mr-1" />
                                  Activar
                                </>
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (confirm("¿Estás seguro de que quieres eliminar esta asignación de dieta?")) {
                                  removeAssignmentMutation.mutate(dietaAsig.id);
                                }
                              }}
                              disabled={removeAssignmentMutation.isPending}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Eliminar
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}
