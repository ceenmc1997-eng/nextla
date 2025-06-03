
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
  Check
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
    queryFn: () => apiRequest("/api/dietas"),
    enabled: !!user && user.rol === "entrenador",
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: (failureCount, error) => {
      console.log(`Query failed ${failureCount} times:`, error);
      return failureCount < 2;
    },
    onError: (error) => {
      console.error("Error loading dietas:", error);
      toast({
        title: "Error al cargar dietas",
        description: "No se pudieron cargar las dietas. Por favor recarga la página.",
        variant: "destructive"
      });
    }
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
    enabled: !!user && user.rol === "entrenador",
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error) => {
      console.log(`Query failed ${failureCount} times:`, error);
      return failureCount < 2;
    },
    onError: (error) => {
      console.error("Error loading usuarios:", error);
    }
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
      return await apiRequest("/api/dietas", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          comidas: comidasArray
        })
      });
    },
    onSuccess: () => {
      toast({
        title: "✅ Dieta creada",
        description: "La dieta semanal ha sido creada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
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
          apiRequest("/api/dietas/asignar", {
            method: "POST",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          })
        );
        return Promise.all(promises);
      } else {
        // Asignación individual
        return await apiRequest("/api/dietas/asignar", {
          method: "POST",
          body: JSON.stringify(data)
        });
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

  const assignToSelectedDays = () => {
    if (!currentComida.nombre || !currentComida.tipo || selectedDays.length === 0) {
      toast({
        title: "⚠️ Datos incompletos",
        description: "Por favor completa todos los campos y selecciona al menos un día",
        variant: "destructive"
      });
      return;
    }

    const newPlan = new Map(planSemanal);
    const diasTexto = selectedDays.map(dia => diasSemana.find(d => d.id === dia)?.nombre).join(", ");

    selectedDays.forEach(dia => {
      tiposComida.forEach(tipoComida => {
        const key = `${dia}-${tipoComida}`;
        const comidaCompleta = {
          ...currentComida,
          calorias: currentComida.calorias || 0,
          proteinas: currentComida.proteinas || 0,
          carbohidratos: currentComida.carbohidratos || 0,
          grasas: currentComida.grasas || 0,
          ingredientes: currentComida.ingredientes || [],
          instrucciones: currentComida.instrucciones || "",
          dia: dia,
          tipo: tipoComida
        } as z.infer<typeof comidaSchema>;

        newPlan.set(key, comidaCompleta);
      });
    });

    setPlanSemanal(newPlan);

    // Reset form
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
    setSelectedDays([]);

    toast({
      title: "✅ Plan asignado",
      description: `Se ha asignado el plan completo (4 comidas) para: ${diasTexto}`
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

        {/* Dialog para crear dieta */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="w-[100vw] h-[100vh] max-w-none max-h-none rounded-none p-0 gap-0 sm:w-[95vw] sm:max-w-4xl sm:h-[95vh] sm:max-h-[95vh] sm:rounded-lg">
            <div className="flex flex-col h-full">
              {/* Header fijo con mejoras móviles */}
              <div className="p-3 sm:p-6 border-b bg-gradient-to-r from-primary/5 to-accent/5 pt-12 sm:pt-6 flex-shrink-0">
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <DialogTitle className="flex items-center gap-2 text-base sm:text-xl">
                      <div className="w-6 h-6 sm:w-8 sm:h-8 bg-primary rounded-full flex items-center justify-center">
                        <ChefHat className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                      </div>
                      <span className="text-sm sm:text-base">Crear Nueva Dieta Semanal</span>
                    </DialogTitle>
                    <button
                      onClick={resetForm}
                      className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-all duration-200"
                    >
                      <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
                    </button>
                  </div>
                  <DialogDescription className="text-xs sm:text-sm mt-2">
                    Paso {currentStep} de {totalSteps} - Diseña un plan nutricional completo para tus clientes
                  </DialogDescription>
                </DialogHeader>
                
                {/* Indicador de progreso optimizado para móviles */}
                <div className="flex mt-3 sm:mt-4 space-x-1 sm:space-x-2">
                  {Array.from({ length: totalSteps }, (_, i) => (
                    <div key={i + 1} className="flex-1 relative">
                      <div className={`h-2 sm:h-3 rounded-full transition-all duration-300 ${
                        i + 1 <= currentStep 
                          ? 'bg-gradient-to-r from-primary to-accent' 
                          : 'bg-gray-200'
                      }`} />
                      <div className={`absolute -top-0.5 sm:-top-1 -right-0.5 sm:-right-1 w-3 h-3 sm:w-5 sm:h-5 rounded-full border-1 sm:border-2 transition-all duration-300 ${
                        i + 1 <= currentStep 
                          ? 'bg-primary border-white' 
                          : 'bg-gray-200 border-gray-300'
                      }`}>
                        {i + 1 < currentStep && (
                          <Check className="w-2 h-2 sm:w-3 sm:h-3 text-white absolute top-0.5 left-0.5" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Títulos de pasos responsivos */}
                <div className="flex justify-between mt-2 text-[10px] sm:text-xs text-muted-foreground">
                  <span className={currentStep >= 1 ? "text-primary font-medium" : ""}>Información</span>
                  <span className={currentStep >= 2 ? "text-primary font-medium" : ""}>Plan Semanal</span>
                  <span className={currentStep >= 3 ? "text-primary font-medium" : ""}>Resumen</span>
                </div>
              </div>

              {/* Contenido scrolleable con mejor padding móvil */}
              <div 
                className="flex-1 overflow-y-auto min-h-0 scrollbar-hide" 
                style={{ 
                  WebkitOverflowScrolling: 'touch', 
                  overscrollBehavior: 'contain',
                  touchAction: 'pan-y',
                  transform: 'translateZ(0)',
                  willChange: 'scroll-position'
                }}
              >
                <div className="p-3 sm:p-6">
                  <Form {...dietForm}>
                    <form onSubmit={dietForm.handleSubmit(onSubmit)} className="space-y-6">
                      {/* Step 1: Información básica optimizada para móviles */}
                      {currentStep === 1 && (
                        <div className="space-y-4 sm:space-y-6">
                          <div className="text-center">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-primary to-accent rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                              <Target className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                            </div>
                            <h3 className="text-lg sm:text-xl font-bold mb-2">Información Básica de la Dieta</h3>
                            <p className="text-sm sm:text-base text-muted-foreground">Define los parámetros principales de tu plan nutricional</p>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-4 sm:gap-6 sm:grid-cols-2">
                            <div className="space-y-3 sm:space-y-4">
                              <FormField
                                control={dietForm.control}
                                name="nombre"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2 text-sm">
                                      <Apple className="h-3 w-3 sm:h-4 sm:w-4" />
                                      Nombre de la Dieta
                                    </FormLabel>
                                    <FormControl>
                                      <Input 
                                        placeholder="Ej: Plan de Pérdida de Peso - Semana 1" 
                                        className="h-10 sm:h-12 text-sm"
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
                                    <FormLabel className="flex items-center gap-2 text-sm">
                                      <Target className="h-3 w-3 sm:h-4 sm:w-4" />
                                      Objetivo Calórico Diario
                                    </FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <Input 
                                          type="number" 
                                          placeholder="2000" 
                                          className="h-10 sm:h-12 pr-12 sm:pr-16 text-sm"
                                          {...field}
                                          onChange={(e) => field.onChange(Number(e.target.value))}
                                        />
                                        <span className="absolute right-2 sm:right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-xs sm:text-sm">
                                          cal/día
                                        </span>
                                      </div>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <div className="space-y-3 sm:space-y-4">
                              <FormField
                                control={dietForm.control}
                                name="descripcion"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2 text-sm">
                                      <Utensils className="h-3 w-3 sm:h-4 sm:w-4" />
                                      Descripción del Plan
                                    </FormLabel>
                                    <FormControl>
                                      <Textarea 
                                        placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                        className="min-h-[80px] sm:min-h-[120px] resize-none text-sm"
                                        {...field}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                          </div>

                          {/* Plantillas predefinidas optimizadas para móviles */}
                          <div className="p-3 sm:p-4 bg-muted/30 rounded-lg">
                            <h4 className="font-medium mb-2 sm:mb-3 flex items-center gap-2 text-sm">
                              <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
                              Plantillas Rápidas
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                              {[
                                { nombre: "Pérdida de Peso", calorias: 1800, desc: "Plan hipocalórico balanceado" },
                                { nombre: "Mantenimiento", calorias: 2200, desc: "Plan equilibrado estándar" },
                                { nombre: "Ganancia Muscular", calorias: 2800, desc: "Plan hipercalórico proteico" }
                              ].map((plantilla) => (
                                <Button
                                  key={plantilla.nombre}
                                  type="button"
                                  variant="outline"
                                  className="h-auto p-2 sm:p-3 text-left justify-start"
                                  onClick={() => {
                                    dietForm.setValue("nombre", `Plan ${plantilla.nombre}`);
                                    dietForm.setValue("objetivoCaloriasdiarias", plantilla.calorias);
                                    dietForm.setValue("descripcion", plantilla.desc);
                                  }}
                                >
                                  <div>
                                    <div className="font-medium text-xs sm:text-sm">{plantilla.nombre}</div>
                                    <div className="text-xs text-muted-foreground">{plantilla.calorias} cal/día</div>
                                  </div>
                                </Button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 2: Asignación rápida de días */}
                      {currentStep === 2 && (
                        <div className="space-y-4 min-h-0 flex flex-col">
                          <div className="flex-shrink-0">
                            <h3 className="text-lg font-semibold">Asignación Rápida</h3>
                            <p className="text-muted-foreground text-sm">
                              Selecciona múltiples días para asignar automáticamente las 4 comidas
                            </p>
                          </div>
                          
                          <div className="grid grid-cols-7 gap-2 flex-shrink-0">
                            {diasSemana.map((dia) => (
                              <Button
                                key={dia.id}
                                type="button"
                                variant={selectedDays.includes(dia.id) ? "default" : "outline"}
                                size="sm"
                                onClick={() => toggleDaySelection(dia.id)}
                                className="text-xs h-auto py-3 px-1"
                              >
                                <div className="text-center">
                                  <div className="font-medium">{dia.nombre.slice(0, 3)}</div>
                                  <div className="text-[10px] opacity-75">{dia.id}</div>
                                </div>
                              </Button>
                            ))}
                          </div>
                          
                          {selectedDays.length > 0 && (
                            <Card className="p-4 bg-muted/30 flex-shrink-0">
                              <div className="text-sm mb-3">
                                <span className="font-medium">{selectedDays.length} días seleccionados:</span>
                                <div className="text-muted-foreground">
                                  {selectedDays.map(id => diasSemana.find(d => d.id === id)?.nombre).join(", ")}
                                </div>
                              </div>
                              <Button 
                                type="button" 
                                size="sm"
                                onClick={assignToSelectedDays}
                                className="w-full bg-green-600 hover:bg-green-700"
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Asignar Plan Completo a Días Seleccionados
                              </Button>
                            </Card>
                          )}

                          <Separator className="flex-shrink-0" />

                          {/* Formulario de comida individual */}
                          <div className="space-y-4 flex-1 overflow-y-auto min-h-0" style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
                            <h4 className="font-medium">O crea comidas individuales</h4>
                            
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-sm font-medium">Día</Label>
                                <Select
                                  value={activeDay.toString()}
                                  onValueChange={(value) => setActiveDay(Number(value))}
                                >
                                  <SelectTrigger className="mt-1">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {diasSemana.map((dia) => (
                                      <SelectItem key={dia.id} value={dia.id.toString()}>
                                        {dia.nombre}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              <div>
                                <Label className="text-sm font-medium">Tipo de Comida</Label>
                                <Select
                                  value={activeMealType}
                                  onValueChange={(value) => {
                                    setActiveMealType(value as any);
                                    setCurrentComida(prev => ({ ...prev, tipo: value as any }));
                                  }}
                                >
                                  <SelectTrigger className="mt-1">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="desayuno">🌅 Desayuno</SelectItem>
                                    <SelectItem value="almuerzo">🌞 Almuerzo</SelectItem>
                                    <SelectItem value="merienda">🥨 Merienda</SelectItem>
                                    <SelectItem value="cena">🌙 Cena</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            <div>
                              <Label className="text-sm font-medium">Nombre de la Comida</Label>
                              <Input
                                value={currentComida.nombre || ""}
                                onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                                placeholder="Ej: Ensalada de pollo a la plancha"
                                className="mt-1"
                              />
                            </div>

                            <div>
                              <Label className="text-sm font-medium mb-2 block">Información Nutricional</Label>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label className="text-xs text-muted-foreground">Calorías</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.calorias || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                                    placeholder="0"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Proteínas (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.proteinas || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                                    placeholder="0"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Carbohidratos (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.carbohidratos || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                                    placeholder="0"
                                  />
                                </div>
                                <div>
                                  <Label className="text-xs text-muted-foreground">Grasas (g)</Label>
                                  <Input
                                    type="number"
                                    value={currentComida.grasas || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                                    placeholder="0"
                                  />
                                </div>
                              </div>
                            </div>

                            <div>
                              <Label className="text-sm font-medium">Ingredientes</Label>
                              <div className="flex gap-2 mb-2 mt-1">
                                <Input
                                  value={ingredienteActual}
                                  onChange={(e) => setIngredienteActual(e.target.value)}
                                  placeholder="Agregar ingrediente..."
                                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addIngrediente())}
                                />
                                <Button type="button" onClick={addIngrediente} size="sm">
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                              {currentComida.ingredientes && currentComida.ingredientes.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {currentComida.ingredientes.map((ingrediente, index) => (
                                    <Badge key={index} variant="secondary" className="text-xs">
                                      {ingrediente}
                                      <button
                                        type="button"
                                        onClick={() => removeIngrediente(index)}
                                        className="ml-1 text-red-500 hover:text-red-700"
                                      >
                                        ×
                                      </button>
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div>
                              <Label className="text-sm font-medium">Instrucciones</Label>
                              <Textarea
                                value={currentComida.instrucciones || ""}
                                onChange={(e) => setCurrentComida(prev => ({ ...prev, instrucciones: e.target.value }))}
                                placeholder="Instrucciones de preparación..."
                                rows={3}
                                className="mt-1"
                              />
                            </div>

                            <Button 
                              type="button" 
                              onClick={saveComidaToPlan} 
                              className="w-full"
                            >
                              <Save className="h-4 w-4 mr-2" />
                              Agregar Comida al Plan
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Step 3: Resumen */}
                      {currentStep === 3 && (
                        <div className="space-y-4 h-full flex flex-col min-h-0">
                          <div className="flex-shrink-0">
                            <h3 className="text-lg font-semibold">Resumen del Plan</h3>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg text-sm flex-shrink-0">
                            <div className="text-center">
                              <div className="font-semibold text-lg">{planSemanal.size}</div>
                              <div className="text-muted-foreground">Comidas programadas</div>
                            </div>
                            <div className="text-center">
                              <div className="font-semibold text-lg">{getTotalCaloriasSemana()}</div>
                              <div className="text-muted-foreground">Cal total/semana</div>
                            </div>
                          </div>

                          {planSemanal.size > 0 ? (
                            <div className="space-y-3 flex-1 overflow-y-auto min-h-0 pr-2" style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
                              {diasSemana.map((dia) => {
                                const comidasDelDia = tiposComida.filter(tipo => getComidaFromPlan(dia.id, tipo));
                                if (comidasDelDia.length === 0) return null;
                                
                                return (
                                  <Card key={dia.id} className="p-3">
                                    <div className="flex justify-between items-center mb-2">
                                      <h4 className="font-medium text-sm">{dia.nombre}</h4>
                                      <Badge variant="outline" className="text-xs">
                                        {getTotalCaloriasDia(dia.id)} cal
                                      </Badge>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                      {comidasDelDia.map((tipo) => {
                                        const comida = getComidaFromPlan(dia.id, tipo);
                                        return (
                                          <div key={tipo} className="p-2 bg-muted/30 rounded">
                                            <div className="font-medium capitalize">{tipo}</div>
                                            <div className="text-muted-foreground">{comida?.nombre}</div>
                                            <div className="text-muted-foreground">{comida?.calorias} cal</div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </Card>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="text-center py-8">
                              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                              <h4 className="font-semibold mb-2">No hay comidas programadas</h4>
                              <p className="text-muted-foreground text-sm">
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

              {/* Footer fijo optimizado para móviles */}
              <div className="border-t p-3 sm:p-6 flex-shrink-0 bg-white">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex gap-2 order-2 sm:order-1">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={resetForm}
                      size="sm"
                      className="flex-1 sm:flex-none h-10 sm:h-auto"
                    >
                      <X className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                      <span className="text-xs sm:text-sm">Cancelar</span>
                    </Button>
                    
                    {currentStep > 1 && (
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => setCurrentStep(prev => prev - 1)}
                        size="sm"
                        className="flex-1 sm:flex-none h-10 sm:h-auto"
                      >
                        <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                        <span className="text-xs sm:text-sm">Anterior</span>
                      </Button>
                    )}
                  </div>

                  <div className="flex gap-2 order-1 sm:order-2">
                    {currentStep < totalSteps ? (
                      <Button 
                        type="button"
                        onClick={() => setCurrentStep(prev => prev + 1)}
                        size="sm"
                        className="flex-1 sm:flex-none h-10 sm:h-auto"
                      >
                        <span className="text-xs sm:text-sm">Siguiente</span>
                        <ArrowRight className="h-3 w-3 sm:h-4 sm:w-4 ml-1 sm:ml-2" />
                      </Button>
                    ) : (
                      <Button 
                        type="button" 
                        onClick={() => dietForm.handleSubmit(onSubmit)()}
                        disabled={createDietMutation.isPending || planSemanal.size === 0}
                        size="sm"
                        className="flex-1 sm:flex-none h-10 sm:h-auto"
                      >
                        {createDietMutation.isPending ? (
                          <>
                            <div className="animate-spin w-3 h-3 sm:w-4 sm:h-4 border-2 border-white border-t-transparent rounded-full mr-1 sm:mr-2"></div>
                            <span className="text-xs sm:text-sm">Creando...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                            <span className="text-xs sm:text-sm">Crear Dieta</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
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
