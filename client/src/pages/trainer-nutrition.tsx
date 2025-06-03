
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDietaSchema, type InsertDieta, type User } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus, 
  Calendar as CalendarIcon, 
  Users, 
  Utensils, 
  Target, 
  Clock, 
  ChefHat, 
  Check, 
  AlertTriangle, 
  Eye, 
  CheckCircle,
  Edit,
  Trash2,
  Search,
  Filter,
  TrendingUp,
  Activity,
  Apple,
  Dumbbell
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, isToday, isBefore, startOfDay } from "date-fns";
import { es } from "date-fns/locale";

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

  // Queries
  const { data: dietasData, isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: !!user
  });

  // Asegurarse de que dietas siempre sea un array
  const dietas = Array.isArray(dietasData) ? dietasData : [];

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  // Forms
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

  // Mutations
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
      setShowAssignDialog(false);
      assignForm.reset();
      setSelectedDiet(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones para manejar comidas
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

  // Filtrar usuarios
  const filteredUsuarios = usuarios.filter((usuario: User) => {
    if (usuario.rol !== "usuario") return false;
    if (searchQuery && !usuario.nombre.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !usuario.email.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Estadísticas
  const stats = {
    totalDietas: dietas.length,
    usuariosConDieta: filteredUsuarios.length,
    dietasAsignadas: 0, // Esto vendría de la API
    completionRate: 85 // Esto vendría de la API
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Panel de Nutrición</h1>
                  <p className="text-gray-600">Gestiona planes de dieta y asignaciones a usuarios</p>
                </div>
                <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
                  <ChefHat className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Estadísticas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Dietas Creadas</p>
                    <p className="text-2xl font-bold">{stats.totalDietas}</p>
                  </div>
                  <Utensils className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Usuarios Activos</p>
                    <p className="text-2xl font-bold">{stats.usuariosConDieta}</p>
                  </div>
                  <Users className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Asignadas</p>
                    <p className="text-2xl font-bold">{stats.dietasAsignadas}</p>
                  </div>
                  <Target className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completion</p>
                    <p className="text-2xl font-bold">{stats.completionRate}%</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs principales */}
          <Tabs defaultValue="dietas" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="dietas">Gestión de Dietas</TabsTrigger>
              <TabsTrigger value="usuarios">Usuarios</TabsTrigger>
              <TabsTrigger value="asignaciones">Asignaciones</TabsTrigger>
            </TabsList>

            {/* Tab: Gestión de Dietas */}
            <TabsContent value="dietas" className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Buscar dietas..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-80"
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

              {/* Lista de dietas */}
              <div className="grid gap-4">
                {dietasLoading ? (
                  <div className="text-center py-8">Cargando dietas...</div>
                ) : !dietas || dietas.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ChefHat className="mx-auto h-12 w-12 mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No hay dietas creadas</h3>
                    <p>Comienza creando tu primera dieta personalizada</p>
                  </div>
                ) : (
                  dietas.map((dieta: any) => (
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
                                {dieta.comidas.slice(0, 3).map((comida: any, index: number) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {comida.nombre}
                                  </Badge>
                                ))}
                                {dieta.comidas.length > 3 && (
                                  <Badge variant="outline" className="text-xs">
                                    +{dieta.comidas.length - 3} más
                                  </Badge>
                                )}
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
                  ))
                )}
              </div>
            </TabsContent>

            {/* Tab: Usuarios */}
            <TabsContent value="usuarios" className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar usuarios..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="grid gap-4">
                {filteredUsuarios.map((usuario: User) => (
                  <Card key={usuario.id} className="border border-border hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-primary text-primary-foreground">
                              {usuario.nombre.split(' ').map(n => n[0]).join('').substring(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-semibold">{usuario.nombre}</h3>
                            <p className="text-sm text-muted-foreground">{usuario.email}</p>
                            <div className="flex gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {usuario.planMembresia}
                              </Badge>
                              {usuario.objetivo && (
                                <Badge variant="secondary" className="text-xs">
                                  {usuario.objetivo}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(usuario);
                              setShowUserDietDetails(true);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Ver Dietas
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedUser(usuario);
                              // Lógica para asignar dieta rápida
                            }}
                          >
                            <Apple className="h-4 w-4 mr-1" />
                            Asignar Dieta
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* Tab: Asignaciones */}
            <TabsContent value="asignaciones" className="space-y-6">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Funcionalidad en desarrollo. Aquí se mostrarán todas las asignaciones de dietas activas.
                </AlertDescription>
              </Alert>
            </TabsContent>
          </Tabs>
        </div>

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

        {/* Dialog para ver detalles de dietas de usuario */}
        <Dialog open={showUserDietDetails} onOpenChange={setShowUserDietDetails}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Dietas de {selectedUser?.nombre}</DialogTitle>
              <DialogDescription>
                Historial y dietas activas del usuario
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Funcionalidad en desarrollo. Aquí se mostrarán las dietas asignadas al usuario.
                </AlertDescription>
              </Alert>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition-plans" />
    </div>
  );
}
