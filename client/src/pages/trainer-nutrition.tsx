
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
  AlertCircle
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
  
  // Estados para la creación de dietas
  const [activeDay, setActiveDay] = useState(1);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [planSemanal, setPlanSemanal] = useState<Map<string, z.infer<typeof comidaSchema>>>(new Map());
  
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
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutos
    retry: 2
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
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
      return await apiRequest("/api/dietas/asignar", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "✅ Dieta asignada",
        description: "La dieta ha sido asignada exitosamente al usuario"
      });
      setShowAssignDialog(false);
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
          <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Crear Nueva Dieta Semanal
              </DialogTitle>
              <DialogDescription>
                Diseña un plan nutricional completo para toda la semana
              </DialogDescription>
            </DialogHeader>

            <Form {...dietForm}>
              <form onSubmit={dietForm.handleSubmit(onSubmit)} className="space-y-6">
                {/* Información básica */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={dietForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de la Dieta</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Plan de Pérdida de Peso - Semana 1" {...field} />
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
                          placeholder="Describe los objetivos y características de esta dieta semanal..."
                          className="min-h-[80px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Planificador semanal */}
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Planificador Semanal</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{planSemanal.size} comidas programadas</span>
                      <span>{getTotalCaloriasSemana()} cal total/semana</span>
                    </div>
                  </div>

                  {/* Selector múltiple de días */}
                  <Card className="border-primary/20 bg-primary/5">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Asignación Rápida de Días
                      </CardTitle>
                      <CardDescription>
                        Selecciona múltiples días para asignar automáticamente las 4 comidas (desayuno, almuerzo, merienda, cena)
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-7 gap-2">
                        {diasSemana.map((dia) => (
                          <Button
                            key={dia.id}
                            type="button"
                            variant={selectedDays.includes(dia.id) ? "default" : "outline"}
                            size="sm"
                            onClick={() => toggleDaySelection(dia.id)}
                            className="text-xs h-auto py-2 px-1"
                          >
                            <div className="text-center">
                              <div className="font-medium">{dia.nombre.slice(0, 3)}</div>
                              <div className="text-[10px] opacity-75">{dia.id}</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                      
                      {selectedDays.length > 0 && (
                        <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div className="text-sm">
                            <span className="font-medium">{selectedDays.length} días seleccionados:</span>
                            <div className="text-muted-foreground">
                              {selectedDays.map(id => diasSemana.find(d => d.id === id)?.nombre).join(", ")}
                            </div>
                          </div>
                          <Button 
                            type="button" 
                            size="sm"
                            onClick={assignToSelectedDays}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Asignar Plan Completo
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Separator />

                  <Tabs value={activeDay.toString()} onValueChange={(value) => setActiveDay(Number(value))}>
                    <TabsList className="grid w-full grid-cols-7">
                      {diasSemana.map((dia) => (
                        <TabsTrigger key={dia.id} value={dia.id.toString()} className="text-xs">
                          <div className="text-center">
                            <div>{dia.nombre.slice(0, 3)}</div>
                            <div className="text-[10px] opacity-75">
                              {tiposComida.filter(tipo => getComidaFromPlan(dia.id, tipo)).length}/4
                            </div>
                          </div>
                        </TabsTrigger>
                      ))}
                    </TabsList>

                    {diasSemana.map((dia) => (
                      <TabsContent key={dia.id} value={dia.id.toString()} className="space-y-4">
                        <div className="flex justify-between items-center">
                          <h4 className="font-medium">{dia.nombre}</h4>
                          <Badge variant="outline">
                            {getTotalCaloriasDia(dia.id)} cal
                          </Badge>
                        </div>

                        {/* Grid de comidas del día */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                          {tiposComida.map((tipo) => {
                            const comida = getComidaFromPlan(dia.id, tipo);
                            return (
                              <Card key={tipo} className={`border-2 ${activeMealType === tipo && activeDay === dia.id ? 'border-primary' : 'border-gray-200'}`}>
                                <CardContent className="p-3">
                                  <div className="flex justify-between items-center mb-2">
                                    <h5 className="font-medium capitalize">{tipo}</h5>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        setActiveDay(dia.id);
                                        setActiveMealType(tipo);
                                        setCurrentComida(prev => ({ ...prev, dia: dia.id, tipo }));
                                      }}
                                    >
                                      {comida ? <Edit className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                                    </Button>
                                  </div>
                                  {comida ? (
                                    <div className="text-xs space-y-1">
                                      <p className="font-medium">{comida.nombre}</p>
                                      <p className="text-muted-foreground">{comida.calorias} cal</p>
                                      <p className="text-muted-foreground">{comida.ingredientes.length} ingredientes</p>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="w-full mt-2"
                                        onClick={() => removeComidaFromPlan(dia.id, tipo)}
                                      >
                                        <Trash2 className="h-3 w-3 mr-1" />
                                        Eliminar
                                      </Button>
                                    </div>
                                  ) : (
                                    <p className="text-xs text-muted-foreground">Sin comida asignada</p>
                                  )}
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>

                        {/* Formulario de comida activa */}
                        {activeDay === dia.id && (
                          <Card className="border-primary/50 bg-gradient-to-br from-blue-50/50 to-green-50/50">
                            <CardHeader>
                              <CardTitle className="text-base flex items-center gap-2">
                                <Utensils className="h-4 w-4" />
                                Comida Individual - {dia.nombre}
                              </CardTitle>
                              <CardDescription>
                                Crea una comida específica para un día y tipo de comida
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-sm font-medium">Nombre de la Comida *</Label>
                                  <Input
                                    value={currentComida.nombre || ""}
                                    onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                                    placeholder="Ej: Ensalada de pollo a la plancha"
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label className="text-sm font-medium">Tipo de Comida *</Label>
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

                              <div className="space-y-4">
                                <div>
                                  <Label className="text-sm font-medium mb-2 block">Información Nutricional</Label>
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">Calorías *</Label>
                                      <Input
                                        type="number"
                                        value={currentComida.calorias || ""}
                                        onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                                        placeholder="0"
                                        className="text-center"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">Proteínas (g)</Label>
                                      <Input
                                        type="number"
                                        value={currentComida.proteinas || ""}
                                        onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                                        placeholder="0"
                                        className="text-center"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">Carbohidratos (g)</Label>
                                      <Input
                                        type="number"
                                        value={currentComida.carbohidratos || ""}
                                        onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                                        placeholder="0"
                                        className="text-center"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-xs text-muted-foreground">Grasas (g)</Label>
                                      <Input
                                        type="number"
                                        value={currentComida.grasas || ""}
                                        onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                                        placeholder="0"
                                        className="text-center"
                                      />
                                    </div>
                                  </div>
                                </div>

                                <div>
                                  <Label className="text-sm font-medium">Ingredientes</Label>
                                  <div className="flex gap-2 mb-3 mt-1">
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
                                        <Badge key={index} variant="secondary" className="flex items-center gap-1 py-1">
                                          {ingrediente}
                                          <button
                                            type="button"
                                            onClick={() => removeIngrediente(index)}
                                            className="ml-1 text-red-500 hover:text-red-700 text-sm"
                                          >
                                            ×
                                          </button>
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <Label className="text-sm font-medium">Instrucciones de Preparación</Label>
                                <Textarea
                                  value={currentComida.instrucciones || ""}
                                  onChange={(e) => setCurrentComida(prev => ({ ...prev, instrucciones: e.target.value }))}
                                  placeholder="Describe paso a paso cómo preparar esta comida..."
                                  rows={3}
                                  className="mt-1"
                                />
                              </div>

                              <div className="flex gap-3 pt-2">
                                <Button 
                                  type="button" 
                                  onClick={saveComidaToPlan} 
                                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                                >
                                  <Save className="h-4 w-4 mr-2" />
                                  Guardar Comida Individual
                                </Button>
                                <Button 
                                  type="button" 
                                  variant="outline"
                                  onClick={() => setCurrentComida({
                                    tipo: activeMealType,
                                    calorias: 0,
                                    proteinas: 0,
                                    carbohidratos: 0,
                                    grasas: 0,
                                    ingredientes: [],
                                    nombre: "",
                                    instrucciones: "",
                                    dia: activeDay
                                  })}
                                  className="px-6"
                                >
                                  <X className="h-4 w-4 mr-2" />
                                  Limpiar
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        )}
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createDietMutation.isPending}>
                    {createDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Creando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Crear Dieta Semanal
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar dieta */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Asignar Dieta Semanal</DialogTitle>
              <DialogDescription>
                Asigna "{selectedDiet?.nombre}" a un usuario
              </DialogDescription>
            </DialogHeader>

            <Form {...assignForm}>
              <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-4">
                <FormField
                  control={assignForm.control}
                  name="usuarioId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Seleccionar Usuario</FormLabel>
                      <Select onValueChange={(value) => field.onChange(Number(value))}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona un usuario" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario').map((usuario: any) => (
                            <SelectItem key={usuario.id} value={usuario.id.toString()}>
                              <div className="flex items-center gap-2">
                                <span>{usuario.nombre}</span>
                                <span className="text-muted-foreground text-sm">({usuario.email})</span>
                              </div>
                            </SelectItem>
                          )) : (
                            <SelectItem value="" disabled>No hay usuarios disponibles</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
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
                    {assignDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <Users className="h-4 w-4 mr-2" />
                        Asignar Dieta
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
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
