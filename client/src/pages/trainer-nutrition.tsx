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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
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
  Dumbbell
} from "lucide-react";

// Schema para comidas
const comidaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.enum(["desayuno", "almuerzo", "merienda", "cena"]),
  calorias: z.number().min(0),
  proteinas: z.number().min(0),
  carbohidratos: z.number().min(0),
  grasas: z.number().min(0),
  ingredientes: z.array(z.string()),
  instrucciones: z.string().optional()
});

// Schema para asignación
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

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  const { data: dietas = [], isLoading: dietasLoading, error: dietasError } = useQuery({
    queryKey: ["/api/dietas"],
    queryFn: () => apiRequest("/api/dietas"),
    enabled: !!user,
    onError: (error) => {
      console.error("Error loading dietas:", error);
    }
  });

  const { data: usuarios = [], isLoading: usuariosLoading, error: usuariosError } = useQuery({
    queryKey: ["/api/usuarios"],
    queryFn: () => apiRequest("/api/usuarios"),
    enabled: !!user,
    onError: (error) => {
      console.error("Error loading usuarios:", error);
    }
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
      return await apiRequest("/api/dietas", "POST", {
        ...data,
        comidas: JSON.stringify(comidas)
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
      return await apiRequest("/api/dietas/asignar", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Dieta asignada",
        description: "La dieta ha sido asignada exitosamente"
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

  const onSubmit = (data: InsertDieta) => {
    createDietMutation.mutate(data);
  };

  const onSubmitAssign = (data: z.infer<typeof asignacionSchema>) => {
    assignDietMutation.mutate(data);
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

  const addComida = () => {
    if (currentComida.nombre && currentComida.tipo) {
      const comidaCompleta = {
        ...currentComida,
        calorias: currentComida.calorias || 0,
        proteinas: currentComida.proteinas || 0,
        carbohidratos: currentComida.carbohidratos || 0,
        grasas: currentComida.grasas || 0,
        ingredientes: currentComida.ingredientes || [],
        instrucciones: currentComida.instrucciones || ""
      } as z.infer<typeof comidaSchema>;

      setComidas(prev => [...prev, comidaCompleta]);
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

  const removeComida = (index: number) => {
    setComidas(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Nutrición</h1>
              <p className="text-muted-foreground">Gestiona las dietas de tus clientes</p>
            </div>
            <Button onClick={() => setShowCreateDialog(true)}>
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
                Gestiona todas las dietas que has creado
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dietasLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Cargando dietas...</p>
                </div>
              ) : dietas && Array.isArray(dietas) && dietas.length > 0 ? (
                <div className="grid gap-4">
                  {dietas.map((dieta: any) => (
                    <Card key={dieta.id} className="border border-border hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{dieta.nombre}</h3>
                            <p className="text-muted-foreground text-sm mb-2">{dieta.descripcion}</p>
                            <div className="flex gap-4 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Target className="h-4 w-4" />
                                {dieta.objetivoCaloriasdiarias} cal/día
                              </div>
                            </div>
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
              ) : (
                <div className="text-center py-8">
                  <ChefHat className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-semibold mb-2">No hay dietas creadas</h3>
                  <p className="text-muted-foreground mb-4">
                    Crea tu primera dieta para comenzar a asignarla a tus clientes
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
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Crear Nueva Dieta</DialogTitle>
              <DialogDescription>
                Crea una dieta personalizada con comidas detalladas
              </DialogDescription>
            </DialogHeader>

            <Form {...dietForm}>
              <form onSubmit={dietForm.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={dietForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre de la Dieta</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Dieta de Pérdida de Peso" {...field} />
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

                {/* Sección de comidas */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Comidas</h3>
                    <Badge variant="secondary">{comidas.length} comidas agregadas</Badge>
                  </div>

                  {/* Formulario para agregar comida */}
                  <Card className="border-dashed">
                    <CardContent className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <Label>Nombre de la Comida</Label>
                          <Input
                            value={currentComida.nombre || ""}
                            onChange={(e) => setCurrentComida(prev => ({ ...prev, nombre: e.target.value }))}
                            placeholder="Ej: Pollo a la plancha con verduras"
                          />
                        </div>
                        <div>
                          <Label>Tipo de Comida</Label>
                          <Select
                            value={currentComida.tipo}
                            onValueChange={(value) => setCurrentComida(prev => ({ ...prev, tipo: value as any }))}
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
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <Label>Calorías</Label>
                          <Input
                            type="number"
                            value={currentComida.calorias || ""}
                            onChange={(e) => setCurrentComida(prev => ({ ...prev, calorias: Number(e.target.value) }))}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <Label>Proteínas (g)</Label>
                          <Input
                            type="number"
                            value={currentComida.proteinas || ""}
                            onChange={(e) => setCurrentComida(prev => ({ ...prev, proteinas: Number(e.target.value) }))}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <Label>Carbohidratos (g)</Label>
                          <Input
                            type="number"
                            value={currentComida.carbohidratos || ""}
                            onChange={(e) => setCurrentComida(prev => ({ ...prev, carbohidratos: Number(e.target.value) }))}
                            placeholder="0"
                          />
                        </div>
                        <div>
                          <Label>Grasas (g)</Label>
                          <Input
                            type="number"
                            value={currentComida.grasas || ""}
                            onChange={(e) => setCurrentComida(prev => ({ ...prev, grasas: Number(e.target.value) }))}
                            placeholder="0"
                          />
                        </div>
                      </div>

                      <div className="mb-4">
                        <Label>Ingredientes</Label>
                        <div className="flex gap-2 mb-2">
                          <Input
                            value={ingredienteActual}
                            onChange={(e) => setIngredienteActual(e.target.value)}
                            placeholder="Agregar ingrediente..."
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addIngrediente())}
                          />
                          <Button type="button" onClick={addIngrediente}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        {currentComida.ingredientes && currentComida.ingredientes.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {currentComida.ingredientes.map((ingrediente, index) => (
                              <Badge key={index} variant="secondary" className="flex items-center gap-1">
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

                      <div className="mb-4">
                        <Label>Instrucciones de Preparación</Label>
                        <Textarea
                          value={currentComida.instrucciones || ""}
                          onChange={(e) => setCurrentComida(prev => ({ ...prev, instrucciones: e.target.value }))}
                          placeholder="Describe cómo preparar esta comida..."
                          rows={3}
                        />
                      </div>

                      <Button type="button" onClick={addComida} className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Agregar Comida
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Lista de comidas agregadas */}
                  {comidas.length > 0 && (
                    <div className="space-y-2">
                      {comidas.map((comida, index) => (
                        <Card key={index}>
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-medium">{comida.nombre}</h4>
                                <p className="text-sm text-muted-foreground capitalize">{comida.tipo}</p>
                                <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                                  <span>{comida.calorias} cal</span>
                                  <span>{comida.proteinas}g prot</span>
                                  <span>{comida.carbohidratos}g carb</span>
                                  <span>{comida.grasas}g grasa</span>
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => removeComida(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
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
                              {usuario.nombre} - {usuario.email}
                            </SelectItem>
                          )) : (
                            <SelectItem value="">No hay usuarios disponibles</SelectItem>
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
                    {assignDietMutation.isPending ? "Asignando..." : "Asignar Dieta"}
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