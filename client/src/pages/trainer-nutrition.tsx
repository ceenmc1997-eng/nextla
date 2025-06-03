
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDietaSchema, type InsertDieta, type User } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Calendar as CalendarIcon, Users, Utensils, Target, Clock, ChefHat, Check, AlertTriangle, Eye, CheckCircle, Search, Filter, User as UserIcon, Apple } from "lucide-react";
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

  // Obtener asignaciones de dietas para mostrar en la pestaña de asignaciones
  const { data: asignaciones, isLoading: asignacionesLoading } = useQuery({
    queryKey: ["/api/dietas/asignaciones"],
    queryFn: async () => {
      // Por ahora simularemos las asignaciones combinando usuarios con sus dietas
      const usuariosData = await apiRequest("/api/usuarios");
      const asignacionesData = [];
      
      for (const usuario of usuariosData.filter((u: User) => u.rol === "usuario")) {
        try {
          const dietasUsuario = await apiRequest(`/api/dietas/usuario/${usuario.id}`);
          if (dietasUsuario && Array.isArray(dietasUsuario) && dietasUsuario.length > 0) {
            asignacionesData.push({
              usuario,
              dietas: dietasUsuario
            });
          }
        } catch (error) {
          console.log(`No se pudieron obtener dietas para usuario ${usuario.id}`);
        }
      }
      
      return asignacionesData;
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
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/asignaciones"] });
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

  // Filtrar usuarios para búsqueda
  const filteredUsuarios = usuarios?.filter((usuario: User) => 
    usuario.rol === "usuario" && 
    usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header con estilo consistente */}
      <div className="bg-gradient-to-br from-green-50 to-blue-50 border-b px-4 py-6 relative overflow-hidden border border-gray-200">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2 text-gray-900">¡Hola Entrenador!</h1>
              <h2 className="text-xl font-semibold text-gray-800">Gestión Nutricional</h2>
              <p className="text-gray-600">Administra dietas y asignaciones nutricionales</p>
            </div>
            <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          <Tabs defaultValue="dietas" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="dietas">Dietas</TabsTrigger>
              <TabsTrigger value="asignaciones">Asignaciones</TabsTrigger>
              <TabsTrigger value="estadisticas">Estadísticas</TabsTrigger>
            </TabsList>

            {/* Tab: Dietas */}
            <TabsContent value="dietas" className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Buscar dietas..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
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
                      <DialogTitle>Crear Nueva Dieta</DialogTitle>
                      <DialogDescription>
                        Diseña un plan de nutrición completo con comidas detalladas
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
                                        <div>
                                          <h5 className="font-semibold">{comida.nombre}</h5>
                                          <Badge variant="outline" className="text-xs">{comida.tipo}</Badge>
                                        </div>
                                        <div className="text-right text-sm">
                                          <div className="font-semibold">{comida.calorias} cal</div>
                                          <div className="text-muted-foreground">
                                            P: {comida.proteinas}g | C: {comida.carbohidratos}g | G: {comida.grasas}g
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        <strong>Ingredientes:</strong> {comida.ingredientes.join(", ")}
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={createDietMutation.isPending}>
                            {createDietMutation.isPending ? "Creando..." : "Crear Dieta"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="grid gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Utensils className="h-5 w-5" />
                      Dietas Disponibles
                    </CardTitle>
                    <CardDescription>
                      Gestiona todas las dietas creadas y asígnalas a usuarios
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {dietasLoading ? (
                      <div className="text-center py-8">Cargando dietas...</div>
                    ) : !dietas || dietas.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <ChefHat className="mx-auto h-12 w-12 mb-4" />
                        <h3 className="text-lg font-semibold mb-2">No hay dietas creadas</h3>
                        <p>Comienza creando tu primera dieta personalizada</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {(dietas || []).map((dieta: any) => (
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
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Tab: Asignaciones */}
            <TabsContent value="asignaciones" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Dietas Asignadas
                  </CardTitle>
                  <CardDescription>
                    Vista de todas las asignaciones de dietas activas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {asignacionesLoading ? (
                    <div className="text-center py-8">Cargando asignaciones...</div>
                  ) : !asignaciones || asignaciones.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <UserIcon className="mx-auto h-12 w-12 mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No hay dietas asignadas</h3>
                      <p>Asigna dietas a tus usuarios desde la pestaña de Dietas</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {asignaciones.map((asignacion: any, index: number) => (
                        <Card key={index} className="border border-border">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center space-x-4">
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

                            {asignacion.dietas.length > 0 && (
                              <div className="mt-4 border-t pt-4">
                                <h5 className="text-sm font-medium mb-2">Dietas activas:</h5>
                                <div className="space-y-2">
                                  {asignacion.dietas.slice(0, 2).map((dietaAsig: any, idx: number) => (
                                    <div key={idx} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                                      <div>
                                        <span className="font-medium text-sm">{dietaAsig.dieta?.nombre}</span>
                                        <p className="text-xs text-muted-foreground">
                                          {dietaAsig.dieta?.objetivoCaloriasdiarias} cal/día
                                        </p>
                                      </div>
                                      <Badge variant={dietaAsig.activa ? "default" : "secondary"} className="text-xs">
                                        {dietaAsig.activa ? "Activa" : "Inactiva"}
                                      </Badge>
                                    </div>
                                  ))}
                                  {asignacion.dietas.length > 2 && (
                                    <p className="text-xs text-muted-foreground">
                                      +{asignacion.dietas.length - 2} dietas más
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Estadísticas */}
            <TabsContent value="estadisticas" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                        <ChefHat className="w-6 h-6 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Dietas Creadas</p>
                        <p className="text-2xl font-bold">{dietas?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Usuarios con Dieta</p>
                        <p className="text-2xl font-bold">{asignaciones?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                        <Target className="w-6 h-6 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Comidas Totales</p>
                        <p className="text-2xl font-bold">
                          {(dietas || []).reduce((total: number, dieta: any) => total + (dieta.comidas?.length || 0), 0)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                        <Apple className="w-6 h-6 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Promedio Cal/Día</p>
                        <p className="text-2xl font-bold">
                          {(dietas || []).length > 0 
                            ? Math.round((dietas || []).reduce((total: number, dieta: any) => total + (dieta.objetivoCaloriasdiarias || 0), 0) / (dietas || []).length)
                            : 0
                          }
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Las estadísticas avanzadas y reportes detallados estarán disponibles próximamente.
                </AlertDescription>
              </Alert>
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
                  <div className="flex items-center space-x-4 p-4 bg-muted/30 rounded-lg">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                      <UserIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{selectedUser.usuario.nombre}</h4>
                      <p className="text-sm text-muted-foreground">{selectedUser.usuario.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {selectedUser.dietas.length} dieta(s) asignada(s)
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedUser.dietas.map((dietaAsig: any, index: number) => (
                      <Card key={index} className="border border-border">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h5 className="font-semibold">{dietaAsig.dieta?.nombre}</h5>
                              <p className="text-sm text-muted-foreground">{dietaAsig.dieta?.descripcion}</p>
                            </div>
                            <Badge variant={dietaAsig.activa ? "default" : "secondary"}>
                              {dietaAsig.activa ? "Activa" : "Inactiva"}
                            </Badge>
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

                          {dietaAsig.fechaInicio && (
                            <p className="text-xs text-muted-foreground">
                              Asignada el: {format(new Date(dietaAsig.fechaAsignacion), "PPP", { locale: es })}
                            </p>
                          )}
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
