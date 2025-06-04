import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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
  Users,
  Eye,
  ChefHat,
  Calendar,
  Target,
  Save,
  X,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Trash2
} from "lucide-react";

// Schemas para validación
const comidaSchema = z.object({
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  nombre: z.string().min(1, "El nombre es requerido"),
  calorias: z.number().min(0, "Las calorías deben ser positivas"),
  proteinas: z.number().min(0, "Las proteínas deben ser positivas"),
  carbohidratos: z.number().min(0, "Los carbohidratos deben ser positivos"),
  grasas: z.number().min(0, "Las grasas deben ser positivas"),
  ingredientes: z.array(z.string()).default([]),
  instrucciones: z.string().optional().default(""),
  dia: z.number().min(1).max(7)
});

const dietaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivoCaloriasdiarias: z.number().min(800, "Mínimo 800 calorías").max(5000, "Máximo 5000 calorías"),
  comidas: z.array(comidaSchema).min(1, "Debe incluir al menos una comida")
});

const asignacionSchema = z.object({
  usuarioId: z.number().min(1, "Debe seleccionar un usuario"),
  dietaId: z.number().min(1, "Debe seleccionar una dieta"),
  fechaInicio: z.string().optional(),
  fechaFin: z.string().optional()
});

type ComidaForm = z.infer<typeof comidaSchema>;
type DietaForm = z.infer<typeof dietaSchema>;

const diasSemana = [
  { id: 1, nombre: "Lunes" },
  { id: 2, nombre: "Martes" },
  { id: 3, nombre: "Miércoles" },
  { id: 4, nombre: "Jueves" },
  { id: 5, nombre: "Viernes" },
  { id: 6, nombre: "Sábado" },
  { id: 7, nombre: "Domingo" }
];

const tiposComida = [
  { id: "desayuno", nombre: "Desayuno", icono: "🌅" },
  { id: "almuerzo", nombre: "Almuerzo", icono: "☀️" },
  { id: "merienda", nombre: "Merienda", icono: "🍎" },
  { id: "cena", nombre: "Cena", icono: "🌙" }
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
  const [activeMealType, setActiveMealType] = useState<"desayuno" | "almuerzo" | "merienda" | "cena">("desayuno");
  const [planSemanal, setPlanSemanal] = useState<Map<string, ComidaForm>>(new Map());
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    staleTime: 5 * 60 * 1000
  });

  // Forms
  const dietForm = useForm<DietaForm>({
    resolver: zodResolver(dietaSchema),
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

  const comidaForm = useForm<ComidaForm>({
    resolver: zodResolver(comidaSchema),
    defaultValues: {
      tipo: "desayuno",
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: "",
      dia: 1
    }
  });

  // Mutations
  const createDietMutation = useMutation({
    mutationFn: async (data: DietaForm) => {
      const comidasArray = Array.from(planSemanal.values());
      console.log("Enviando datos de dieta:", {
        ...data,
        comidas: comidasArray
      });
      
      const response = await fetch("/api/dietas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          comidas: comidasArray
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Error al crear la dieta");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Dieta creada",
        description: "La dieta semanal ha sido creada exitosamente"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      setShowCreateDialog(false);
      resetCreateForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear la dieta",
        variant: "destructive"
      });
    }
  });

  const assignDietMutation = useMutation({
    mutationFn: async (data: z.infer<typeof asignacionSchema>) => {
      if (selectedUsers.length > 0) {
        const promises = selectedUsers.map(usuarioId => {
          return fetch("/api/dietas/asignar", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              ...data,
              usuarioId
            })
          });
        });
        const responses = await Promise.all(promises);
        return Promise.all(responses.map(r => r.json()));
      } else {
        const response = await fetch("/api/dietas/asignar", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(data)
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Error al asignar la dieta");
        }
        
        return response.json();
      }
    },
    onSuccess: () => {
      const count = selectedUsers.length > 0 ? selectedUsers.length : 1;
      toast({
        title: "Dieta asignada",
        description: `La dieta ha sido asignada exitosamente a ${count} usuario(s)`
      });
      setShowAssignDialog(false);
      setSelectedUsers([]);
      assignForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo asignar la dieta",
        variant: "destructive"
      });
    }
  });

  // Funciones auxiliares
  const resetCreateForm = () => {
    setCurrentStep(1);
    setActiveDay(1);
    setActiveMealType("desayuno");
    setPlanSemanal(new Map());
    dietForm.reset();
    comidaForm.reset();
  };

  const addComidaToPlan = (comidaData: ComidaForm) => {
    const key = `${comidaData.dia}-${comidaData.tipo}`;
    const newPlan = new Map(planSemanal);
    newPlan.set(key, comidaData);
    setPlanSemanal(newPlan);
    comidaForm.reset({
      tipo: activeMealType,
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: "",
      dia: activeDay
    });
  };

  const removeComidaFromPlan = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    const newPlan = new Map(planSemanal);
    newPlan.delete(key);
    setPlanSemanal(newPlan);
  };

  const getComidaForDay = (dia: number, tipo: string) => {
    const key = `${dia}-${tipo}`;
    return planSemanal.get(key);
  };

  const onSubmitDiet = (data: DietaForm) => {
    if (planSemanal.size === 0) {
      toast({
        title: "Plan incompleto",
        description: "Debe agregar al menos una comida al plan semanal",
        variant: "destructive"
      });
      return;
    }

    const finalData = {
      ...data,
      comidas: Array.from(planSemanal.values())
    };

    createDietMutation.mutate(finalData);
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    if (selectedUsers.length === 0 && !data.usuarioId) {
      toast({
        title: "Selección requerida",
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

          {/* Lista de dietas creadas */}
          <div className="space-y-4">
            {dietas.length === 0 ? (
              <Card className="p-8 text-center">
                <ChefHat className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No hay dietas creadas</h3>
                <p className="text-muted-foreground mb-4">
                  Comienza creando tu primera dieta personalizada
                </p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Primera Dieta
                </Button>
              </Card>
            ) : (
              dietas.map((dieta: any) => {
                const totalComidas = Array.isArray(dieta.comidas) ? dieta.comidas.length : 0;
                const totalCalorias = Array.isArray(dieta.comidas) 
                  ? dieta.comidas.reduce((acc: number, comida: any) => acc + (comida.calorias || 0), 0)
                  : 0;

                return (
                  <Card key={dieta.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <ChefHat className="h-5 w-5 text-primary" />
                            <h3 className="text-lg font-semibold">{dieta.nombre}</h3>
                          </div>
                          {dieta.descripcion && (
                            <p className="text-sm text-muted-foreground mb-3">{dieta.descripcion}</p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                            <div className="flex items-center gap-1">
                              <Target className="h-4 w-4" />
                              <span>{dieta.objetivoCaloriasdiarias} cal/día</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{totalComidas} comidas</span>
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
                              assignForm.reset({ dietaId: dieta.id, usuarioId: 0 });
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
              })
            )}
          </div>
        </div>

        {/* Dialog para crear nueva dieta */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden p-0">
            <div className="flex flex-col h-full">
              <div className="p-6 border-b bg-gradient-to-r from-primary/5 to-accent/5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <ChefHat className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg">Crear Nueva Dieta</div>
                      <div className="text-sm text-muted-foreground">
                        Paso {currentStep} de {totalSteps}: {
                          currentStep === 1 ? "Información básica" :
                          currentStep === 2 ? "Plan semanal" : "Revisión final"
                        }
                      </div>
                    </div>
                  </DialogTitle>
                </DialogHeader>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {currentStep === 1 && (
                  <Form {...dietForm}>
                    <form className="space-y-6">
                      <FormField
                        control={dietForm.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre de la dieta</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej: Dieta Mediterránea Semanal" {...field} />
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
                            <FormLabel>Descripción (opcional)</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe los objetivos y características de esta dieta..."
                                rows={3}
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
                            <FormLabel>Objetivo calórico diario</FormLabel>
                            <FormControl>
                              <Input 
                                type="number"
                                placeholder="2000"
                                {...field}
                                onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </form>
                  </Form>
                )}

                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-7 gap-2 mb-6">
                      {diasSemana.map((dia) => (
                        <Button
                          key={dia.id}
                          variant={activeDay === dia.id ? "default" : "outline"}
                          size="sm"
                          onClick={() => setActiveDay(dia.id)}
                          className="text-xs"
                        >
                          {dia.nombre.slice(0, 3)}
                        </Button>
                      ))}
                    </div>

                    <Tabs value={activeMealType} onValueChange={(value) => setActiveMealType(value as any)}>
                      <TabsList className="grid w-full grid-cols-4">
                        {tiposComida.map((tipo) => (
                          <TabsTrigger key={tipo.id} value={tipo.id}>
                            {tipo.icono} {tipo.nombre}
                          </TabsTrigger>
                        ))}
                      </TabsList>

                      {tiposComida.map((tipo) => (
                        <TabsContent key={tipo.id} value={tipo.id} className="space-y-4">
                          {(() => {
                            const comidaExistente = getComidaForDay(activeDay, tipo.id);
                            
                            if (comidaExistente) {
                              return (
                                <Card className="border-green-200 bg-green-50">
                                  <CardContent className="p-4">
                                    <div className="flex items-start justify-between">
                                      <div>
                                        <h4 className="font-semibold text-green-800">{comidaExistente.nombre}</h4>
                                        <p className="text-sm text-green-600 mt-1">
                                          {comidaExistente.calorias} cal | 
                                          P: {comidaExistente.proteinas}g | 
                                          C: {comidaExistente.carbohidratos}g | 
                                          G: {comidaExistente.grasas}g
                                        </p>
                                        {comidaExistente.ingredientes.length > 0 && (
                                          <p className="text-xs text-green-600 mt-1">
                                            Ingredientes: {comidaExistente.ingredientes.join(", ")}
                                          </p>
                                        )}
                                      </div>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => removeComidaFromPlan(activeDay, tipo.id)}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            }

                            return (
                              <Form {...comidaForm}>
                                <form onSubmit={comidaForm.handleSubmit((data) => {
                                  addComidaToPlan({
                                    ...data,
                                    tipo: tipo.id as any,
                                    dia: activeDay
                                  });
                                })} className="space-y-4">
                                  <FormField
                                    control={comidaForm.control}
                                    name="nombre"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Nombre de la comida</FormLabel>
                                        <FormControl>
                                          <Input placeholder={`Ej: ${tipo.nombre} energético`} {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                    <FormField
                                      control={comidaForm.control}
                                      name="calorias"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Calorías</FormLabel>
                                          <FormControl>
                                            <Input 
                                              type="number"
                                              placeholder="0"
                                              {...field}
                                              onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />

                                    <FormField
                                      control={comidaForm.control}
                                      name="proteinas"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Proteínas (g)</FormLabel>
                                          <FormControl>
                                            <Input 
                                              type="number"
                                              placeholder="0"
                                              {...field}
                                              onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />

                                    <FormField
                                      control={comidaForm.control}
                                      name="carbohidratos"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Carbohidratos (g)</FormLabel>
                                          <FormControl>
                                            <Input 
                                              type="number"
                                              placeholder="0"
                                              {...field}
                                              onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />

                                    <FormField
                                      control={comidaForm.control}
                                      name="grasas"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Grasas (g)</FormLabel>
                                          <FormControl>
                                            <Input 
                                              type="number"
                                              placeholder="0"
                                              {...field}
                                              onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  </div>

                                  <FormField
                                    control={comidaForm.control}
                                    name="instrucciones"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Instrucciones de preparación</FormLabel>
                                        <FormControl>
                                          <Textarea 
                                            placeholder="Describe cómo preparar esta comida..."
                                            rows={3}
                                            {...field}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <Button type="submit" className="w-full">
                                    <Save className="h-4 w-4 mr-2" />
                                    Agregar {tipo.nombre}
                                  </Button>
                                </form>
                              </Form>
                            );
                          })()}
                        </TabsContent>
                      ))}
                    </Tabs>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div className="border rounded-lg p-4 bg-gray-50">
                      <h3 className="font-semibold mb-2">Resumen de la dieta</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <strong>Nombre:</strong> {dietForm.getValues("nombre")}
                        </div>
                        <div>
                          <strong>Objetivo calórico:</strong> {dietForm.getValues("objetivoCaloriasdiarias")} cal/día
                        </div>
                        <div className="col-span-2">
                          <strong>Descripción:</strong> {dietForm.getValues("descripcion") || "Sin descripción"}
                        </div>
                        <div className="col-span-2">
                          <strong>Total de comidas programadas:</strong> {planSemanal.size}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-semibold">Plan semanal</h4>
                      {diasSemana.map((dia) => {
                        const comidasDelDia = tiposComida
                          .map(tipo => getComidaForDay(dia.id, tipo.id))
                          .filter(Boolean);
                        
                        if (comidasDelDia.length === 0) return null;

                        return (
                          <div key={dia.id} className="border rounded-lg p-4">
                            <h5 className="font-medium mb-2">{dia.nombre}</h5>
                            <div className="space-y-2">
                              {comidasDelDia.map((comida, index) => (
                                <div key={index} className="text-sm bg-white p-2 rounded border">
                                  <strong>{comida!.tipo}:</strong> {comida!.nombre} 
                                  <span className="text-muted-foreground ml-2">
                                    ({comida!.calorias} cal)
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t bg-gray-50 flex justify-between">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    if (currentStep === 1) {
                      setShowCreateDialog(false);
                      resetCreateForm();
                    } else {
                      setCurrentStep(currentStep - 1);
                    }
                  }}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {currentStep === 1 ? "Cancelar" : "Anterior"}
                </Button>

                <Button 
                  onClick={() => {
                    if (currentStep < totalSteps) {
                      setCurrentStep(currentStep + 1);
                    } else {
                      dietForm.handleSubmit(onSubmitDiet)();
                    }
                  }}
                  disabled={createDietMutation.isPending}
                  className={`flex items-center justify-center gap-2 min-h-[48px] ${
                    currentStep < totalSteps
                      ? "bg-gradient-to-r from-purple-500 to-teal-400 text-white hover:from-purple-600 hover:to-teal-500"
                      : "bg-gradient-to-r from-green-500 to-emerald-500 text-white hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  }`}
                >
                  {currentStep < totalSteps ? (
                    <>
                      Siguiente
                      <ArrowRight className="h-4 w-4" />
                    </>
                  ) : (
                    createDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                        Creando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Crear Dieta
                      </>
                    )
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para asignar dieta */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                <Users className="h-5 w-5" />
                Asignar Dieta a Usuarios
              </DialogTitle>
              <DialogDescription>
                Selecciona los usuarios a los que quieres asignar la dieta "{selectedDiet?.nombre}"
              </DialogDescription>
            </DialogHeader>

            <Form {...assignForm}>
              <form onSubmit={assignForm.handleSubmit(onSubmitAssign)} className="space-y-6">
                <div className="space-y-4">
                  <Label>Usuarios disponibles</Label>
                  <div className="max-h-64 overflow-y-auto border rounded-lg p-4 space-y-2">
                    {usuarios.map((usuario: any) => (
                      <div key={usuario.id} className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          id={`usuario-${usuario.id}`}
                          checked={selectedUsers.includes(usuario.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUsers([...selectedUsers, usuario.id]);
                            } else {
                              setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                            }
                          }}
                          className="rounded border-gray-300"
                        />
                        <label htmlFor={`usuario-${usuario.id}`} className="flex-1 cursor-pointer">
                          <div className="font-medium">{usuario.nombre}</div>
                          <div className="text-sm text-muted-foreground">{usuario.email}</div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={assignForm.control}
                    name="fechaInicio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fecha de inicio (opcional)</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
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
                        <FormLabel>Fecha de fin (opcional)</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setShowAssignDialog(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={assignDietMutation.isPending}>
                    {assignDietMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Asignando...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Asignar Dieta
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/nutrition" />
    </div>
  );
}