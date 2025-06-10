
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Utensils, Target, Calendar, CheckCircle, Clock, Trash2, Edit, Eye, AlertTriangle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

// Esquemas de validación
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  calorias: z.number().min(1, "Las calorías deben ser mayor a 0"),
  proteinas: z.number().min(0, "Las proteínas no pueden ser negativas"),
  carbohidratos: z.number().min(0, "Los carbohidratos no pueden ser negativos"),
  grasas: z.number().min(0, "Las grasas no pueden ser negativas"),
  horario: z.string().min(1, "El horario es requerido")
});

const dietaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivoCaloriasdiarias: z.number().min(1, "El objetivo calórico debe ser mayor a 0"),
  comidas: z.array(comidaSchema).min(1, "Debe incluir al menos una comida")
});

type ComidaForm = z.infer<typeof comidaSchema>;
type DietaForm = z.infer<typeof dietaSchema>;

interface Comida {
  nombre: string;
  descripcion?: string;
  calorias: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
  horario: string;
}

interface Dieta {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivoCaloriasdiarias: number;
  comidas: Comida[];
  creadoPor?: number;
  createdAt?: string;
}

interface DietaAsignada {
  id: number;
  usuarioId: number;
  dietaId: number;
  entrenadorId: number;
  fechaInicio: string;
  fechaFin?: string;
  activa: boolean;
  dieta: Dieta;
}

export default function NutritionPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [comidaDialogOpen, setComidaDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedDiet, setSelectedDiet] = useState<DietaAsignada | null>(null);
  const [editingDieta, setEditingDieta] = useState<Dieta | null>(null);
  const [currentComidas, setCurrentComidas] = useState<ComidaForm[]>([]);

  const dietaForm = useForm<DietaForm>({
    resolver: zodResolver(dietaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      comidas: []
    }
  });

  const comidaForm = useForm<ComidaForm>({
    resolver: zodResolver(comidaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      horario: ""
    }
  });

  // Queries
  const { data: dietas = [], isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas/usuario"],
    queryFn: async () => {
      const response = await fetch("/api/dietas/usuario", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al cargar dietas");
      return response.json();
    }
  });

  const { data: dietasCompletadas = [] } = useQuery({
    queryKey: ["/api/dietas/completadas"],
    queryFn: async () => {
      const response = await fetch("/api/dietas/completadas", {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al cargar dietas completadas");
      return response.json();
    }
  });

  // Mutations
  const createDietaMutation = useMutation({
    mutationFn: async (data: DietaForm) => {
      const response = await fetch("/api/dietas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Error al crear dieta");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      setDialogOpen(false);
      setCurrentComidas([]);
      dietaForm.reset();
      toast({ title: "Dieta creada exitosamente" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const completarDietaMutation = useMutation({
    mutationFn: async (data: { usuarioId: number; dietaAsignadaId: number; fecha: string; notas?: string }) => {
      const response = await fetch("/api/dietas/completar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error("Error al completar dieta");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/completadas"] });
      toast({ title: "Dieta marcada como completada" });
    }
  });

  const agregarComida = (data: ComidaForm) => {
    setCurrentComidas([...currentComidas, data]);
    setComidaDialogOpen(false);
    comidaForm.reset();
  };

  const eliminarComida = (index: number) => {
    setCurrentComidas(currentComidas.filter((_, i) => i !== index));
  };

  const onSubmitDieta = (data: DietaForm) => {
    const dietaData = {
      ...data,
      comidas: currentComidas
    };
    createDietaMutation.mutate(dietaData);
  };

  const calcularCaloriasTotales = (comidas: ComidaForm[]) => {
    return comidas.reduce((total, comida) => total + comida.calorias, 0);
  };

  const calcularMacros = (comidas: ComidaForm[]) => {
    return comidas.reduce(
      (total, comida) => ({
        proteinas: total.proteinas + comida.proteinas,
        carbohidratos: total.carbohidratos + comida.carbohidratos,
        grasas: total.grasas + comida.grasas
      }),
      { proteinas: 0, carbohidratos: 0, grasas: 0 }
    );
  };

  const marcarDietaCompletada = (dietaAsignada: DietaAsignada) => {
    completarDietaMutation.mutate({
      usuarioId: user!.id,
      dietaAsignadaId: dietaAsignada.id,
      fecha: new Date().toISOString(),
      notas: `Dieta ${dietaAsignada.dieta.nombre} completada`
    });
  };

  if (dietasLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">Cargando dietas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6 max-h-screen overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nutrición</h1>
          <p className="text-muted-foreground">Gestiona tu plan nutricional y seguimiento de dietas</p>
        </div>
        {user?.rol === "entrenador" && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Crear Nueva Dieta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
              <DialogHeader>
                <DialogTitle>Crear Nueva Dieta</DialogTitle>
                <DialogDescription>
                  Diseña un plan nutricional completo para tus clientes
                </DialogDescription>
              </DialogHeader>
              
              <div className="flex-1 overflow-hidden">
                <ScrollArea className="h-full pr-4">
                  <Form {...dietaForm}>
                    <form onSubmit={dietaForm.handleSubmit(onSubmitDieta)} className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={dietaForm.control}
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
                          control={dietaForm.control}
                          name="objetivoCaloriasdiarias"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Objetivo Calórico Diario</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="2000"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <FormField
                        control={dietaForm.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción del Plan</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Describe los objetivos, características especiales y beneficios de esta dieta semanal..."
                                className="min-h-[100px]"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold">Comidas del Plan</h3>
                          <Dialog open={comidaDialogOpen} onOpenChange={setComidaDialogOpen}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Agregar Comida
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Nueva Comida</DialogTitle>
                                <DialogDescription>
                                  Agrega una comida al plan nutricional
                                </DialogDescription>
                              </DialogHeader>
                              
                              <Form {...comidaForm}>
                                <form onSubmit={comidaForm.handleSubmit(agregarComida)} className="space-y-4">
                                  <FormField
                                    control={comidaForm.control}
                                    name="nombre"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Nombre</FormLabel>
                                        <FormControl>
                                          <Input placeholder="Ej: Desayuno proteico" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <FormField
                                    control={comidaForm.control}
                                    name="horario"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Horario</FormLabel>
                                        <FormControl>
                                          <Input placeholder="Ej: 08:00 AM" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                      control={comidaForm.control}
                                      name="calorias"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Calorías</FormLabel>
                                          <FormControl>
                                            <Input
                                              type="number"
                                              {...field}
                                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                                              {...field}
                                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  </div>
                                  
                                  <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                      control={comidaForm.control}
                                      name="carbohidratos"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Carbohidratos (g)</FormLabel>
                                          <FormControl>
                                            <Input
                                              type="number"
                                              {...field}
                                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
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
                                              {...field}
                                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                                            />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  </div>
                                  
                                  <FormField
                                    control={comidaForm.control}
                                    name="descripcion"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Descripción</FormLabel>
                                        <FormControl>
                                          <Textarea placeholder="Detalles de la comida..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  
                                  <DialogFooter>
                                    <Button type="submit">Agregar Comida</Button>
                                  </DialogFooter>
                                </form>
                              </Form>
                            </DialogContent>
                          </Dialog>
                        </div>

                        {currentComidas.length > 0 && (
                          <div className="space-y-3">
                            {currentComidas.map((comida, index) => (
                              <Card key={index} className="p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <h4 className="font-medium">{comida.nombre}</h4>
                                      <Badge variant="secondary">{comida.horario}</Badge>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{comida.descripcion}</p>
                                    <div className="flex gap-4 mt-2 text-sm">
                                      <span>{comida.calorias} cal</span>
                                      <span>{comida.proteinas}g prot</span>
                                      <span>{comida.carbohidratos}g carb</span>
                                      <span>{comida.grasas}g grasas</span>
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => eliminarComida(index)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </Card>
                            ))}
                            
                            <Card className="p-4 bg-muted/50">
                              <h4 className="font-medium mb-2">Resumen Nutricional</h4>
                              <div className="grid grid-cols-4 gap-4 text-sm">
                                <div>
                                  <span className="text-muted-foreground">Calorías</span>
                                  <p className="font-medium">{calcularCaloriasTotales(currentComidas)}</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Proteínas</span>
                                  <p className="font-medium">{calcularMacros(currentComidas).proteinas}g</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Carbohidratos</span>
                                  <p className="font-medium">{calcularMacros(currentComidas).carbohidratos}g</p>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">Grasas</span>
                                  <p className="font-medium">{calcularMacros(currentComidas).grasas}g</p>
                                </div>
                              </div>
                            </Card>
                          </div>
                        )}
                      </div>
                      
                      <DialogFooter>
                        <Button 
                          type="submit" 
                          disabled={currentComidas.length === 0 || createDietaMutation.isPending}
                        >
                          {createDietaMutation.isPending ? "Creando..." : "Crear Dieta"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </ScrollArea>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Modal de Detalles */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Utensils className="w-5 h-5" />
              {selectedDiet?.dieta.nombre}
            </DialogTitle>
            <DialogDescription>
              Detalles completos del plan nutricional asignado
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full pr-4">
              {selectedDiet && (
                <div className="space-y-6">
                  {/* Resumen Ejecutivo */}
                  <Card className="bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Target className="w-5 h-5 text-primary" />
                        Resumen Ejecutivo del Plan
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Objetivo Calórico</p>
                          <p className="text-2xl font-bold text-primary">
                            {selectedDiet.dieta.objetivoCaloriasdiarias} cal/día
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Comidas Incluidas</p>
                          <p className="text-2xl font-bold text-accent">
                            {selectedDiet.dieta.comidas?.length || 0} comidas
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Descripción del Plan</p>
                        <p className="text-sm leading-relaxed">{selectedDiet.dieta.descripcion}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={selectedDiet.activa ? "default" : "secondary"}>
                          {selectedDiet.activa ? "Plan Activo" : "Plan Inactivo"}
                        </Badge>
                        <Badge variant="outline">
                          Desde {new Date(selectedDiet.fechaInicio).toLocaleDateString()}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Notas del Entrenador */}
                  {selectedDiet.notasAdicionales && (
                    <Card className="border-amber-200 bg-amber-50/50">
                      <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <AlertTriangle className="w-5 h-5 text-amber-600" />
                          Notas del Entrenador
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="bg-white p-4 rounded-lg border border-amber-200">
                          <p className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
                            {selectedDiet.notasAdicionales}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Detalle de Comidas */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Utensils className="w-5 h-5" />
                        Plan de Comidas Detallado
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {selectedDiet.dieta.comidas?.map((comida: Comida, index: number) => (
                          <Card key={index} className="border-l-4 border-l-primary/30">
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h4 className="font-semibold text-lg">{comida.nombre}</h4>
                                  <Badge variant="outline" className="mt-1">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {comida.horario}
                                  </Badge>
                                </div>
                                <div className="text-right">
                                  <p className="text-xl font-bold text-primary">{comida.calorias} cal</p>
                                </div>
                              </div>
                              
                              {comida.descripcion && (
                                <p className="text-sm text-muted-foreground mb-3">{comida.descripcion}</p>
                              )}
                              
                              <div className="grid grid-cols-3 gap-4 pt-3 border-t">
                                <div className="text-center">
                                  <p className="text-sm font-medium text-green-600">{comida.proteinas}g</p>
                                  <p className="text-xs text-muted-foreground">Proteínas</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-medium text-blue-600">{comida.carbohidratos}g</p>
                                  <p className="text-xs text-muted-foreground">Carbohidratos</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-medium text-orange-600">{comida.grasas}g</p>
                                  <p className="text-xs text-muted-foreground">Grasas</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex-1 overflow-hidden"></div>
        <Tabs defaultValue="activas" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="activas">Dietas Activas</TabsTrigger>
            <TabsTrigger value="completadas">Historial</TabsTrigger>
          </TabsList>
          
          <TabsContent value="activas" className="flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="space-y-4 pr-4">
                {dietas.length === 0 ? (
                  <Card className="p-8 text-center">
                    <Utensils className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No hay dietas asignadas</h3>
                    <p className="text-muted-foreground">
                      {user?.rol === "entrenador" 
                        ? "Crea una nueva dieta para tus clientes" 
                        : "Tu entrenador te asignará un plan nutricional pronto"}
                    </p>
                  </Card>
                ) : (
                  dietas.map((dietaAsignada: DietaAsignada) => (
                    <Card key={dietaAsignada.id} className="overflow-hidden">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              <Utensils className="w-5 h-5" />
                              {dietaAsignada.dieta.nombre}
                            </CardTitle>
                            <CardDescription>{dietaAsignada.dieta.descripcion}</CardDescription>
                          </div>
                          <div className="text-right">
                            <Badge variant={dietaAsignada.activa ? "default" : "secondary"}>
                              {dietaAsignada.activa ? "Activa" : "Inactiva"}
                            </Badge>
                            <p className="text-sm text-muted-foreground mt-1">
                              <Target className="w-4 h-4 inline mr-1" />
                              {dietaAsignada.dieta.objetivoCaloriasdiarias} cal/día
                            </p>
                          </div>
                        </div>
                      </CardHeader>
                      
                      <CardContent>
                        <div className="space-y-4">
                          <div className="grid gap-3">
                            {dietaAsignada.dieta.comidas?.map((comida: Comida, index: number) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-medium">{comida.nombre}</h4>
                                    <Badge variant="outline" className="text-xs">
                                      <Clock className="w-3 h-3 mr-1" />
                                      {comida.horario}
                                    </Badge>
                                  </div>
                                  {comida.descripcion && (
                                    <p className="text-sm text-muted-foreground mt-1">{comida.descripcion}</p>
                                  )}
                                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                    <span>{comida.calorias} cal</span>
                                    <span>{comida.proteinas}g prot</span>
                                    <span>{comida.carbohidratos}g carb</span>
                                    <span>{comida.grasas}g grasas</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          <div className="flex justify-between items-center pt-4 border-t">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                setSelectedDiet(dietaAsignada);
                                setDetailsDialogOpen(true);
                              }}
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Detalles
                            </Button>
                            
                            {user?.rol === "usuario" && dietaAsignada.activa && (
                              <Button 
                                onClick={() => marcarDietaCompletada(dietaAsignada)}
                                disabled={completarDietaMutation.isPending}
                              >
                                <CheckCircle className="w-4 h-4 mr-2" />
                                Marcar como Completada
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="completadas" className="flex-1 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="space-y-4 pr-4">
                {dietasCompletadas.length === 0 ? (
                  <Card className="p-8 text-center">
                    <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Sin historial</h3>
                    <p className="text-muted-foreground">
                      Aquí aparecerán las dietas que hayas completado
                    </p>
                  </Card>
                ) : (
                  dietasCompletadas.map((completada: any) => (
                    <Card key={completada.id}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-green-500" />
                          Dieta Completada
                        </CardTitle>
                        <CardDescription>
                          Completada el {new Date(completada.fecha).toLocaleDateString()}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {completada.notas && (
                          <p className="text-sm text-muted-foreground">{completada.notas}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
