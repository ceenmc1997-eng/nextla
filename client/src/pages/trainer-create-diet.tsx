
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDietaSchema, type InsertDieta } from "@shared/schema";

import MobileHeader from "@/components/mobile-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { 
  Plus, 
  Target,
  ChefHat,
  Apple,
  Calendar,
  Utensils,
  Clock,
  Save,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  AlertCircle,
  X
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
  dia: z.number().min(1).max(7)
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

export default function TrainerCreateDiet() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Form
  const dietForm = useForm<InsertDieta>({
    resolver: zodResolver(insertDietaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      comidas: []
    }
  });

  // Mutation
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
      setLocation("/trainer/nutrition");
    },
    onError: (error: any) => {
      toast({
        title: "❌ Error",
        description: error.message || "No se pudo crear la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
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

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setLocation("/trainer/nutrition")}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Volver
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Crear Nueva Dieta</h1>
                <p className="text-muted-foreground">Diseña un plan nutricional completo para tus clientes</p>
              </div>
            </div>
          </div>

          {/* Indicador de progreso */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium">Paso {currentStep} de {totalSteps}</span>
                <span className="text-xs text-muted-foreground">
                  {currentStep === 1 && "Información Básica"}
                  {currentStep === 2 && "Plan Semanal"}
                  {currentStep === 3 && "Resumen"}
                </span>
              </div>
              
              <div className="flex space-x-2">
                {Array.from({ length: totalSteps }, (_, i) => (
                  <div key={i + 1} className="flex-1 relative">
                    <div className={`h-2 rounded-full transition-all duration-300 ${
                      i + 1 <= currentStep 
                        ? 'bg-gradient-to-r from-primary to-accent' 
                        : 'bg-gray-200'
                    }`} />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Contenido del formulario */}
          <Form {...dietForm}>
            <form onSubmit={dietForm.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 1: Información básica */}
              {currentStep === 1 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Información Básica de la Dieta
                    </CardTitle>
                    <CardDescription>
                      Define los parámetros principales de tu plan nutricional
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <FormField
                          control={dietForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Apple className="h-4 w-4" />
                                Nombre de la Dieta
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Ej: Plan de Pérdida de Peso - Semana 1" 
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
                              <FormLabel className="flex items-center gap-2">
                                <Target className="h-4 w-4" />
                                Objetivo Calórico Diario
                              </FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input 
                                    type="number" 
                                    placeholder="2000" 
                                    className="pr-16"
                                    {...field}
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground text-sm">
                                    cal/día
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div>
                        <FormField
                          control={dietForm.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="flex items-center gap-2">
                                <Utensils className="h-4 w-4" />
                                Descripción del Plan
                              </FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                  className="min-h-[120px] resize-none"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Plantillas predefinidas */}
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <h4 className="font-medium mb-3 flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Plantillas Rápidas
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {[
                          { nombre: "Pérdida de Peso", calorias: 1800, desc: "Plan hipocalórico balanceado" },
                          { nombre: "Mantenimiento", calorias: 2200, desc: "Plan equilibrado estándar" },
                          { nombre: "Ganancia Muscular", calorias: 2800, desc: "Plan hipercalórico proteico" }
                        ].map((plantilla) => (
                          <Button
                            key={plantilla.nombre}
                            type="button"
                            variant="outline"
                            className="h-auto p-3 text-left justify-start"
                            onClick={() => {
                              dietForm.setValue("nombre", `Plan ${plantilla.nombre}`);
                              dietForm.setValue("objetivoCaloriasdiarias", plantilla.calorias);
                              dietForm.setValue("descripcion", plantilla.desc);
                            }}
                          >
                            <div>
                              <div className="font-medium text-sm">{plantilla.nombre}</div>
                              <div className="text-xs text-muted-foreground">{plantilla.calorias} cal/día</div>
                            </div>
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Step 2: Plan Semanal */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        Asignación Rápida por Días
                      </CardTitle>
                      <CardDescription>
                        Selecciona múltiples días para asignar automáticamente las 4 comidas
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
                        <div className="p-4 bg-muted/30 rounded-lg">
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
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Utensils className="h-5 w-5" />
                        Crear Comidas Individuales
                      </CardTitle>
                      <CardDescription>
                        O crea comidas específicas para días y tipos de comida
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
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
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Step 3: Resumen */}
              {currentStep === 3 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5" />
                      Resumen del Plan
                    </CardTitle>
                    <CardDescription>
                      Revisa y confirma tu plan nutricional antes de crearlo
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-lg text-sm">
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
                      <div className="space-y-3 max-h-96 overflow-y-auto">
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
                  </CardContent>
                </Card>
              )}
            </form>
          </Form>

          {/* Navegación entre pasos */}
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between gap-3">
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setLocation("/trainer/nutrition")}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancelar
                  </Button>

                  {currentStep > 1 && (
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => setCurrentStep(prev => prev - 1)}
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Anterior
                    </Button>
                  )}
                </div>

                <div className="flex gap-2">
                  {currentStep < totalSteps ? (
                    <Button 
                      type="button"
                      onClick={() => setCurrentStep(prev => prev + 1)}
                    >
                      Siguiente
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : (
                    <Button 
                      type="button" 
                      onClick={() => dietForm.handleSubmit(onSubmit)()}
                      disabled={createDietMutation.isPending || planSemanal.size === 0}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {createDietMutation.isPending ? (
                        <>
                          <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                          Creando...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Crear Dieta
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
