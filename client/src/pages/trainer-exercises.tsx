import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus, Edit, Trash2, Dumbbell, Eye } from "lucide-react";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const categoriaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  color: z.string().min(1, "Selecciona un color"),
  icono: z.string().min(1, "Selecciona un icono"),
});

const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  categoriaId: z.number().min(1, "Selecciona una categoría"),
  parteCuerpo: z.string().min(1, "Selecciona grupo muscular"),
  dificultad: z.string().min(1, "Selecciona dificultad"),
  equipamiento: z.string().min(1, "Selecciona equipamiento"),
  descripcion: z.string().optional(),
  instrucciones: z.string().optional(),
  calorias: z.number().optional(),
  duracion: z.number().optional(),
  imagenUrl: z.string().optional(), // Añadido campo para la URL de la imagen
});

const colores = [
  { value: "#3B82F6", label: "Azul" },
  { value: "#10B981", label: "Verde" },
  { value: "#F59E0B", label: "Amarillo" },
  { value: "#EF4444", label: "Rojo" },
  { value: "#8B5CF6", label: "Púrpura" },
  { value: "#06B6D4", label: "Cian" },
];

const iconos = [
  { value: "💪", label: "Fuerza" },
  { value: "🏃", label: "Cardio" },
  { value: "🧘", label: "Flexibilidad" },
  { value: "⚖️", label: "Equilibrio" },
  { value: "🎯", label: "Precisión" },
  { value: "🔥", label: "Intenso" },
];

export default function TrainerExercises() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedTab, setSelectedTab] = useState<"categorias" | "ejercicios">("categorias");
  const [showCategoriaForm, setShowCategoriaForm] = useState(false);
  const [showEjercicioForm, setShowEjercicioForm] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<any>(null);
  const [editingEjercicio, setEditingEjercicio] = useState<any>(null);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Obtener categorías
  const { data: categorias = [] } = useQuery({
    queryKey: ["/api/categorias"],
  });

  // Obtener ejercicios
  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
  });

  // Forms
  const categoriaForm = useForm({
    resolver: zodResolver(categoriaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      color: "",
      icono: "",
    },
  });

  const ejercicioForm = useForm({
    resolver: zodResolver(ejercicioSchema),
    defaultValues: {
      nombre: "",
      categoriaId: 0,
      parteCuerpo: "",
      dificultad: "",
      equipamiento: "",
      descripcion: "",
      instrucciones: "",
      calorias: 0,
      duracion: 0,
      imagenUrl: "", // Inicializar el campo de la imagen
    },
  });

  // Mutations
  const createCategoriaMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/categorias", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setShowCategoriaForm(false);
      categoriaForm.reset();
      toast({ title: "Categoría creada correctamente" });
    },
    onError: () => {
      toast({ title: "Error al crear categoría", variant: "destructive" });
    },
  });

  const updateCategoriaMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return await apiRequest(`/api/categorias/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      setEditingCategoria(null);
      categoriaForm.reset();
      toast({ title: "Categoría actualizada correctamente" });
    },
    onError: () => {
      toast({ title: "Error al actualizar categoría", variant: "destructive" });
    },
  });

  const deleteCategoriaMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/categorias/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categorias"] });
      toast({ title: "Categoría eliminada correctamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar categoría", variant: "destructive" });
    },
  });

  const createEjercicioMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/ejercicios", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setShowEjercicioForm(false);
      ejercicioForm.reset();
      toast({ title: "Ejercicio creado correctamente" });
    },
    onError: () => {
      toast({ title: "Error al crear ejercicio", variant: "destructive" });
    },
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return await apiRequest(`/api/ejercicios/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      setEditingEjercicio(null);
      ejercicioForm.reset();
      toast({ title: "Ejercicio actualizado correctamente" });
    },
    onError: () => {
      toast({ title: "Error al actualizar ejercicio", variant: "destructive" });
    },
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/ejercicios/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio eliminado correctamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar ejercicio", variant: "destructive" });
    },
  });

  const onSubmitCategoria = (data: any) => {
    if (editingCategoria) {
      updateCategoriaMutation.mutate({ id: editingCategoria.id, data });
    } else {
      createCategoriaMutation.mutate(data);
    }
  };

  const onSubmitEjercicio = (data: any) => {
    if (editingEjercicio) {
      updateEjercicioMutation.mutate({ id: editingEjercicio.id, data });
    } else {
      createEjercicioMutation.mutate(data);
    }
  };

  const handleEditCategoria = (categoria: any) => {
    setEditingCategoria(categoria);
    categoriaForm.reset({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion || "",
      color: categoria.color,
      icono: categoria.icono,
    });
    setShowCategoriaForm(true);
  };

  const handleEditEjercicio = (ejercicio: any) => {
    setEditingEjercicio(ejercicio);
    ejercicioForm.reset({
      nombre: ejercicio.nombre,
      categoriaId: ejercicio.categoriaId,
      parteCuerpo: ejercicio.parteCuerpo,
      dificultad: ejercicio.dificultad,
      equipamiento: ejercicio.equipamiento,
      descripcion: ejercicio.descripcion || "",
      instrucciones: ejercicio.instrucciones || "",
      calorias: ejercicio.calorias || 0,
      duracion: ejercicio.duracion || 0,
      imagenUrl: ejercicio.imagenUrl || "", // Cargar la URL de la imagen al editar
    });
    setShowEjercicioForm(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => setLocation("/trainer")}
                className="text-gray-600"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Volver al Dashboard
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Gestión de Ejercicios</h1>
                <p className="text-gray-600">Administra categorías y ejercicios</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="p-6 space-y-6">
        {/* Tabs */}
        <div className="flex space-x-4">
          <Button 
            variant={selectedTab === "categorias" ? "default" : "outline"}
            onClick={() => setSelectedTab("categorias")}
          >
            Categorías ({categorias.length})
          </Button>
          <Button 
            variant={selectedTab === "ejercicios" ? "default" : "outline"}
            onClick={() => setSelectedTab("ejercicios")}
          >
            Ejercicios ({ejercicios.length})
          </Button>
        </div>

        {/* Categorías Tab */}
        {selectedTab === "categorias" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Categorías de Ejercicios</h2>
              <Dialog open={showCategoriaForm} onOpenChange={setShowCategoriaForm}>
                <DialogTrigger asChild>
                  <Button onClick={() => {
                    setEditingCategoria(null);
                    categoriaForm.reset();
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Nueva Categoría
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {editingCategoria ? "Editar Categoría" : "Nueva Categoría"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingCategoria ? "Modifica los datos de la categoría" : "Crea una nueva categoría de ejercicios"}
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...categoriaForm}>
                    <form onSubmit={categoriaForm.handleSubmit(onSubmitCategoria)} className="space-y-4">
                      <FormField
                        control={categoriaForm.control}
                        name="nombre"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre</FormLabel>
                            <FormControl>
                              <Input placeholder="Ej: Cardio, Fuerza..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={categoriaForm.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Descripción opcional" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={categoriaForm.control}
                        name="color"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Color</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona un color" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {colores.map((color) => (
                                  <SelectItem key={color.value} value={color.value}>
                                    <div className="flex items-center space-x-2">
                                      <div 
                                        className="w-4 h-4 rounded-full" 
                                        style={{ backgroundColor: color.value }}
                                      />
                                      <span>{color.label}</span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={categoriaForm.control}
                        name="icono"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Icono</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona un icono" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {iconos.map((icono) => (
                                  <SelectItem key={icono.value} value={icono.value}>
                                    <div className="flex items-center space-x-2">
                                      <span className="text-lg">{icono.value}</span>
                                      <span>{icono.label}</span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <DialogFooter>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowCategoriaForm(false)}
                        >
                          Cancelar
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={createCategoriaMutation.isPending || updateCategoriaMutation.isPending}
                        >
                          {editingCategoria ? "Actualizar" : "Crear"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categorias.map((categoria: any) => (
                <Card key={categoria.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                          style={{ backgroundColor: categoria.color }}
                        >
                          {categoria.icono}
                        </div>
                        <div>
                          <CardTitle className="text-lg">{categoria.nombre}</CardTitle>
                          <Badge variant={categoria.activa ? "default" : "secondary"}>
                            {categoria.activa ? "Activa" : "Inactiva"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex space-x-1">
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => handleEditCategoria(categoria)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => deleteCategoriaMutation.mutate(categoria.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {categoria.descripcion && (
                    <CardContent>
                      <p className="text-sm text-gray-600">{categoria.descripcion}</p>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Ejercicios Tab */}
        {selectedTab === "ejercicios" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Ejercicios</h2>
              <Dialog open={showEjercicioForm} onOpenChange={setShowEjercicioForm}>
                <DialogTrigger asChild>
                  <Button onClick={() => {
                    setEditingEjercicio(null);
                    ejercicioForm.reset();
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Nuevo Ejercicio
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      {editingEjercicio ? "Editar Ejercicio" : "Nuevo Ejercicio"}
                    </DialogTitle>
                    <DialogDescription>
                      {editingEjercicio ? "Modifica los datos del ejercicio" : "Crea un nuevo ejercicio"}
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...ejercicioForm}>
                    <form onSubmit={ejercicioForm.handleSubmit(onSubmitEjercicio)} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={ejercicioForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej: Flexiones, Sentadillas..." {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={ejercicioForm.control}
                          name="categoriaId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Categoría</FormLabel>
                              <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecciona categoría" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {categorias.map((categoria: any) => (
                                    <SelectItem key={categoria.id} value={categoria.id.toString()}>
                                      {categoria.icono} {categoria.nombre}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <FormField
                          control={ejercicioForm.control}
                          name="parteCuerpo"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Grupo Muscular</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecciona grupo muscular" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="pecho">💪 Pecho</SelectItem>
                                  <SelectItem value="espalda">🏋️ Espalda</SelectItem>
                                  <SelectItem value="piernas">🦵 Piernas</SelectItem>
                                  <SelectItem value="hombros">💪 Hombros</SelectItem>
                                  <SelectItem value="brazos">💪 Brazos</SelectItem>
                                  <SelectItem value="abdomen">🔥 Abdomen</SelectItem>
                                  <SelectItem value="cardio">❤️ Cardio</SelectItem>
                                  <SelectItem value="cuerpo_completo">🎯 Cuerpo Completo</SelectItem>
                                  <SelectItem value="gluteos">🍑 Glúteos</SelectItem>
                                  <SelectItem value="pantorrillas">🦵 Pantorrillas</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={ejercicioForm.control}
                          name="dificultad"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dificultad</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecciona" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="principiante">Principiante</SelectItem>
                                  <SelectItem value="intermedio">Intermedio</SelectItem>
                                  <SelectItem value="avanzado">Avanzado</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={ejercicioForm.control}
                          name="equipamiento"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Equipamiento</FormLabel>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Selecciona" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="ninguno">Sin equipamiento</SelectItem>
                                  <SelectItem value="mancuernas">Mancuernas</SelectItem>
                                  <SelectItem value="barra">Barra</SelectItem>
                                  <SelectItem value="maquina">Máquina</SelectItem>
                                  <SelectItem value="banda_resistencia">Banda de resistencia</SelectItem>
                                  <SelectItem value="kettlebell">Kettlebell</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={ejercicioForm.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Descripción</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Descripción del ejercicio" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={ejercicioForm.control}
                        name="instrucciones"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Instrucciones</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Instrucciones paso a paso" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={ejercicioForm.control}
                          name="calorias"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Calorías (por minuto)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="0" 
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={ejercicioForm.control}
                          name="duracion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Duración estimada (min)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  placeholder="0" 
                                  {...field}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Imagen del ejercicio</Label>
                          <Input 
                            type="file" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                // Aquí podrías implementar la subida de archivo
                                const url = URL.createObjectURL(file);
                                ejercicioForm.setValue('imagenUrl', url);
                              }
                            }}
                          />
                          <p className="text-xs text-gray-500">Formatos: JPG, PNG, WEBP (máx. 5MB)</p>
                        </div>
                        <div className="space-y-2">
                          <Label>Vista previa</Label>
                          {ejercicioForm.watch('imagenUrl') ? (
                            <div className="w-20 h-20 rounded-lg overflow-hidden border">
                              <img 
                                src={ejercicioForm.watch('imagenUrl')} 
                                alt="Vista previa"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="w-20 h-20 rounded-lg border border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
                              <span className="text-xs text-gray-400">Sin imagen</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <DialogFooter>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowEjercicioForm(false)}
                        >
                          Cancelar
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                        >
                          {editingEjercicio ? "Actualizar" : "Crear"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ejercicios.map((ejercicio: any) => {
                const categoria = categorias.find((c: any) => c.id === ejercicio.categoriaId);
                return (
                  <Card key={ejercicio.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">{ejercicio.nombre}</CardTitle>
                          <div className="flex items-center space-x-2 mt-1">
                            {categoria && (
                              <Badge style={{ backgroundColor: categoria.color }}>
                                {categoria.icono} {categoria.nombre}
                              </Badge>
                            )}
                            <Badge variant="outline">{ejercicio.dificultad}</Badge>
                          </div>
                        </div>
                        <div className="flex space-x-1">
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleEditEjercicio(ejercicio)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => deleteEjercicioMutation.mutate(ejercicio.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center space-x-2">
                          <strong>Grupo muscular:</strong>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {ejercicio.parteCuerpo === 'pecho' && '💪 Pecho'}
                            {ejercicio.parteCuerpo === 'espalda' && '🏋️ Espalda'}
                            {ejercicio.parteCuerpo === 'piernas' && '🦵 Piernas'}
                            {ejercicio.parteCuerpo === 'hombros' && '💪 Hombros'}
                            {ejercicio.parteCuerpo === 'brazos' && '💪 Brazos'}
                            {ejercicio.parteCuerpo === 'abdomen' && '🔥 Abdomen'}
                            {ejercicio.parteCuerpo === 'cardio' && '❤️ Cardio'}
                            {ejercicio.parteCuerpo === 'cuerpo_completo' && '🎯 Cuerpo Completo'}
                            {ejercicio.parteCuerpo === 'gluteos' && '🍑 Glúteos'}
                            {ejercicio.parteCuerpo === 'pantorrillas' && '🦵 Pantorrillas'}
                            {!['pecho', 'espalda', 'piernas', 'hombros', 'brazos', 'abdomen', 'cardio', 'cuerpo_completo', 'gluteos', 'pantorrillas'].includes(ejercicio.parteCuerpo) && ejercicio.parteCuerpo}
                          </span>
                        </div>
                        <p><strong>Equipamiento:</strong> {ejercicio.equipamiento}</p>
                        {ejercicio.calorias && (
                          <p><strong>Calorías:</strong> {ejercicio.calorias}/min</p>
                        )}
                        {ejercicio.duracion && (
                          <p><strong>Duración:</strong> {ejercicio.duracion} min</p>
                        )}
                        {ejercicio.descripcion && (
                          <p className="text-gray-600 mt-2">{ejercicio.descripcion}</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}