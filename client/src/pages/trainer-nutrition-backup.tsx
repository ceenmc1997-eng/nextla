import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDietaSchema, type InsertDieta, type Dieta } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Edit, Save, X, Users, Calendar, Target, ChefHat } from "lucide-react";

const TIPOS_COMIDA = ["desayuno", "almuerzo", "merienda", "cena"] as const;

type ComidaForm = {
  tipo: typeof TIPOS_COMIDA[number];
  nombre: string;
  calorias: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
  ingredientes: string[];
  instrucciones: string;
  dia: number;
};

export default function TrainerNutrition() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedDiet, setSelectedDiet] = useState<Dieta | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [comidas, setComidas] = useState<ComidaForm[]>([]);
  const [newIngrediente, setNewIngrediente] = useState("");
  const [currentStep, setCurrentStep] = useState(1);

  const form = useForm<Omit<InsertDieta, 'comidas'>>({
    resolver: zodResolver(insertDietaSchema.omit({ comidas: true })),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivoCaloriasdiarias: 2000,
      duracionDias: 15,
      creadoPor: 999
    }
  });

  const { data: dietas, isLoading } = useQuery({
    queryKey: ["/api/dietas"],
  });

  const createDietMutation = useMutation({
    mutationFn: async (data: InsertDieta) => {
      const response = await apiRequest("POST", "/api/dietas", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      toast({
        title: "Dieta creada exitosamente",
        description: "La nueva dieta ha sido guardada."
      });
      form.reset();
      setComidas([]);
      setCurrentStep(1);
    },
    onError: (error) => {
      toast({
        title: "Error al crear dieta",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const updateDietMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertDieta> }) => {
      const response = await apiRequest("PUT", `/api/dietas/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      toast({
        title: "Dieta actualizada",
        description: "Los cambios han sido guardados."
      });
      setIsEditing(false);
      setSelectedDiet(null);
    }
  });

  const deleteDietMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/dietas/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas"] });
      toast({
        title: "Dieta eliminada",
        description: "La dieta ha sido eliminada exitosamente."
      });
      setSelectedDiet(null);
    }
  });

  const generateMealsForDuration = (duracionDias: number) => {
    const comidasCompletas: ComidaForm[] = [];
    const diasUnicos = new Set<number>();

    for (let dia = 1; dia <= duracionDias; dia++) {
      TIPOS_COMIDA.forEach(tipo => {
        const comida: ComidaForm = {
          tipo,
          nombre: `${tipo.charAt(0).toUpperCase() + tipo.slice(1)} - Día ${dia}`,
          calorias: tipo === "desayuno" ? 400 : tipo === "almuerzo" ? 600 : tipo === "merienda" ? 200 : 500,
          proteinas: tipo === "desayuno" ? 20 : tipo === "almuerzo" ? 35 : tipo === "merienda" ? 10 : 30,
          carbohidratos: tipo === "desayuno" ? 45 : tipo === "almuerzo" ? 60 : tipo === "merienda" ? 25 : 40,
          grasas: tipo === "desayuno" ? 15 : tipo === "almuerzo" ? 20 : tipo === "merienda" ? 8 : 18,
          ingredientes: ["Ingrediente ejemplo"],
          instrucciones: `Preparar ${tipo} del día ${dia}`,
          dia
        };
        comidasCompletas.push(comida);
        diasUnicos.add(dia);
      });
    }

    if (diasUnicos.size > 0) {
      toast({
        title: "Plan generado exitosamente",
        description: `Se crearon ${comidasCompletas.length} comidas para ${diasUnicos.size} dias del plan.`
      });
    }

    return comidasCompletas;
  };

  const onSubmit = async (data: Omit<InsertDieta, 'comidas'>) => {
    if (comidas.length === 0) {
      toast({
        title: "Error",
        description: "Debe agregar al menos una comida al plan.",
        variant: "destructive"
      });
      return;
    }

    const dietaData: InsertDieta = {
      ...data,
      comidas: comidas.map(comida => ({
        ...comida,
        ingredientes: comida.ingredientes.filter(ing => ing.trim() !== "")
      }))
    };

    createDietMutation.mutate(dietaData);
  };

  const addComida = () => {
    const nuevaComida: ComidaForm = {
      tipo: "desayuno",
      nombre: "",
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
      ingredientes: [],
      instrucciones: "",
      dia: 1
    };
    setComidas([...comidas, nuevaComida]);
  };

  const removeComida = (index: number) => {
    setComidas(comidas.filter((_, i) => i !== index));
  };

  const updateComida = (index: number, field: keyof ComidaForm, value: any) => {
    const updatedComidas = [...comidas];
    updatedComidas[index] = { ...updatedComidas[index], [field]: value };
    setComidas(updatedComidas);
  };

  const addIngrediente = (comidaIndex: number) => {
    if (newIngrediente.trim()) {
      const updatedComidas = [...comidas];
      updatedComidas[comidaIndex].ingredientes.push(newIngrediente.trim());
      setComidas(updatedComidas);
      setNewIngrediente("");
    }
  };

  const removeIngrediente = (comidaIndex: number, ingredienteIndex: number) => {
    const updatedComidas = [...comidas];
    updatedComidas[comidaIndex].ingredientes.splice(ingredienteIndex, 1);
    setComidas(updatedComidas);
  };

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Planes de Nutrición</h1>
        <p className="text-muted-foreground">
          Gestiona y crea planes nutricionales personalizados para tus usuarios
        </p>
      </div>

      <Tabs defaultValue="create" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create">Crear Plan</TabsTrigger>
          <TabsTrigger value="manage">Gestionar Planes</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ChefHat className="h-5 w-5" />
                Crear Nuevo Plan de Nutrición
              </CardTitle>
              <CardDescription>
                Define los detalles básicos del plan nutricional
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {currentStep === 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre del Plan</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej: Plan Pérdida de Peso" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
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

                      <FormField
                        control={form.control}
                        name="duracionDias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Duración (días)</FormLabel>
                            <FormControl>
                              <Select 
                                value={field.value?.toString()} 
                                onValueChange={(value) => field.onChange(Number(value))}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona duración" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="7">7 días</SelectItem>
                                  <SelectItem value="15">15 días</SelectItem>
                                  <SelectItem value="30">30 días</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem className="md:col-span-2">
                            <FormLabel>Descripción</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe el objetivo y características del plan..."
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <div className="flex justify-between">
                    {currentStep === 1 && (
                      <div className="flex gap-2">
                        <Button 
                          type="button" 
                          onClick={() => setCurrentStep(2)}
                          className="flex items-center gap-2"
                        >
                          Siguiente: Agregar Comidas
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={() => {
                            const duracion = form.getValues("duracionDias") || 15;
                            const comidasGeneradas = generateMealsForDuration(duracion);
                            setComidas(comidasGeneradas);
                            setCurrentStep(2);
                          }}
                        >
                          Generar Plan Automático
                        </Button>
                      </div>
                    )}

                    {currentStep === 2 && (
                      <div className="flex gap-2">
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={() => setCurrentStep(1)}
                        >
                          Anterior
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={createDietMutation.isPending}
                          className="flex items-center gap-2"
                        >
                          <Save className="h-4 w-4" />
                          {createDietMutation.isPending ? "Guardando..." : "Crear Plan"}
                        </Button>
                      </div>
                    )}
                  </div>
                </form>
              </Form>

              {currentStep === 2 && (
                <div className="mt-8 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Comidas del Plan</h3>
                    <Button onClick={addComida} size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Agregar Comida
                    </Button>
                  </div>

                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {comidas.map((comida, index) => (
                      <Card key={index} className="p-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <Label>Tipo</Label>
                            <Select 
                              value={comida.tipo} 
                              onValueChange={(value) => updateComida(index, 'tipo', value)}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {TIPOS_COMIDA.map(tipo => (
                                  <SelectItem key={tipo} value={tipo}>
                                    {tipo.charAt(0).toUpperCase() + tipo.slice(1)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Día</Label>
                            <Input 
                              type="number" 
                              min="1" 
                              max="30" 
                              value={comida.dia}
                              onChange={(e) => updateComida(index, 'dia', Number(e.target.value))}
                            />
                          </div>

                          <div className="md:col-span-2">
                            <Label>Nombre</Label>
                            <Input 
                              value={comida.nombre}
                              onChange={(e) => updateComida(index, 'nombre', e.target.value)}
                              placeholder="Nombre de la comida"
                            />
                          </div>

                          <div>
                            <Label>Calorías</Label>
                            <Input 
                              type="number" 
                              value={comida.calorias}
                              onChange={(e) => updateComida(index, 'calorias', Number(e.target.value))}
                            />
                          </div>

                          <div>
                            <Label>Proteínas (g)</Label>
                            <Input 
                              type="number" 
                              value={comida.proteinas}
                              onChange={(e) => updateComida(index, 'proteinas', Number(e.target.value))}
                            />
                          </div>

                          <div>
                            <Label>Carbohidratos (g)</Label>
                            <Input 
                              type="number" 
                              value={comida.carbohidratos}
                              onChange={(e) => updateComida(index, 'carbohidratos', Number(e.target.value))}
                            />
                          </div>

                          <div>
                            <Label>Grasas (g)</Label>
                            <Input 
                              type="number" 
                              value={comida.grasas}
                              onChange={(e) => updateComida(index, 'grasas', Number(e.target.value))}
                            />
                          </div>
                        </div>

                        <div className="mt-4">
                          <Button 
                            type="button" 
                            variant="destructive" 
                            size="sm"
                            onClick={() => removeComida(index)}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Eliminar
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage">
          <Card>
            <CardHeader>
              <CardTitle>Planes Existentes</CardTitle>
              <CardDescription>
                Gestiona los planes de nutrición creados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div>Cargando planes...</div>
              ) : (
                <div className="grid gap-4">
                  {dietas?.map((dieta: Dieta) => (
                    <Card key={dieta.id} className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold">{dieta.nombre}</h3>
                          <p className="text-sm text-muted-foreground">{dieta.descripcion}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="secondary">{dieta.objetivoCaloriasdiarias} cal/día</Badge>
                            <Badge variant="outline">{dieta.duracionDias} días</Badge>
                            <Badge variant="outline">{dieta.comidas?.length || 0} comidas</Badge>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => deleteDietMutation.mutate(dieta.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}