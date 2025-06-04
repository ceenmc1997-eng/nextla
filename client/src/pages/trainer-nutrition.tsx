import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Filter, 
  Users,
  Eye,
  Edit,
  Edit2,
  Trash2,
  ChefHat,
  Apple,
  Calendar,
  Target,
  Utensils,
  Clock,
  Save,
  X,
  CheckCircle,
  AlertCircle,
  Dumbbell,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Zap
} from "lucide-react";

// Schema para comidas individuales
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()),
  instrucciones: z.string().optional(),
  dia: z.number().min(1).max(7) // Día de la semana (1-7)
});

// Schema para asignación de dieta
const asignacionSchema = z.object({
  usuarioId: z.number(),
  dietaId: z.number(),
  fechaInicio: z.date().optional(),
  fechaFin: z.date().optional()
});

// Tipos de comida para cada día
const tiposComida = ["desayuno", "almuerzo", "merienda", "cena"] as const;
const diasSemana = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
  { id: 7, nombre: "Domingo" }
];

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados del diálogo
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

  // Estados para la creación de dietas
  const [activeDay, setActiveDay] = useState(1);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [planSemanal, setPlanSemanal] = useState<Map<string, z.infer<typeof comidaSchema>>>(new Map());
  const [currentStep, setCurrentStep] = useState(1);
  const [dietaCreada, setDietaCreada] = useState<any>(null);
  const [showAssignAfterCreate, setShowAssignAfterCreate] = useState(false);
  const totalSteps = 3;

  // Estados para comida actual
  const [currentComida, setCurrentComida] = useState<Partial<z.infer<typeof comidaSchema>>>({
    tipo: "desayuno",
    calorias: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    ingredientes: [],
    nombre: "",
    instrucciones: "",
    dia: 1
  });
  const [ingredienteActual, setIngredienteActual] = useState("");

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading, error: dietasError } = useQuery({
    queryKey: ["/api/dietas"],
    queryFn: () => apiRequest("/api/dietas", "GET"),
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 2
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios", "GET"),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 2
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
      const comidasArray = Array.from(planSemanal.values());
      console.log("Enviando datos de dieta:", {
        ...data,
        comidas: comidasArray
      });
      return await apiRequest("/api/dietas", "POST", {
        ...data,
        comidas: comidasArray
      });
    },
    onSuccess: (data) => {
      toast({
        title: "✅ Dieta creada",
        description: "La dieta semanal ha sido creada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      
      // Guardar la dieta creada y mostrar modal de asignación
      setDietaCreada(data);
      setSelectedDiet(data);
      setShowCreateDialog(false);
      setShowAssignAfterCreate(true);
      setShowAssignDialog(true);
      
      // Reset solo el formulario, no cerrar completamente
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo crear la dieta",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      // Si hay usuarios seleccionados múltiples, asignar a cada uno
      if (selectedUsers.length > 0) {
        const promises = selectedUsers.map(usuarioId =>
          apiRequest("/api/dietas/asignar", "POST", {
            ...data,
            usuarioId
          })
        );
        return Promise.all(promises);
      } else {
        // Asignación individual
        return await apiRequest("/api/dietas/asignar", "POST", data);
      }
    },
    onSuccess: () => {
      const count = selectedUsers.length > 0 ? selectedUsers.length : 1;
      toast({
        title: "✅ Dieta asignada",
        description: `La dieta ha sido asignada exitosamente a ${count} usuario(s)`
      });
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
  const resetForm = () => {
    setShowCreateDialog(false);
    dietForm.reset();
    setPlanSemanal(new Map());
    setActiveDay(1);
    setSelectedDays([]);
    setActiveMealType("desayuno");
    setCurrentStep(1);
    setCurrentComida({
      tipo: "desayuno",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      nombre: "",
      instrucciones: "",
      dia: 1
    });
  };

  const addIngrediente = () => {
    if (ingredienteActual.trim()) {
      setCurrentComida(prev => ({
        ...prev,
        ingredientes: [...(prev.ingredientes || []), ingredienteActual.trim()]
      }));
      setIngredienteActual("");
    }
  };

  const removeIngrediente = (index: number) => {
    setCurrentComida(prev => ({
      ...prev,
      ingredientes: prev.ingredientes?.filter((_, i) => i !== index) || []
    }));
  };

  const toggleDaySelection = (dayId: number) => {
    setSelectedDays(prev => 
      prev.includes(dayId) 
        ? prev.filter(d => d !== dayId)
        : [...prev, dayId]
    );
  };

  const createCompleteWeekPlan = () => {
    if (selectedDays.length === 0) {
      toast({
        title: "⚠️ Selecciona días",
        description: "Por favor selecciona al menos un día para crear el plan completo",
        variant: "destructive"
      });
      return;
    }

    const newPlan = new Map(planSemanal);
    const diasTexto = selectedDays.map(dia => diasSemana.find(d => d.id === dia)?.nombre).join(", ");

    selectedDays.forEach(dia => {
      tiposComida.forEach(tipoComida => {
        const key = `${dia}-${tipoComida}`;
        // Solo crear si no existe ya una comida para ese día y tipo
        if (!planSemanal.has(key)) {
          const calorias = tipoComida === "desayuno" ? 400 : 
                          tipoComida === "almuerzo" ? 600 : 
                          tipoComida === "merienda" ? 200 : 500;
          
          const comidaCompleta = {
            nombre: `${tipoComida.charAt(0).toUpperCase() + tipoComida.slice(1)} - ${diasSemana.find(d => d.id === dia)?.nombre}`,
            calorias: calorias,
            proteinas: Math.round(calorias * 0.2 / 4), // 20% de calorías de proteína
            carbohidratos: Math.round(calorias * 0.5 / 4), // 50% de calorías de carbohidratos
            grasas: Math.round(calorias * 0.3 / 9), // 30% de calorías de grasa
            ingredientes: [],
            instrucciones: `Preparar ${tipoComida} saludable y balanceado`,
            dia: dia,
            tipo: tipoComida
          } as z.infer<typeof comidaSchema>;

          newPlan.set(key, comidaCompleta);
        }
      });
    });

    setPlanSemanal(newPlan);
    setSelectedDays([]);

    toast({
      title: "✅ Plan semanal creado",
      description: `Se ha creado un plan completo (4 comidas por día) para: ${diasTexto}`
    });
  };

  const saveComidaToPlan = () => {
    if (!currentComida.nombre || !currentComida.tipo || !currentComida.dia) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa todos los campos obligatorios",
        variant: "destructive"
      });
      return;
    }

    const key = `${currentComida.dia}-${currentComida.tipo}`;
    const comidaCompleta = {
      ...currentComida,
      calorias: currentComida.calorias || 0,
      proteinas: currentComida.proteinas || 0,
      carbohidratos: currentComida.carbohidratos || 0,
      grasas: currentComida.grasas || 0,
      ingredientes: currentComida.ingredientes || [],
      instrucciones: currentComida.instrucciones || "",
      dia: activeDay,
      tipo: activeMealType
    } as z.infer<typeof comidaSchema>;

    const newPlan = new Map(planSemanal);
    newPlan.set(key, comidaCompleta);
    setPlanSemanal(newPlan);

    // Reset current meal form
    setCurrentComida({
      tipo: activeMealType,
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      nombre: "",
      instrucciones: "",
      dia: activeDay
    });

    toast({
      title: "✅ Comida guardada",
      description: `${comidaCompleta.nombre} ha sido agregada al plan del ${diasSemana.find(d => d.id === activeDay)?.nombre}`
    });
  };

  const removeComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    const newPlan = new Map(planSemanal);
    newPlan.delete(key);
    setPlanSemanal(newPlan);
  };

  const getComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    return planSemanal.get(key);
  };

  const getTotalCaloriasDia = (dia: number) => {
    return tiposComida.reduce((total, tipo) => {
      const comida = getComidaFromPlan(dia, tipo);
      return total + (comida?.calorias || 0);
    }, 0);
  };

  const getTotalCaloriasSemana = () => {
    return Array.from(planSemanal.values()).reduce((total, comida) => total + comida.calorias, 0);
  };

  const onSubmit = (data: InsertDieta) => {
    if (planSemanal.size === 0) {
      toast({
        title: "⚠️ Plan incompleto",
        description: "Por favor agrega al menos una comida al plan semanal",
        variant: "destructive"
      });
      return;
    }
    
    createDietMutation.mutate(data);
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    if (selectedUsers.length === 0 && !data.usuarioId) {
      toast({
        title: "⚠️ Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }
    assignDietMutation.mutate(data);
  };

  if (dietasLoading || usuariosLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 p-4">
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Cargando datos...</p>
            </div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/nutrition" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Planes Nutricionales</h1>
              <p className="text-muted-foreground">Crea y asigna dietas semanales personalizadas</p>
            </div>
            <Button onClick={() => setShowCreateDialog(true)} className="bg-primary">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Dieta
            </Button>
          </div>

          {/* Lista de dietas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Dietas Creadas
              </CardTitle>
              <CardDescription>
                Gestiona todas las dietas semanales que has creado
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dietasError ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">Error al cargar dietas</h3>
                  <p className="text-muted-foreground mb-4">
                    No se pudieron cargar las dietas. Por favor intenta de nuevo.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/dietas"] })}
                  >
                    Reintentar
                  </Button>
                </div>
              ) : dietas && Array.isArray(dietas) && dietas.length > 0 ? (
                <div className="grid gap-4">
                  {dietas.map((dieta: any) => {
                    const comidas = Array.isArray(dieta.comidas) ? dieta.comidas : 
                                   typeof dieta.comidas === 'string' ? JSON.parse(dieta.comidas || '[]') : [];
                    const totalComidas = comidas.length;
                    const diasConComidas = new Set(comidas.map((c: any) => c.dia)).size;

                    return (
                      <Card key={dieta.id} className="border border-border hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg mb-2">{dieta.nombre}</h3>
                              <p className="text-muted-foreground text-sm mb-3">{dieta.descripcion}</p>
                              <div className="flex gap-4 text-sm text-muted-foreground mb-3">
                                <div className="flex items-center gap-1">
                                  <Target className="h-4 w-4" />
                                  {dieta.objetivoCaloriasdiarias} cal/día
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {diasConComidas} días
                                </div>
                                <div className="flex items-center gap-1">
                                  <Utensils className="h-4 w-4" />
                                  {totalComidas} comidas
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Badge variant="secondary">Plan Semanal</Badge>
                                <Badge variant="outline">{totalComidas > 0 ? "Completa" : "En progreso"}</Badge>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setShowDetailsDialog(true);
                                }}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Ver
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedDiet(dieta);
                                  setSelectedUsers([]);
                                  assignForm.reset();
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
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No hay dietas creadas</h3>
                  <p className="text-muted-foreground mb-4">
                    Crea tu primera dieta semanal para comenzar a asignarla a tus clientes
                  </p>
                  <Button onClick={() => setShowCreateDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear Primera Dieta
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Dialog para crear dieta - Mobile Optimized */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="w-full h-[100dvh] max-w-none max-h-none rounded-none p-0 gap-0 overflow-hidden sm:w-[95vw] sm:max-w-4xl sm:h-[95vh] sm:max-h-[95vh] sm:rounded-lg">
            <div className="flex flex-col h-full bg-gray-50"
              style={{ height: '100dvh' }}>
              {/* Header móvil con diseño inspirado en la imagen */}
              <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 p-4 pt-safe-top flex-shrink-0 relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                      <ChefHat className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-white font-medium text-lg">Crear Nueva Dieta Semanal</span>
                  </div>
                  <button
                    onClick={resetForm}
                    className="w-10 h-10 bg-white/10 backdrop-blur hover:bg-white/20 rounded-full flex items-center justify-center transition-all duration-200"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>

                <div className="text-white/90 text-sm mb-4">
                  Paso {currentStep} de {totalSteps} - Diseña un plan nutricional completo para tus clientes
                </div>

                {/* Indicador de progreso con diseño moderno */}
                <div className="relative">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="flex-1 bg-white/20 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-white to-teal-200 transition-all duration-500 ease-out"
                        style={{ width: `${(currentStep / totalSteps) * 100}%` }}
                      />
                    </div>
                    <div className="w-6 h-6 bg-gradient-to-br from-white to-teal-100 rounded-full flex items-center justify-center">
                      <span className="text-purple-600 text-xs font-bold">{currentStep}</span>
                    </div>
                  </div>

                  {/* Títulos de pasos */}
                  <div className="flex justify-between text-white/80 text-xs">
                    <span className={currentStep >= 1 ? "text-white font-medium" : ""}>Información</span>
                    <span className={currentStep >= 2 ? "text-white font-medium" : ""}>Plan Semanal</span>
                    <span className={currentStep >= 3 ? "text-white font-medium" : ""}>Resumen</span>
                  </div>
                </div>
              </div>

              {/* Contenido con diseño móvil moderno - Área de scroll principal */}
              <div className="flex-1 min-h-0 bg-white">
                <div className="h-full overflow-y-auto overscroll-contain touch-pan-y">
                    <div className="p-4 pb-6 min-h-full">
                      <Form {...dietForm}>
                        <form onSubmit={dietForm.handleSubmit(onSubmit)}>
                          {/* Step 1: Información básica con diseño móvil moderno */}
                      {currentStep === 1 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Target className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Información Básica de la Dieta</h3>
                            <p className="text-gray-600 text-sm">Define los parámetros principales de tu plan nutricional</p>
                          </div>

                          {/* Formulario con diseño moderno */}
                          <div className="space-y-6">
                            <FormField
                              control={dietForm.control}
                              name="nombre"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                                    <Apple className="h-4 w-4 text-purple-500" />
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
                                    <Target className="h-4 w-4 text-purple-500" />
                                    Objetivo Calórico Diario
                                  </FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <Input 
                                        type="number" 
                                        placeholder="2000" 
                                        className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg pr-16 text-base"
                                        {...field}
                                        value={field.value || ""}
                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                      />
                                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm font-medium">
                                        cal/día
                                      </span>
                                    </div>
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
                                    <Utensils className="h-4 w-4 text-purple-500" />
                                    Descripción del Plan
                                  </FormLabel>
                                  <FormControl>
                                    <Textarea 
                                      placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                      className="min-h-[120px] border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg resize-none text-base"
                                      {...field}
                                      value={field.value || ""}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          {/* Plantillas rápidas con diseño moderno */}
                          <div className="bg-gradient-to-br from-gray-50 to-purple-50 rounded-xl p-6 border border-gray-200">
                            <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                              <Clock className="h-5 w-5 text-purple-500" />
                              Plantillas Rápidas
                            </h4>
                            <div className="grid gap-3">
                              {[
                                { nombre: "Pérdida de Peso", calorias: 1800, desc: "Déficit calórico controlado", color: "from-red-100 to-red-50 border-red-200" },
                                { nombre: "Mantenimiento", calorias: 2200, desc: "Balance energético equilibrado", color: "from-blue-100 to-blue-50 border-blue-200" },
                                { nombre: "Ganancia Muscular", calorias: 2800, desc: "Superávit para desarrollo muscular", color: "from-green-100 to-green-50 border-green-200" }
                              ].map((plantilla) => (
                                <button
                                  key={plantilla.nombre}
                                  type="button"
                                  className={`w-full p-4 bg-gradient-to-r ${plantilla.color} border rounded-lg text-left hover:scale-[1.02] transition-all duration-200 shadow-sm hover:shadow-md`}
                                  onClick={() => {
                                    dietForm.setValue("nombre", `Plan ${plantilla.nombre}`);
                                    dietForm.setValue("objetivoCaloriasdiarias", plantilla.calorias);
                                    dietForm.setValue("descripcion", `Plan diseñado para ${plantilla.nombre.toLowerCase()} con un objetivo de ${plantilla.calorias} calorías diarias.`);
                                  }}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="font-semibold text-gray-900 mb-1">{plantilla.nombre}</p>
                                      <p className="text-sm text-gray-600 mb-1">{plantilla.desc}</p>
                                      <p className="text-xs text-gray-500 font-medium">{plantilla.calorias} cal/día</p>
                                    </div>
                                    <ChevronRight className="h-5 w-5 text-gray-400" />
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Plan Semanal con diseño moderno */}
                      {currentStep === 2 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Calendar className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Plan Semanal</h3>
                            <p className="text-gray-600 text-sm">Diseña las comidas para cada día de la semana</p>
                          </div>

                          {/* Opciones de creación del plan */}
                          <div className="space-y-4">
                            {/* Opción 1: Plan automático completo */}
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                  <CheckCircle className="h-4 w-4 text-white" />
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-semibold text-green-900 mb-2">Plan Automático Completo</h4>
                                  <p className="text-green-700 text-sm mb-3">
                                    Selecciona los días y crea automáticamente un plan balanceado con 4 comidas diarias
                                  </p>
                                  
                                  <div className="mb-3">
                                    <label className="text-sm font-medium text-green-800 mb-2 block">Selecciona los días:</label>
                                    <div className="grid grid-cols-7 gap-1">
                                      {diasSemana.map((dia) => (
                                        <button
                                          key={dia.id}
                                          type="button"
                                          onClick={() => toggleDaySelection(dia.id)}
                                          className={`p-2 rounded text-center transition-all text-xs ${
                                            selectedDays.includes(dia.id)
                                              ? "bg-green-500 text-white shadow-md"
                                              : "bg-white border border-green-200 text-green-700 hover:border-green-400"
                                          }`}
                                        >
                                          <div className="font-medium">{dia.nombre.slice(0, 3)}</div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>

                                  {selectedDays.length > 0 && (
                                    <div className="flex items-center justify-between bg-green-100 rounded-lg p-3">
                                      <div className="text-sm text-green-800">
                                        <span className="font-medium">{selectedDays.length} días seleccionados</span>
                                        <div className="text-xs">{selectedDays.map(id => diasSemana.find(d => d.id === id)?.nombre).join(", ")}</div>
                                      </div>
                                      <button 
                                        type="button" 
                                        onClick={createCompleteWeekPlan}
                                        className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center gap-2"
                                      >
                                        <Zap className="h-4 w-4" />
                                        Crear Plan
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Separador */}
                            <div className="flex items-center gap-4">
                              <div className="flex-1 h-px bg-gray-200"></div>
                              <span className="text-gray-500 text-sm">o</span>
                              <div className="flex-1 h-px bg-gray-200"></div>
                            </div>

                            {/* Opción 2: Comidas personalizadas */}
                            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                  <Edit2 className="h-4 w-4 text-white" />
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-semibold text-blue-900 mb-2">Comidas Personalizadas</h4>
                                  <p className="text-blue-700 text-sm mb-3">
                                    Crea comidas específicas una por una con control total sobre ingredientes y macros
                                  </p>
                                  
                                  {/* Formulario de comida individual dentro de la opción */}
                                  <div className="bg-white rounded-lg p-4 border border-blue-200">
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Día</label>
                                          <select
                                            value={activeDay}
                                            onChange={(e) => setActiveDay(Number(e.target.value))}
                                            className="w-full h-10 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          >
                                            {diasSemana.map((dia) => (
                                              <option key={dia.id} value={dia.id}>
                                                {dia.nombre}
                                              </option>
                                            ))}
                                          </select>
                                        </div>

                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Tipo de Comida</label>
                                          <select
                                            value={activeMealType}
                                            onChange={(e) => {
                                              setActiveMealType(e.target.value as any);
                                              setCurrentComida(prev => ({ ...prev, tipo: e.target.value as any }));
                                            }}
                                            className="w-full h-10 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          >
                                            <option value="desayuno">🌅 Desayuno</option>
                                            <option value="almuerzo">🌞 Almuerzo</option>
                                            <option value="merienda">🥨 Merienda</option>
                                            <option value="cena">🌙 Cena</option>
                                          </select>
                                        </div>
                                      </div>

                                      <div>
                                        <label className="text-sm font-medium text-blue-800 mb-1 block">Nombre de la Comida</label>
                                        <input
                                          type="text"
                                          value={currentComida.nombre || ""}
                                          onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                                          placeholder="Ej: Ensalada de pollo a la plancha"
                                          className="w-full h-10 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                        />
                                      </div>

                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Calorías</label>
                                          <input
                                            type="number"
                                            value={currentComida.calorias || ""}
                                            onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                                            placeholder="0"
                                            className="w-full h-9 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Proteínas (g)</label>
                                          <input
                                            type="number"
                                            value={currentComida.proteinas || ""}
                                            onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                                            placeholder="0"
                                            className="w-full h-9 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          />
                                        </div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-3">
                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Carbohidratos (g)</label>
                                          <input
                                            type="number"
                                            value={currentComida.carbohidratos || ""}
                                            onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                                            placeholder="0"
                                            className="w-full h-9 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-sm font-medium text-blue-800 mb-1 block">Grasas (g)</label>
                                          <input
                                            type="number"
                                            value={currentComida.grasas || ""}
                                            onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                                            placeholder="0"
                                            className="w-full h-9 border border-blue-200 rounded-lg px-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                                          />
                                        </div>
                                      </div>

                                      <button 
                                        type="button" 
                                        onClick={saveComidaToPlan} 
                                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                                      >
                                        <Save className="h-4 w-4" />
                                        Agregar Comida
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Vista del plan actual */}
                          {planSemanal.size > 0 && (
                            <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-xl p-4 border border-gray-200">
                              <div className="flex items-center justify-between mb-4">
                                <h4 className="font-semibold text-gray-900">Plan Actual</h4>
                                <div className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
                                  {planSemanal.size} comidas
                                </div>
                              </div>
                              <div className="grid gap-2 max-h-48 overflow-y-auto">
                                {Array.from(planSemanal.entries()).map(([key, comida]) => (
                                  <div key={key} className="bg-white p-3 rounded-lg border border-gray-200 flex justify-between items-center">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-xs font-medium text-purple-600 capitalize bg-purple-50 px-2 py-1 rounded">
                                          {comida.tipo}
                                        </span>
                                        <span className="text-xs text-gray-500">
                                          {diasSemana.find(d => d.id === comida.dia)?.nombre}
                                        </span>
                                      </div>
                                      <div className="font-medium text-gray-900 text-sm">{comida.nombre}</div>
                                      <div className="text-xs text-gray-600">
                                        {comida.calorias} cal • P:{comida.proteinas}g • C:{comida.carbohidratos}g • G:{comida.grasas}g
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => removeComidaFromPlan(comida.dia, comida.tipo)}
                                      className="text-red-400 hover:text-red-600 p-1 ml-2"
                                      title="Eliminar comida"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Mensaje motivacional cuando no hay comidas */}
                          {planSemanal.size === 0 && (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-200">
                              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                                <Utensils className="h-6 w-6 text-gray-500" />
                              </div>
                              <h4 className="font-semibold text-gray-700 mb-1">Comenzar a planificar</h4>
                              <p className="text-gray-500 text-sm">
                                Selecciona una opción arriba para crear tu plan nutricional
                              </p>
                            </div>
                          )}

                          {/* Información del total de calorías */}
                          {planSemanal.size > 0 && (
                            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-200">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-semibold text-purple-900">Resumen Nutricional</h4>
                                  <p className="text-purple-700 text-sm">Total del plan semanal</p>
                                </div>
                                <div className="text-right">
                                  <div className="text-2xl font-bold text-purple-600">{getTotalCaloriasSemana()}</div>
                                  <div className="text-purple-700 text-sm">calorías totales</div>
                                </div>
                              </div>
                            </div>
                          )}

                            <div>
                              <Label className="text-gray-700 font-medium mb-2 block">Nombre de la Comida</Label>
                              <Input
                                value={currentComida.nombre || ""}
                                onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                                placeholder="Ej: Ensalada de pollo a la plancha"
                                className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                              />
                            </div>

                            <div>
                              <Label className="text-gray-700 font-medium mb-3 block">Información Nutricional</Label>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label className="text-sm text-gray-600 mb-1 block">Calorías</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.calorias || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                                    placeholder="0"
                                    className="h-10 border-gray-200 focus:border-purple-500 rounded-lg"
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm text-gray-600 mb-1 block">Proteínas (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.proteinas || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                                    placeholder="0"
                                    className="h-10 border-gray-200 focus:border-purple-500 rounded-lg"
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm text-gray-600 mb-1 block">Carbohidratos (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.carbohidratos || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                                    placeholder="0"
                                    className="h-10 border-gray-200 focus:border-purple-500 rounded-lg"
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm text-gray-600 mb-1 block">Grasas (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.grasas || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                                    placeholder="0"
                                    className="h-10 border-gray-200 focus:border-purple-500 rounded-lg"
                                  />
                                </div>
                              </div>
                            </div>

                            <div>
                              <Label className="text-gray-700 font-medium mb-2 block">Ingredientes</Label>
                              <div className="flex gap-2 mb-3">
                                <Input
                                  value={ingredienteActual}
                                  onChange={(e) => setIngredienteActual(e.target.value)}
                                  placeholder="Agregar ingrediente..."
                                  className="h-10 border-gray-200 focus:border-purple-500 rounded-lg"
                                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addIngrediente())}
                                />
                                <button 
                                  type="button" 
                                  onClick={addIngrediente}
                                  className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                              {currentComida.ingredientes && currentComida.ingredientes.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {currentComida.ingredientes.map((ingrediente, index) => (
                                    <div key={index} className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                                      {ingrediente}
                                      <button
                                        type="button"
                                        onClick={() => removeIngrediente(index)}
                                        className="text-purple-600 hover:text-purple-800 font-bold"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div>
                              <Label className="text-gray-700 font-medium mb-2 block">Instrucciones</Label>
                              <Textarea
                                value={currentComida.instrucciones || ""}
                                onChange={(e) => setCurrentComida(prev => ({ ...prev, instrucciones: e.target.value }))}
                                placeholder="Instrucciones de preparación..."
                                rows={4}
                                className="border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg resize-none"
                              />
                            </div>

                            <button 
                              type="button" 
                              onClick={saveComidaToPlan} 
                              className="w-full bg-gradient-to-r from-purple-500 to-teal-400 text-white py-3 px-4 rounded-lg font-medium hover:from-purple-600 hover:to-teal-500 transition-all flex items-center justify-center gap-2"
                            >
                              <Save className="h-4 w-4" />
                              Agregar Comida al Plan
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Step 3: Resumen con diseño moderno */}
                      {currentStep === 3 && (
                        <div className="space-y-6">
                          {/* Icono central y título */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Eye className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Resumen</h3>
                            <p className="text-gray-600 text-sm">Revisa tu plan nutricional antes de crearlo</p>
                          </div>

                          {/* Estadísticas del plan */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-purple-50 rounded-xl p-4 text-center border border-purple-200">
                              <div className="text-2xl font-bold text-purple-600">{planSemanal.size}</div>
                              <div className="text-purple-700 text-sm font-medium">Comidas programadas</div>
                            </div>
                            <div className="bg-teal-50 rounded-xl p-4 text-center border border-teal-200">
                              <div className="text-2xl font-bold text-teal-600">{getTotalCaloriasSemana()}</div>
                              <div className="text-teal-700 text-sm font-medium">Cal total/semana</div>
                            </div>
                          </div>

                          {planSemanal.size > 0 ? (
                            <div className="space-y-4">
                              <h4 className="font-semibold text-gray-900">Plan Detallado</h4>
                              <div className="space-y-3 max-h-80 overflow-y-auto">
                                {diasSemana.map((dia) => {
                                  const totalCalorias = getTotalCaloriasDia(dia.id);
                                  const tieneComidas = tiposComida.some(tipo => getComidaFromPlan(dia.id, tipo));

                                  return (
                                    <div key={dia.id} className={`rounded-xl p-4 border ${
                                      tieneComidas ? 'bg-gray-50 border-gray-200' : 'bg-gray-25 border-gray-100'
                                    }`}>
                                      <div className="flex justify-between items-center mb-3">
                                        <h5 className={`font-semibold ${tieneComidas ? 'text-gray-900' : 'text-gray-500'}`}>
                                          {dia.nombre}
                                        </h5>
                                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                                          tieneComidas 
                                            ? 'bg-green-100 text-green-700' 
                                            : 'bg-gray-100 text-gray-500'
                                        }`}>
                                          {totalCalorias > 0 ? `${totalCalorias} cal` : 'Sin comidas'}
                                        </div>
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        {tiposComida.map((tipo) => {
                                          const comida = getComidaFromPlan(dia.id, tipo);
                                          return (
                                            <div key={tipo} className={`p-3 rounded-lg border ${
                                              comida 
                                                ? 'bg-white border-gray-200' 
                                                : 'bg-gray-50 border-gray-100 border-dashed'
                                            }`}>
                                              <div className={`font-medium capitalize text-sm ${
                                                comida ? 'text-gray-900' : 'text-gray-400'
                                              }`}>
                                                {tipo}
                                              </div>
                                              {comida ? (
                                                <>
                                                  <div className="text-gray-600 text-xs truncate">{comida.nombre}</div>
                                                  <div className="text-gray-500 text-xs">{comida.calorias} cal</div>
                                                </>
                                              ) : (
                                                <div className="text-gray-400 text-xs">No asignada</div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-12">
                              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <AlertCircle className="h-8 w-8 text-gray-400" />
                              </div>
                              <h4 className="font-semibold text-gray-900 mb-2">No hay comidas programadas</h4>
                              <p className="text-gray-600 text-sm">
                                Regresa al paso anterior para agregar comidas al plan
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                        </form>
                      </Form>
                    </div>
                  </div>
                </div>

              {/* Footer móvil moderno */}
              <div className="border-t bg-white p-4 flex-shrink-0">
                <div className="flex gap-3">
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(prev => prev - 1)}
                      className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Anterior
                    </button>
                  )}

                  {currentStep < totalSteps ? (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(prev => prev + 1)}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-purple-500 to-teal-400 text-white rounded-lg font-medium hover:from-purple-600 hover:to-teal-500 transition-all flex items-center justify-center gap-2"
                    >
                      Siguiente
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => dietForm.handleSubmit(onSubmit)()}
                      disabled={createDietMutation.isPending || planSemanal.size === 0}
                      className="flex-1 py-3 px-4 bg-gradient-to-r from-purple-500 to-teal-400 text-white rounded-lg font-medium hover:from-purple-600 hover:to-teal-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {createDietMutation.isPending ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                          Creando...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4" />
                          Crear Dieta
                        </>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar dieta mejorado */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0">
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="p-6 border-b bg-gradient-to-r from-primary/5 to-accent/5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg">Asignar Dieta a Usuarios</div>
                      <div className="text-sm text-muted-foreground font-normal">
                        "{selectedDiet?.nombre}"
                      </div>
                    </div>
                  </DialogTitle>
                </DialogHeader>

                {selectedDiet && (
                  <div className="mt-4 p-3 bg-white rounded-lg border">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1">
                          <Target className="h-4 w-4 text-primary" />
                          <span className="font-medium">{selectedDiet.objetivoCaloriasdiarias} cal/día</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-accent" />
                          <span>Plan semanal</span>
                        </div>
                      </div>
                      <Badge variant="secondary">
                        {selectedDiet.comidas ? 
                          (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length : 
                           JSON.parse(selectedDiet.comidas || '[]').length) : 0} comidas
                      </Badge>
                    </div>
                  </div>
                )}
              </div>

              {/* Contenido */}
              <div className="flex-1 overflow-y-auto p-6">
                <Form {...assignForm}>
                  <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-6">
                    {/* Selección múltiple de usuarios */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Seleccionar Usuarios</Label>
                        <div className="text-sm text-muted-foreground">
                          {Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario').length : 0} usuarios disponibles
                        </div>
                      </div>

                      {/* Lista de usuarios con checkboxes */}
                      <div className="space-y-2 max-h-[300px] overflow-y-auto border rounded-lg p-3">
                        {Array.isArray(usuarios) && usuarios.filter((u: any) => u.rol === 'usuario').length > 0 ? (
                          usuarios.filter((u: any) => u.rol === 'usuario').map((usuario: any) => (
                            <div key={usuario.id} className="flex items-center space-x-3 p-3 hover:bg-muted/30 rounded-lg transition-colors">
                              <input
                                type="checkbox"
                                id={`user-${usuario.id}`}
                                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    assignForm.setValue("usuarioId", usuario.id);
                                  }
                                }}
                              />
                              <label htmlFor={`user-${usuario.id}`} className="flex-1 cursor-pointer">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-medium">{usuario.nombre}</div>
                                    <div className="text-sm text-muted-foreground">{usuario.email}</div>
                                  </div>
                                  <div className="text-right text-xs text-muted-foreground">
                                    <div>Edad: {usuario.edad || 'N/A'}</div>
                                    <div>Objetivo: {usuario.objetivo || 'N/A'}</div>
                                  </div>
                                </div>
                              </label>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                            <h4 className="font-semibold mb-2">No hay usuarios disponibles</h4>
                            <p className="text-muted-foreground text-sm">
                              No tienes usuarios registrados para asignar esta dieta
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Opciones adicionales */}
                      <div className="space-y-3">
                        <FormField
                          control={assignForm.control}
                          name="fechaInicio"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Fecha de Inicio (Opcional)
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="date" 
                                  {...field}
                                  value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''}
                                  onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={assignForm.control}
                          name="fechaFin"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Fecha de Finalización (Opcional)
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  type="date" 
                                  {...field}
                                  value={field.value ? new Date(field.value).toISOString().split('T')[0] : ''}
                                  onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Resumen de asignación */}
                      <div className="p-4 bg-primary/5 rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-primary" />
                          Resumen de Asignación
                        </h4>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div>• Los usuarios recibirán notificación de la nueva dieta</div>
                          <div>• El plan estará disponible inmediatamente en su sección de nutrición</div>
                          <div>• Podrás hacer seguimiento del progreso desde el dashboard</div>
                        </div>
                      </div>
                    </div>
                  </form>
                </Form>
              </div>

              {/* Footer */}
              <div className="border-t p-6">
                <div className="flex justify-between gap-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAssignDialog(false)}
                    className="px-6"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                  <Button 
                    type="button" 
                    onClick={() => {
                      assignForm.setValue("dietaId", selectedDiet?.id);
                      assignForm.handleSubmit(onSubmitAssign)();
                    }}
                    disabled={assignDietMutation.isPending}
                    className="px-6 bg-primary hover:bg-primary/90"
                  >
                    {assignDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Asignar Dieta
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para ver detalles */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalles de la Dieta</DialogTitle>
              <DialogDescription>
                Plan semanal completo: {selectedDiet?.nombre}
              </DialogDescription>
            </DialogHeader>

            {selectedDiet && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <Target className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Objetivo Diario</p>
                    <p className="text-lg font-bold">{selectedDiet.objetivoCaloriasdiarias} cal</p>
                  </div>
                  <div className="text-center">
                    <Calendar className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Duración</p>
                    <p className="text-lg font-bold">7 días</p>
                  </div>
                  <div className="text-center">
                    <Utensils className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Total Comidas</p>
                    <p className="text-lg font-bold">
                      {selectedDiet.comidas ? 
                        (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas.length : 
                         JSON.parse(selectedDiet.comidas || '[]').length) : 0}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold mb-4">Plan Semanal Detallado</h4>
                  <div className="space-y-4">
                    {diasSemana.map((dia) => {
                      const comidasDelDia = selectedDiet.comidas ? 
                        (Array.isArray(selectedDiet.comidas) ? selectedDiet.comidas : 
                         JSON.parse(selectedDiet.comidas || '[]')).filter((c: any) => c.dia === dia.id) : [];

                      return (
                        <Card key={dia.id}>
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-center">
                              <h5 className="font-medium">{dia.nombre}</h5>
                              <Badge variant="outline">
                                {comidasDelDia.reduce((total: number, c: any) => total + (c.calorias || 0), 0)} cal
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent>
                            {comidasDelDia.length > 0 ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                {tiposComida.map((tipo) => {
                                  const comida = comidasDelDia.find((c: any) => c.tipo === tipo);
                                  return (
                                    <div key={tipo} className="p-3 border rounded-lg">
                                      <h6 className="font-medium capitalize mb-2">{tipo}</h6>
                                      {comida ? (
                                        <div className="text-sm space-y-1">
                                          <p className="font-medium">{comida.nombre}</p>
                                          <p className="text-muted-foreground">{comida.calorias} cal</p>
                                          <p className="text-xs text-muted-foreground">
                                            {comida.ingredientes?.length || 0} ingredientes
                                          </p>
                                        </div>
                                      ) : (
                                        <p className="text-xs text-muted-foreground">Sin asignar</p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-muted-foreground text-sm">No hay comidas programadas para este día</p>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}