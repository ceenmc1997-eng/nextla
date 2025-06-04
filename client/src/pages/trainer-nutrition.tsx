import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
// Removed insertDietaSchema and InsertDieta imports since we're using manual validation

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
  dia: z.number().min(1).max(7),
  ingredientes: z.array(z.string()).optional(),
  instrucciones: z.string().optional()
});

type Comida = z.infer<typeof comidaSchema>;

export default function TrainerNutrition() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados principales
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  // Estados del modal de creación
  const [currentStep, setCurrentStep] = useState(1);
  const [planSemanal, setPlanSemanal] = useState<Map<string, Comida>>(new Map());
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [activeDay, setActiveDay] = useState(1);
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [currentComida, setCurrentComida] = useState<Partial<Comida>>({
    dia: 1,
    tipo: "desayuno",
    calorias: 0,
    proteinas: 0,
    carbohidratos: 0,
    grasas: 0,
    ingredientes: []
  });
  const [ingredienteActual, setIngredienteActual] = useState("");

  // Días de la semana
  const diasSemana = [
    { id: 1, nombre: "Lunes" },
    { id: 2, nombre: "Martes" },
    { id: 3, nombre: "Miércoles" },
    { id: 4, nombre: "Jueves" },
    { id: 5, nombre: "Viernes" },
    { id: 6, nombre: "Sábado" },
    { id: 7, nombre: "Domingo" }
  ];

  // Formulario
  const dietForm = useForm({
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "",
      calorias_diarias: 2000,
      creador_id: user?.id || 0,
      comidas: []
    }
  });

  // Queries
  const { data: dietas, isLoading } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: !!user?.id
  });

  const { data: usuarios } = useQuery({
    queryKey: ["/api/users"],
    enabled: !!user?.id && showAssignDialog
  });

  // Mutations
  const createDietMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log("Enviando datos a la API:", data);
      return await apiRequest("/api/dietas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
    },
    onSuccess: (result) => {
      console.log("Dieta creada exitosamente:", result);
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      toast({
        title: "Dieta creada exitosamente",
        description: "El plan nutricional ha sido guardado correctamente"
      });
      resetForm();
      setShowCreateDialog(false);
    },
    onError: (error: any) => {
      console.error("Error al crear dieta:", error);
      toast({
        title: "Error al crear la dieta",
        description: error.message || "Hubo un problema al guardar el plan",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
  const resetForm = () => {
    setCurrentStep(1);
    setPlanSemanal(new Map());
    setSelectedDays([]);
    setCurrentComida({
      dia: 1,
      tipo: "desayuno",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: []
    });
    setIngredienteActual("");
    dietForm.reset();
  };

  const saveComidaToPlan = () => {
    if (!currentComida.nombre || !currentComida.calorias) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa el nombre y las calorías",
        variant: "destructive"
      });
      return;
    }

    const key = `${currentComida.dia}-${currentComida.tipo}`;
    const comidaCompleta: Comida = {
      nombre: currentComida.nombre || "",
      tipo: currentComida.tipo || "desayuno",
      calorias: currentComida.calorias || 0,
      proteinas: currentComida.proteinas || 0,
      carbohidratos: currentComida.carbohidratos || 0,
      grasas: currentComida.grasas || 0,
      dia: currentComida.dia || 1,
      ingredientes: currentComida.ingredientes || [],
      instrucciones: currentComida.instrucciones || ""
    };

    setPlanSemanal(prev => new Map(prev.set(key, comidaCompleta)));
    setCurrentComida({
      dia: activeDay,
      tipo: activeMealType,
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: []
    });

    toast({
      title: "Comida agregada",
      description: `Se agregó ${comidaCompleta.nombre} al plan`
    });
  };

  const removeComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    setPlanSemanal(prev => {
      const newMap = new Map(prev);
      newMap.delete(key);
      return newMap;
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

  const getTotalCaloriasSemana = () => {
    return Array.from(planSemanal.values())
      .reduce((total, comida) => total + comida.calorias, 0);
  };

  const onSubmit = (data: any) => {
    const comidasArray = Array.from(planSemanal.values());
    
    const dietaData = {
      ...data,
      creador_id: user?.id || 0,
      comidas: comidasArray
    };

    console.log("Enviando datos de dieta:", dietaData);
    createDietMutation.mutate(dietaData);
  };

  const createCompleteWeekPlan = () => {
    if (selectedDays.length === 0) {
      toast({
        title: "Selecciona días",
        description: "Elige al menos un día para crear el plan",
        variant: "destructive"
      });
      return;
    }

    const baseComidas = [
      { tipo: "desayuno" as const, nombre: "Desayuno balanceado", calorias: 400, proteinas: 25, carbohidratos: 40, grasas: 15 },
      { tipo: "almuerzo" as const, nombre: "Almuerzo nutritivo", calorias: 600, proteinas: 35, carbohidratos: 60, grasas: 20 },
      { tipo: "merienda" as const, nombre: "Merienda saludable", calorias: 200, proteinas: 10, carbohidratos: 25, grasas: 8 },
      { tipo: "cena" as const, nombre: "Cena ligera", calorias: 500, proteinas: 30, carbohidratos: 45, grasas: 18 }
    ];

    selectedDays.forEach(dia => {
      baseComidas.forEach(comida => {
        const key = `${dia}-${comida.tipo}`;
        const comidaCompleta: Comida = {
          ...comida,
          dia,
          ingredientes: [],
          instrucciones: ""
        };
        setPlanSemanal(prev => new Map(prev.set(key, comidaCompleta)));
      });
    });

    toast({
      title: "Plan creado",
      description: `Se creó un plan completo para ${selectedDays.length} días`
    });
  };

  if (!user) {
    setLocation("/auth");
    return null;
  }

  const dietasToShow = Array.isArray(dietas) 
    ? dietas.filter((dieta: any) => {
        const matchesSearch = dieta.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            dieta.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesFilter = filterStatus === "all" || dieta.estado === filterStatus;
        return matchesSearch && matchesFilter;
      })
    : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader 
        title="Nutrición" 
        subtitle="Gestiona planes nutricionales" 
        showBack={false}
      />
      
      <main className="pt-16 pb-20 px-4">
        {/* Header section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Planes Nutricionales</h1>
              <p className="text-gray-600">Crea y gestiona dietas personalizadas</p>
            </div>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nueva Dieta
            </Button>
          </div>

          {/* Search and filters */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Buscar dietas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[140px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="activa">Activas</SelectItem>
                <SelectItem value="inactiva">Inactivas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Dietas grid */}
        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-white rounded-lg animate-pulse" />
            ))}
          </div>
        ) : dietasToShow.length > 0 ? (
          <div className="grid gap-4">
            {dietasToShow.map((dieta: any) => (
              <Card key={dieta.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center">
                          <Apple className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{dieta.nombre}</h3>
                          <p className="text-sm text-gray-600">{dieta.calorias_diarias} cal/día</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{dieta.descripcion}</p>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs">
                          {dieta.objetivo}
                        </Badge>
                        <Badge variant={dieta.estado === 'activa' ? 'default' : 'secondary'} className="text-xs">
                          {dieta.estado}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedDiet(dieta);
                          setShowDetailsDialog(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedDiet(dieta);
                          setShowAssignDialog(true);
                        }}
                      >
                        <Users className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ChefHat className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay dietas</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm ? "No se encontraron dietas que coincidan con tu búsqueda" : "Crea tu primera dieta personalizada"}
            </p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
            >
              <Plus className="h-4 w-4 mr-2" />
              Crear Primera Dieta
            </Button>
          </div>
        )}

        {/* Dialog para crear dieta - Versión móvil optimizada */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="w-full h-full max-w-none max-h-none m-0 p-0 rounded-none overflow-hidden">
            <div className="flex flex-col h-full">
              {/* Header sticky optimizado para móvil */}
              <div className="sticky top-0 z-10 bg-gradient-to-r from-purple-500 to-teal-400 text-white p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                      <ChefHat className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold">Crear Nueva Dieta Semanal</h2>
                      <p className="text-white/80 text-sm">Paso {currentStep} de 3 - Diseña un plan nutricional completo para tus clientes</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCreateDialog(false)}
                    className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Progress bar mejorado */}
                <div className="flex items-center gap-2 mb-4">
                  {[1, 2, 3].map((step) => (
                    <div key={step} className="flex items-center flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                        currentStep >= step 
                          ? 'bg-white text-purple-600' 
                          : 'bg-white/20 text-white/60'
                      }`}>
                        {currentStep > step ? <Check className="h-4 w-4" /> : step}
                      </div>
                      {step < 3 && (
                        <div className={`flex-1 h-2 mx-2 rounded-full transition-all ${
                          currentStep > step ? 'bg-white' : 'bg-white/20'
                        }`} />
                      )}
                    </div>
                  ))}
                </div>

                {/* Step labels */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className={`text-center ${currentStep === 1 ? 'text-white font-medium' : 'text-white/70'}`}>
                    Información
                  </div>
                  <div className={`text-center ${currentStep === 2 ? 'text-white font-medium' : 'text-white/70'}`}>
                    Plan Semanal
                  </div>
                  <div className={`text-center ${currentStep === 3 ? 'text-white font-medium' : 'text-white/70'}`}>
                    Resumen
                  </div>
                </div>
              </div>

              {/* Content area con scroll optimizado */}
              <div className="flex-1 overflow-y-auto" style={{ touchAction: 'pan-y', overscrollBehavior: 'contain' }}>
                {/* Form wrapper */}
                <Form {...dietForm}>
                  <form className="h-full">
                    <div className="p-4 space-y-6 pb-24">
                      {/* Step 1: Información básica */}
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

                          <FormField
                            control={dietForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center">
                                    <Edit className="h-3 w-3 text-purple-600" />
                                  </div>
                                  <FormLabel className="text-gray-700 font-medium">Nombre de la Dieta</FormLabel>
                                </div>
                                <FormControl>
                                  <Input 
                                    {...field} 
                                    placeholder="Ej: Plan de Pérdida de Peso - Semana 1"
                                    className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={dietForm.control}
                            name="objetivo"
                            render={({ field }) => (
                              <FormItem>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-6 h-6 bg-teal-100 rounded-full flex items-center justify-center">
                                    <Target className="h-3 w-3 text-teal-600" />
                                  </div>
                                  <FormLabel className="text-gray-700 font-medium">Objetivo</FormLabel>
                                </div>
                                <FormControl>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger className="h-12 border-gray-200 focus:border-purple-500 rounded-lg">
                                      <SelectValue placeholder="Selecciona el objetivo principal" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="perdida_peso">Pérdida de peso</SelectItem>
                                      <SelectItem value="ganancia_muscular">Ganancia muscular</SelectItem>
                                      <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                                      <SelectItem value="definicion">Definición</SelectItem>
                                      <SelectItem value="rendimiento">Rendimiento deportivo</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={dietForm.control}
                            name="calorias_diarias"
                            render={({ field }) => (
                              <FormItem>
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center">
                                    <Zap className="h-3 w-3 text-orange-600" />
                                  </div>
                                  <FormLabel className="text-gray-700 font-medium">Objetivo Calórico Diario</FormLabel>
                                </div>
                                <FormControl>
                                  <div className="relative">
                                    <Input 
                                      {...field} 
                                      type="number"
                                      onChange={(e) => field.onChange(Number(e.target.value))}
                                      placeholder="2000"
                                      className="h-12 border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg pr-16"
                                    />
                                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm font-medium">
                                      cal/día
                                    </div>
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
                                <div className="flex items-center gap-2 mb-2">
                                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                    <Edit2 className="h-3 w-3 text-blue-600" />
                                  </div>
                                  <FormLabel className="text-gray-700 font-medium">Descripción del Plan</FormLabel>
                                </div>
                                <FormControl>
                                  <Textarea 
                                    {...field} 
                                    placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                    className="min-h-[100px] border-gray-200 focus:border-purple-500 focus:ring-purple-500 rounded-lg resize-none"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      {/* Step 2: Plan semanal mejorado */}
                      {currentStep === 2 && (
                        <div className="space-y-6">
                          {/* Header del step */}
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-teal-400 rounded-full flex items-center justify-center mx-auto mb-4">
                              <Calendar className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">Planificación Semanal</h3>
                            <p className="text-gray-600 text-sm">Crea las comidas para cada día de la semana</p>
                          </div>

                          {/* Selector de días mejorado */}
                          <div className="bg-gradient-to-r from-purple-50 to-teal-50 rounded-xl p-4 border border-purple-200">
                            <h4 className="font-semibold text-purple-900 mb-3">Seleccionar Días de la Semana</h4>
                            <div className="grid grid-cols-2 gap-2">
                              {diasSemana.map((dia) => (
                                <label key={dia.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-purple-200 hover:bg-purple-50 transition-colors cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedDays.includes(dia.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedDays(prev => [...prev, dia.id]);
                                      } else {
                                        setSelectedDays(prev => prev.filter(d => d !== dia.id));
                                      }
                                    }}
                                    className="w-4 h-4 text-purple-600 border-purple-300 rounded focus:ring-purple-500"
                                  />
                                  <span className="font-medium text-purple-800">{dia.nombre}</span>
                                </label>
                              ))}
                            </div>
                            <div className="mt-4 flex gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedDays(diasSemana.map(d => d.id))}
                                className="flex-1 py-2 px-3 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors"
                              >
                                Seleccionar Todos
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedDays([])}
                                className="flex-1 py-2 px-3 border border-purple-300 text-purple-700 rounded-lg text-sm font-medium hover:bg-purple-50 transition-colors"
                              >
                                Limpiar
                              </button>
                            </div>
                          </div>

                          {/* Opciones de creación */}
                          <div className="space-y-4">
                            {/* Opción 1: Plan automático */}
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
                              <div className="flex items-start gap-3">
                                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                  <Zap className="h-4 w-4 text-white" />
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-semibold text-green-900 mb-2">Plan Automático Completo</h4>
                                  <p className="text-green-700 text-sm mb-3">
                                    Crea automáticamente 4 comidas balanceadas (desayuno, almuerzo, merienda, cena) para los días seleccionados
                                  </p>
                                  <button 
                                    type="button" 
                                    onClick={createCompleteWeekPlan}
                                    disabled={selectedDays.length === 0}
                                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                                  >
                                    Crear Plan Automático
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Divisor */}
                            <div className="flex items-center gap-3">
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
                              {/* Resumen por días */}
                              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <div className="bg-gradient-to-r from-purple-50 to-teal-50 p-4 border-b border-gray-200">
                                  <h4 className="font-semibold text-gray-900">Plan Semanal Completo</h4>
                                </div>
                                <div className="max-h-96 overflow-y-auto">
                                  {diasSemana.map((dia) => {
                                    const comidasDelDia = Array.from(planSemanal.values()).filter(comida => comida.dia === dia.id);
                                    if (comidasDelDia.length === 0) return null;

                                    return (
                                      <div key={dia.id} className="p-4 border-b border-gray-100 last:border-b-0">
                                        <h5 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                                          <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                                          {dia.nombre}
                                        </h5>
                                        <div className="space-y-2">
                                          {comidasDelDia.map((comida, index) => (
                                            <div key={index} className="bg-gray-50 rounded-lg p-3">
                                              <div className="flex items-center justify-between mb-2">
                                                <span className="text-xs font-medium text-purple-600 capitalize bg-purple-100 px-2 py-1 rounded">
                                                  {comida.tipo}
                                                </span>
                                                <span className="text-xs text-gray-500">{comida.calorias} cal</span>
                                              </div>
                                              <div className="font-medium text-gray-900 text-sm mb-1">{comida.nombre}</div>
                                              <div className="text-xs text-gray-600">
                                                P: {comida.proteinas}g • C: {comida.carbohidratos}g • G: {comida.grasas}g
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                              <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Utensils className="h-8 w-8 text-gray-400" />
                              </div>
                              <h4 className="font-semibold text-gray-700 mb-2">No hay comidas en el plan</h4>
                              <p className="text-gray-500 text-sm mb-4">
                                Regresa al paso anterior para agregar comidas a tu plan nutricional
                              </p>
                              <button
                                type="button"
                                onClick={() => setCurrentStep(2)}
                                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                              >
                                Agregar Comidas
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Navegación inferior sticky */}
                    <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 mt-6">
                      <div className="flex gap-3">
                        {currentStep > 1 && (
                          <button
                            type="button"
                            onClick={() => setCurrentStep(prev => prev - 1)}
                            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
                          >
                            <ArrowLeft className="h-4 w-4" />
                            Anterior
                          </button>
                        )}
                        
                        {currentStep < 3 ? (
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
                                Crear Plan Nutricional
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </form>
                </Form>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}