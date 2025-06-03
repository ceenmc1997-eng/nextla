import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDietaSchema, type InsertDieta, type User } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Plus, Calendar as CalendarIcon, Users, Utensils, Target, Clock, ChefHat, Check, AlertTriangle, Eye, CheckCircle } from "lucide-react";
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

export default function Nutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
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
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  const { data: dietas, isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: user?.rol === "entrenador"
  });

  const { data: usuarios } = useQuery({
    queryKey: ["/api/usuarios"],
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

  // Si es usuario, mostrar vista de usuario
  if (user?.rol === "usuario") {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />

        <main className="pb-20">
          <UserNutritionView user={user} />
        </main>

        <BottomNavigation currentPath="/nutrition" />
      </div>
    );
  }

  // Si no es entrenador ni usuario, restringir acceso
  if (user?.rol !== "entrenador") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-96">
          <CardContent className="pt-6">
            <div className="text-center">
              <ChefHat className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold">Acceso Restringido</h3>
              <p className="text-muted-foreground">No tienes permisos para acceder a esta sección.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header Banner - Estilo claro profesional */}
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

          <div className="flex items-center justify-between">
            <div>
        </div>
        <div className="flex gap-2">
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nueva Dieta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
              <div className="flex flex-col h-full">
                {/* Header with steps */}
                <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 p-6 flex-shrink-0">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                        <ChefHat className="h-5 w-5 text-white" />
                      </div>
                      <span className="text-white font-medium text-lg">Crear Nueva Dieta Semanal</span>
                    </div>
                    <button
                      onClick={() => {
                        setShowCreateDialog(false);
                        setCurrentStep(1);
                        dietForm.reset();
                        setComidas([]);
                      }}
                      className="w-10 h-10 bg-white/10 backdrop-blur hover:bg-white/20 rounded-full flex items-center justify-center transition-all duration-200"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>

                  <div>
                    <p className="text-white/90 text-sm mb-4">
                      Paso {currentStep} de {totalSteps} - {
                        currentStep === 1 ? "Información básica de la dieta" :
                        currentStep === 2 ? "Agregar comidas al plan" :
                        "Revisar y confirmar"
                      }
                    </p>

                    {/* Progress bar */}
                    <div className="w-full bg-white/20 rounded-full h-2 mb-4">
                      <div 
                        className="bg-white rounded-full h-2 transition-all duration-300"
                        style={{ width: `${(currentStep / totalSteps) * 100}%` }}
                      ></div>
                    </div>

                    {/* Step indicators */}
                    <div className="flex justify-between text-white/80 text-xs">
                      <div className={`flex items-center gap-2 ${currentStep >= 1 ? 'text-white' : ''}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${currentStep >= 1 ? 'bg-white text-purple-600' : 'bg-white/20'}`}>
                          1
                        </div>
                        <span className="hidden sm:inline">Información</span>
                      </div>
                      <div className={`flex items-center gap-2 ${currentStep >= 2 ? 'text-white' : ''}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${currentStep >= 2 ? 'bg-white text-purple-600' : 'bg-white/20'}`}>
                          2
                        </div>
                        <span className="hidden sm:inline">Comidas</span>
                      </div>
                      <div className={`flex items-center gap-2 ${currentStep >= 3 ? 'text-white' : ''}`}>
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${currentStep >= 3 ? 'bg-white text-purple-600' : 'bg-white/20'}`}>
                          3
                        </div>
                        <span className="hidden sm:inline">Resumen</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Content area */}
                <div className="flex-1 overflow-y-auto bg-white">
                  <div className="p-6">
                    <Form {...dietForm}>
                      <form onSubmit={dietForm.handleSubmit(onSubmitDiet)} className="space-y-6">
                  {/* Step 1: Basic Information */}
                        {currentStep === 1 && (
                          <div className="space-y-6">
                            <div className="text-center mb-6">
                              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Target className="h-8 w-8 text-white" />
                              </div>
                              <h3 className="text-xl font-bold text-gray-900 mb-2">Información Básica de la Dieta</h3>
                              <p className="text-gray-600 text-sm">Define los parámetros principales de tu plan nutricional</p>
                            </div>

                            <div className="space-y-6">
                              <FormField
                                control={dietForm.control}
                                name="nombre"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                      <ChefHat className="h-4 w-4 text-purple-500" />
                                      Nombre de la Dieta
                                    </FormLabel>
                                    <FormControl>
                                      <Input 
                                        placeholder="Ej: Plan de Pérdida de Peso - Semana 1" 
                                        className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg text-base"
                                        {...field} 
                                      />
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
                                    <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                      <Target className="h-4 w-4 text-teal-500" />
                                      Objetivo Calórico Diario
                                    </FormLabel>
                                    <FormControl>
                                      <Input 
                                        type="number" 
                                        placeholder="2000" 
                                        className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg text-base"
                                        {...field}
                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />

                              <FormField
                                control={dietForm.control}
                                name="descripcion"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                      <Utensils className="h-4 w-4 text-green-500" />
                                      Descripción del Plan
                                    </FormLabel>
                                    <FormControl>
                                      <Textarea 
                                        placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                        className="min-h-[120px] border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg text-base resize-none"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          </div>
                        )}

                        {/* Step 2: Add Meals */}
                        {currentStep === 2 && (
                          <div className="space-y-6">
                            <div className="text-center mb-6">
                              <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Utensils className="h-8 w-8 text-white" />
                              </div>
                              <h3 className="text-xl font-bold text-gray-900 mb-2">Agregar Comidas</h3>
                              <p className="text-gray-600 text-sm">Diseña las comidas que formarán parte de esta dieta</p>
                            </div>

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
                        )}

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

                  {/* Step 3: Review and Confirm */}
                        {currentStep === 3 && (
                          <div className="space-y-6">
                            <div className="text-center mb-6">
                              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                <CheckCircle className="h-8 w-8 text-white" />
                              </div>
                              <h3 className="text-xl font-bold text-gray-900 mb-2">Resumen de la Dieta</h3>
                              <p className="text-gray-600 text-sm">Revisa todos los detalles antes de crear la dieta</p>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-6 space-y-4">
                              <div>
                                <h4 className="font-semibold text-gray-900 mb-2">Información General</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-600">Nombre:</span>
                                    <p className="font-medium">{dietForm.watch("nombre") || "Sin nombre"}</p>
                                  </div>
                                  <div>
                                    <span className="text-gray-600">Objetivo calórico:</span>
                                    <p className="font-medium">{dietForm.watch("objetivoCaloriasdiarias") || 0} cal/día</p>
                                  </div>
                                </div>
                                {dietForm.watch("descripcion") && (
                                  <div className="mt-3">
                                    <span className="text-gray-600">Descripción:</span>
                                    <p className="text-sm mt-1">{dietForm.watch("descripcion")}</p>
                                  </div>
                                )}
                              </div>

                              <Separator />

                              <div>
                                <h4 className="font-semibold text-gray-900 mb-3">Comidas Incluidas ({comidas.length})</h4>
                                {comidas.length > 0 ? (
                                  <div className="grid gap-3">
                                    {comidas.map((comida, index) => (
                                      <div key={index} className="bg-white p-3 rounded border">
                                        <div className="flex justify-between items-start">
                                          <div>
                                            <h5 className="font-medium">{comida.nombre}</h5>
                                            <Badge variant="outline" className="text-xs mt-1">{comida.tipo}</Badge>
                                          </div>
                                          <div className="text-right text-xs">
                                            <div className="font-medium">{comida.calorias} cal</div>
                                            <div className="text-gray-500">P:{comida.proteinas}g C:{comida.carbohidratos}g G:{comida.grasas}g</div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-gray-500 text-sm">No se han agregado comidas aún</p>
                                )}
                              </div>
                            </div>

                            {comidas.length === 0 && (
                              <Alert className="border-orange-200 bg-orange-50">
                                <AlertTriangle className="h-4 w-4 text-orange-600" />
                                <AlertDescription className="text-orange-800">
                                  Debes agregar al menos una comida antes de crear la dieta. Regresa al paso anterior para agregar comidas.
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                        )}
                      </form>
                    </Form>
                  </div>
                </div>

                {/* Navigation Footer */}
                <div className="bg-gray-50 border-t px-6 py-4 flex-shrink-0">
                  <div className="flex items-center justify-between gap-4">
                    {currentStep > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCurrentStep(prev => prev - 1)}
                        className="flex items-center gap-2"
                      >
                        <div className="w-4 h-4 border-2 border-current border-r-transparent rounded-full rotate-180"></div>
                        Anterior
                      </Button>
                    )}

                    <div className="flex-1"></div>

                    {currentStep < totalSteps ? (
                      <Button
                        type="button"
                        onClick={() => setCurrentStep(prev => prev + 1)}
                        className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-teal-400 hover:from-purple-600 hover:to-teal-500"
                      >
                        Siguiente
                        <div className="w-4 h-4 border-2 border-current border-l-transparent rounded-full"></div>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => dietForm.handleSubmit(onSubmitDiet)()}
                        disabled={createDietMutation.isPending || comidas.length === 0}
                        className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-teal-400 hover:from-purple-600 hover:to-teal-500 disabled:opacity-50"
                      >
                        {createDietMutation.isPending ? (
                          <>
                            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                            Creando...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            Crear Dieta
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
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
        </div>
      </main>

      <BottomNavigation currentPath="/nutrition" />
    </div>
  );
}

// Componente para vista de usuario
function UserNutritionView({ user }: { user: User }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDietDetails, setShowDietDetails] = useState(false);
  const [selectedDietForDay, setSelectedDietForDay] = useState<any>(null);

  const { data: dietas, isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    queryFn: () => apiRequest(`/api/dietas/usuario/${user.id}`),
    enabled: !!user.id
  });

  const { data: dietasCompletadas, isLoading: dietasCompletadasLoading } = useQuery({
    queryKey: ["/api/dietas/completadas", user.id],
    queryFn: () => apiRequest(`/api/dietas/completadas/${user.id}`),
    enabled: !!user.id
  });

  const completarDietaMutation = useMutation({
    mutationFn: async (data: { dietaAsignadaId: number; fecha: Date; notas?: string }) => {
      return await apiRequest("/api/dietas/completar", "POST", {
        ...data,
        usuarioId: user.id,
        fecha: data.fecha.toISOString()
      });
    },
    onSuccess: () => {
      toast({
        title: "Dieta completada",
        description: "Has marcado la dieta del día como completada"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/completadas", user.id] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo marcar la dieta como completada",
        variant: "destructive"
      });
    }
  });

  // Generar días de la semana para el calendario
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });

  const getDietForDate = (date: Date) => {
    if (!dietas || !Array.isArray(dietas)) return null;

    return dietas.find((dietaAsig: any) => {
      const fechaInicio = dietaAsig.fechaInicio ? new Date(dietaAsig.fechaInicio) : null;
      const fechaFin = dietaAsig.fechaFin ? new Date(dietaAsig.fechaFin) : null;

      if (fechaInicio && date < startOfDay(fechaInicio)) return false;
      if (fechaFin && date > startOfDay(fechaFin)) return false;

      return dietaAsig.activa;
    });
  };

  const isDietCompleted = (date: Date, dietaAsignadaId: number) => {
    if (!dietasCompletadas || !Array.isArray(dietasCompletadas)) return false;

    return dietasCompletadas.some((completada: any) => 
      completada.dietaAsignadaId === dietaAsignadaId && 
      isSameDay(new Date(completada.fecha), date)
    );
  };

  const shouldShowAlert = (date: Date, dietaAsignadaId: number) => {
    const isPast = isBefore(date, startOfDay(new Date())) && !isToday(date);
    const isCompleted = isDietCompleted(date, dietaAsignadaId);
    return isPast && !isCompleted;
  };

  const handleCompleteDiet = (dietaAsignadaId: number, fecha: Date) => {
    completarDietaMutation.mutate({
      dietaAsignadaId,
      fecha,
      notas: ""
    });
  };

  const viewDietDetails = (date: Date) => {
    const diet = getDietForDate(date);
    if (diet) {
      setSelectedDietForDay({ ...diet, selectedDate: date });
      setShowDietDetails(true);
    }
  };

  const dietaHoy = getDietForDate(new Date());

  return (
    <div className="container mx-auto p-4 space-y-6">
      {/* Header Banner - Estilo claro profesional */}
      <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold mb-2">Mi Nutrición</h1>
              <p className="text-gray-600">Sigue tu plan de alimentación diario</p>
            </div>
            <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
              <Utensils className="w-8 h-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Alerta si hay dietas sin completar */}
      {dietas && Array.isArray(dietas) && dietas.some((dietaAsig: any) => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        return shouldShowAlert(yesterday, dietaAsig.id);
      }) && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertDescription className="text-orange-800">
            Tienes dietas de días anteriores sin marcar como completadas. Puedes marcarlas desde el calendario.
          </AlertDescription>
        </Alert>
      )}

      {/* Dieta de hoy */}
      {dietaHoy ? (
        <Card className="border-primary/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">{dietaHoy.dieta?.nombre}</CardTitle>
                <p className="text-muted-foreground">Plan de hoy</p>
              </div>
              <div className="flex items-center gap-2">
                {isDietCompleted(new Date(), dietaHoy.id) ? (
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Completada
                  </Badge>
                ) : (
                  <Button
                    onClick={() => handleCompleteDiet(dietaHoy.id, new Date())}
                    disabled={completarDietaMutation.isPending}
                    size="sm"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Marcar Completada
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => viewDietDetails(new Date())}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Detalles
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-sm">
                  <strong>{dietaHoy.dieta?.objetivoCaloriasdiarias || 0}</strong> calorías objetivo
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Utensils className="h-4 w-4 text-primary" />
                <span className="text-sm">
                  <strong>{dietaHoy.dieta?.comidas?.length || 0}</strong> comidas planificadas
                </span>
              </div>
            </div>

            {dietaHoy.dieta?.comidas && Array.isArray(dietaHoy.dieta.comidas) && (
              <div className="mt-4">
                <h4 className="font-semibold mb-2">Comidas de Hoy</h4>
                <div className="grid gap-2">
                  {dietaHoy.dieta.comidas.map((comida: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="capitalize font-medium">{comida.tipo}</span>
                        <span className="text-sm text-muted-foreground">- {comida.nombre}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{comida.calorias} cal</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 text-center">
            <ChefHat className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Sin dieta para hoy</h3>
            <p className="text-muted-foreground">
              No tienes una dieta asignada para el día de hoy.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Calendario semanal */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Calendario de Dietas
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Semana del {format(weekStart, "d 'de' MMMM", { locale: es })} al {format(weekEnd, "d 'de' MMMM", { locale: es })}
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
              <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                {day}
              </div>
            ))}

            {weekDays.map((day) => {
              const dietForDay = getDietForDate(day);
              const isCompleted = dietForDay ? isDietCompleted(day, dietForDay.id) : false;
              const hasAlert = dietForDay ? shouldShowAlert(day, dietForDay.id) : false;
              const isTodayDate = isToday(day);

              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "p-3 rounded-lg border transition-colors cursor-pointer",
                    isTodayDate ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted",
                    dietForDay ? "border-green-300" : "",
                    hasAlert ? "border-orange-300 bg-orange-50" : ""
                  )}
                  onClick={() => dietForDay && viewDietDetails(day)}
                >
                  <div className="text-center">
                    <div className="font-medium">{format(day, "d")}</div>

                    {dietForDay && (
                      <div className="mt-1 space-y-1">
                        <div className="text-xs truncate">{dietForDay.dieta?.nombre}</div>

                        <div className="flex justify-center">
                          {isCompleted ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : hasAlert ? (
                            <AlertTriangle className="h-4 w-4 text-orange-600" />
                          ) : isTodayDate ? (
                            <Clock className="h-4 w-4" />
                          ) : (
                            <div className="w-2 h-2 bg-primary rounded-full"></div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-6 mt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 bg-primary rounded-full"></div>
              <span>Hoy</span>
            </div>
            <div className="flex items-center gap-1">
              <CheckCircle className="h-3 w-3 text-green-600" />
              <span>Completada</span>
            </div>
            <div className="flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-orange-600" />
              <span>Pendiente</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialog de detalles de dieta */}
      <Dialog open={showDietDetails} onOpenChange={setShowDietDetails}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{selectedDietForDay?.dieta?.nombre}</span>
              <Badge variant="outline">
                {format(selectedDietForDay?.selectedDate || new Date(), "EEEE, d 'de' MMMM", { locale: es })}
              </Badge>
            </DialogTitle>
            {selectedDietForDay?.dieta?.descripcion && (
              <p className="text-muted-foreground">{selectedDietForDay.dieta.descripcion}</p>
            )}
          </DialogHeader>

          {selectedDietForDay && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Target className="h-4 w-4" />
                    <span>{selectedDietForDay.dieta?.objetivoCaloriasdiarias || 0} cal</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Utensils className="h-4 w-4" />
                    <span>{selectedDietForDay.dieta?.comidas?.length || 0} comidas</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isDietCompleted(selectedDietForDay.selectedDate, selectedDietForDay.id) ? (
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Completada
                    </Badge>
                  ) : (
                    <Button
                      onClick={() => handleCompleteDiet(selectedDietForDay.id, selectedDietForDay.selectedDate)}
                      disabled={completarDietaMutation.isPending}
                      size="sm"
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Marcar Completada
                    </Button>
                  )}
                </div>
              </div>

              {selectedDietForDay.dieta?.comidas && Array.isArray(selectedDietForDay.dieta.comidas) && (
                <div>
                  <h4 className="font-semibold mb-3">Plan de Comidas</h4>
                  <div className="space-y-4">
                    {selectedDietForDay.dieta.comidas.map((comida: any, index: number) => (
                      <Card key={index} className="border-l-4 border-l-primary">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h5 className="font-semibold">{comida.nombre}</h5>
                              <Badge variant="outline" className="text-xs capitalize">{comida.tipo}</Badge>
                            </div>
                            <div className="text-right text-sm">
                              <div className="font-semibold">{comida.calorias} cal</div>
                              <div className="text-muted-foreground text-xs">
                                P: {comida.proteinas}g | C: {comida.carbohidratos}g | G: {comida.grasas}g
                              </div>
                            </div>
                          </div>

                          <Separator className="my-3" />

                          <div className="space-y-2 text-sm">
                            <div>
                              <strong>Ingredientes:</strong>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {comida.ingredientes?.map((ingrediente: string, i: number) => (
                                  <Badge key={i} variant="secondary" className="text-xs">
                                    {ingrediente}
                                  </Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <strong>Preparación:</strong>
                              <p className="mt-1 text-muted-foreground">{comida.instrucciones}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}