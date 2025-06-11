
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Rutina, type User, type Ejercicio } from "@shared/schema";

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
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  Target, 
  Dumbbell, 
  Users,
  Eye,
  Edit,
  Trash2,
  X,
  UserPlus,
  Calendar,
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Zap
} from "lucide-react";

const ejercicioRutinaSchema = z.object({
  ejercicioId: z.number(),
  orden: z.number(),
  series: z.number().min(1),
  repeticiones: z.string().min(1),
  duracion: z.number().optional(),
  descanso: z.number().min(0).default(60),
  peso: z.number().optional(),
  notas: z.string().optional()
});

const routineFormSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().min(1, "La descripción es requerida"),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  tiempoEstimado: z.number().min(1, "El tiempo debe ser mayor a 0"),
  imagenUrl: z.string().optional(),
  esPublica: z.boolean().default(false),
  ejercicios: z.array(ejercicioRutinaSchema).min(1, "Debe incluir al menos un ejercicio")
});

type RoutineFormData = z.infer<typeof routineFormSchema>;

interface AssignmentDialogProps {
  rutina: Rutina;
  usuarios: User[];
  onAssign: (rutinaId: number, usuarioIds: number[], diasSemana: string[]) => void;
  isLoading: boolean;
}

function AssignmentDialog({ rutina, usuarios, onAssign, isLoading }: AssignmentDialogProps) {
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [selectedDays, setSelectedDays] = useState<string[]>([]);

  const diasSemana = [
    { id: 'lunes', label: 'Lunes' },
    { id: 'martes', label: 'Martes' },
    { id: 'miercoles', label: 'Miércoles' },
    { id: 'jueves', label: 'Jueves' },
    { id: 'viernes', label: 'Viernes' },
    { id: 'sabado', label: 'Sábado' },
    { id: 'domingo', label: 'Domingo' }
  ];

  const handleUserToggle = (userId: number) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleDayToggle = (day: string) => {
    setSelectedDays(prev => 
      prev.includes(day) 
        ? prev.filter(d => d !== day)
        : [...prev, day]
    );
  };

  const handleAssign = () => {
    if (selectedUsers.length > 0 && selectedDays.length > 0) {
      onAssign(rutina.id, selectedUsers, selectedDays);
    }
  };

  return (
    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Asignar Rutina: {rutina.nombre}</DialogTitle>
        <DialogDescription>
          Selecciona los usuarios y días de la semana para asignar esta rutina
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6">
        {/* Selección de días */}
        <div>
          <Label className="text-sm font-medium">Días de la semana</Label>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {diasSemana.map((dia) => (
              <div key={dia.id} className="flex items-center space-x-2">
                <Checkbox
                  id={dia.id}
                  checked={selectedDays.includes(dia.id)}
                  onCheckedChange={() => handleDayToggle(dia.id)}
                />
                <Label htmlFor={dia.id} className="text-sm">{dia.label}</Label>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Selección de usuarios */}
        <div>
          <Label className="text-sm font-medium">Usuarios</Label>
          <div className="space-y-2 mt-2 max-h-64 overflow-y-auto">
            {usuarios.filter(u => u.rol === 'usuario').map((usuario) => (
              <div key={usuario.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded">
                <Checkbox
                  id={`user-${usuario.id}`}
                  checked={selectedUsers.includes(usuario.id)}
                  onCheckedChange={() => handleUserToggle(usuario.id)}
                />
                <div className="flex-1">
                  <Label htmlFor={`user-${usuario.id}`} className="font-medium">
                    {usuario.nombre}
                  </Label>
                  <p className="text-xs text-gray-500">{usuario.email}</p>
                </div>
                {usuario.objetivo && (
                  <Badge variant="outline" className="text-xs">
                    {usuario.objetivo.replace('_', ' ')}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center pt-4">
          <div className="text-sm text-gray-600">
            {selectedUsers.length} usuario(s) • {selectedDays.length} día(s) seleccionados
          </div>
          <Button 
            onClick={handleAssign}
            disabled={selectedUsers.length === 0 || selectedDays.length === 0 || isLoading}
          >
            {isLoading ? "Asignando..." : "Asignar Rutina"}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

export default function TrainerRoutinesPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState<string>("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Rutina | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: rutinas = [], isLoading: loadingRoutines } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user
  });

  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  // Form
  const form = useForm<RoutineFormData>({
    resolver: zodResolver(routineFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "intermedio",
      tiempoEstimado: 60,
      imagenUrl: "",
      esPublica: false,
      ejercicios: []
    }
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "ejercicios"
  });

  // Mutations
  const createRoutineMutation = useMutation({
    mutationFn: async (data: RoutineFormData) => {
      return apiRequest("/api/rutinas", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          creadoPor: user.id
        })
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      setShowCreateDialog(false);
      setCurrentStep(1);
      form.reset();
      toast({
        title: "Rutina creada",
        description: "La rutina se ha creado exitosamente"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la rutina",
        variant: "destructive"
      });
    }
  });

  const assignRoutineMutation = useMutation({
    mutationFn: async ({ rutinaId, usuarioIds, diasSemana }: { 
      rutinaId: number; 
      usuarioIds: number[]; 
      diasSemana: string[] 
    }) => {
      const promises = [];
      for (const usuarioId of usuarioIds) {
        for (const dia of diasSemana) {
          promises.push(
            apiRequest("/api/rutinas/asignar", {
              method: "POST",
              body: JSON.stringify({
                usuarioId,
                rutinaId,
                entrenadorId: user.id,
                diaSemana: dia
              })
            })
          );
        }
      }
      return Promise.all(promises);
    },
    onSuccess: (_, { usuarioIds, diasSemana }) => {
      setShowAssignDialog(false);
      setSelectedRoutine(null);
      toast({
        title: "Rutina asignada",
        description: `Rutina asignada a ${usuarioIds.length} usuario(s) para ${diasSemana.length} día(s)`
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo asignar la rutina",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: RoutineFormData) => {
    createRoutineMutation.mutate(data);
  };

  const addExercise = () => {
    append({
      ejercicioId: 0,
      orden: fields.length + 1,
      series: 3,
      repeticiones: "12",
      duracion: 0,
      descanso: 60,
      peso: 0,
      notas: ""
    });
  };

  const filteredRutinas = rutinas.filter((rutina: Rutina) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDifficulty = filterDifficulty === "all" || rutina.dificultad === filterDifficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="container mx-auto p-4 space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Gestión de Rutinas</h1>
                  <p className="text-gray-600">Crea y administra rutinas de ejercicio para tus clientes</p>
                </div>
                <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
                  <Dumbbell className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Controles */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar rutinas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Dificultad" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="principiante">Principiante</SelectItem>
                  <SelectItem value="intermedio">Intermedio</SelectItem>
                  <SelectItem value="avanzado">Avanzado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nueva Rutina
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Rutina</DialogTitle>
                  <DialogDescription>
                    Paso {currentStep} de {totalSteps}: {
                      currentStep === 1 ? "Información básica" :
                      currentStep === 2 ? "Ejercicios" : "Revisión"
                    }
                  </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {currentStep === 1 && (
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Nombre de la rutina</FormLabel>
                              <FormControl>
                                <Input placeholder="Ej: Rutina para principiantes" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descripción</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe el objetivo y características de la rutina..."
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="dificultad"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Dificultad</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Seleccionar" />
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
                            control={form.control}
                            name="tiempoEstimado"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Tiempo estimado (minutos)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    placeholder="60"
                                    {...field}
                                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="esPublica"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">Rutina pública</FormLabel>
                                <FormDescription>
                                  Permitir que otros entrenadores vean esta rutina
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {currentStep === 2 && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-medium">Ejercicios de la rutina</h3>
                          <Button type="button" onClick={addExercise} variant="outline">
                            <Plus className="w-4 h-4 mr-2" />
                            Agregar ejercicio
                          </Button>
                        </div>

                        <ScrollArea className="h-96">
                          <div className="space-y-4">
                            {fields.map((field, index) => (
                              <Card key={field.id} className="p-4">
                                <div className="flex items-center justify-between mb-4">
                                  <h4 className="font-medium">Ejercicio {index + 1}</h4>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => remove(index)}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.ejercicioId`}
                                    render={({ field }) => (
                                      <FormItem className="col-span-2">
                                        <FormLabel>Ejercicio</FormLabel>
                                        <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                                          <FormControl>
                                            <SelectTrigger>
                                              <SelectValue placeholder="Seleccionar ejercicio" />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            {ejercicios.map((ejercicio: Ejercicio) => (
                                              <SelectItem key={ejercicio.id} value={ejercicio.id.toString()}>
                                                {ejercicio.nombre}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.series`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Series</FormLabel>
                                        <FormControl>
                                          <Input 
                                            type="number" 
                                            {...field}
                                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.repeticiones`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Repeticiones</FormLabel>
                                        <FormControl>
                                          <Input placeholder="12 o 12-15" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.descanso`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Descanso (seg)</FormLabel>
                                        <FormControl>
                                          <Input 
                                            type="number" 
                                            {...field}
                                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.peso`}
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Peso (kg) - Opcional</FormLabel>
                                        <FormControl>
                                          <Input 
                                            type="number" 
                                            {...field}
                                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />

                                  <FormField
                                    control={form.control}
                                    name={`ejercicios.${index}.notas`}
                                    render={({ field }) => (
                                      <FormItem className="col-span-2">
                                        <FormLabel>Notas - Opcional</FormLabel>
                                        <FormControl>
                                          <Textarea 
                                            placeholder="Instrucciones especiales..."
                                            {...field} 
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              </Card>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    )}

                    {currentStep === 3 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-medium">Revisión de la rutina</h3>
                        
                        <Card className="p-4">
                          <h4 className="font-medium mb-2">Información general</h4>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">Nombre:</span>
                              <p className="font-medium">{form.watch("nombre")}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Dificultad:</span>
                              <p className="font-medium">{form.watch("dificultad")}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Tiempo estimado:</span>
                              <p className="font-medium">{form.watch("tiempoEstimado")} min</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Ejercicios:</span>
                              <p className="font-medium">{fields.length} ejercicios</p>
                            </div>
                          </div>
                          <div className="mt-4">
                            <span className="text-gray-600">Descripción:</span>
                            <p className="text-sm mt-1">{form.watch("descripcion")}</p>
                          </div>
                        </Card>

                        <Card className="p-4">
                          <h4 className="font-medium mb-2">Lista de ejercicios</h4>
                          <div className="space-y-2">
                            {fields.map((field, index) => {
                              const ejercicioId = form.watch(`ejercicios.${index}.ejercicioId`);
                              const ejercicio = ejercicios.find((e: Ejercicio) => e.id === ejercicioId);
                              return (
                                <div key={field.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                                  <div>
                                    <span className="font-medium">{ejercicio?.nombre || "Ejercicio no seleccionado"}</span>
                                    <div className="text-xs text-gray-600">
                                      {form.watch(`ejercicios.${index}.series`)} series × {form.watch(`ejercicios.${index}.repeticiones`)} reps
                                      • {form.watch(`ejercicios.${index}.descanso`)}s descanso
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </Card>
                      </div>
                    )}

                    <div className="flex justify-between pt-6 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
                        disabled={currentStep === 1}
                      >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Anterior
                      </Button>

                      {currentStep < totalSteps ? (
                        <Button
                          type="button"
                          onClick={() => setCurrentStep(Math.min(totalSteps, currentStep + 1))}
                          disabled={
                            (currentStep === 1 && (!form.watch("nombre") || !form.watch("descripcion"))) ||
                            (currentStep === 2 && fields.length === 0)
                          }
                        >
                          Siguiente
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      ) : (
                        <Button
                          type="submit"
                          disabled={createRoutineMutation.isPending}
                        >
                          {createRoutineMutation.isPending ? "Creando..." : "Crear Rutina"}
                        </Button>
                      )}
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>

          {/* Lista de rutinas */}
          <div className="grid gap-4">
            {loadingRoutines ? (
              <div className="text-center py-8">Cargando rutinas...</div>
            ) : filteredRutinas.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Dumbbell className="mx-auto h-12 w-12 mb-4" />
                <h3 className="text-lg font-semibold mb-2">No hay rutinas creadas</h3>
                <p>Comienza creando tu primera rutina de ejercicios</p>
              </div>
            ) : (
              filteredRutinas.map((rutina: Rutina) => (
                <Card key={rutina.id} className="border border-border hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg mb-2">{rutina.nombre}</h3>
                        <p className="text-muted-foreground mb-3">{rutina.descripcion}</p>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                          <div className="flex items-center gap-1">
                            <Target className="h-4 w-4" />
                            {rutina.dificultad}
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {rutina.tiempoEstimado} min
                          </div>
                          <div className="flex items-center gap-1">
                            <Activity className="h-4 w-4" />
                            {rutina.ejercicios?.length || 0} ejercicios
                          </div>
                          {rutina.esPublica && (
                            <Badge variant="secondary" className="text-xs">
                              Pública
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setSelectedRoutine(rutina);
                            setShowAssignDialog(true);
                          }}
                        >
                          <UserPlus className="h-4 w-4 mr-1" />
                          Asignar
                        </Button>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          Ver
                        </Button>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4 mr-1" />
                          Editar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Dialog de asignación */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        {selectedRoutine && (
          <AssignmentDialog
            rutina={selectedRoutine}
            usuarios={usuarios}
            onAssign={(rutinaId, usuarioIds, diasSemana) => 
              assignRoutineMutation.mutate({ rutinaId, usuarioIds, diasSemana })
            }
            isLoading={assignRoutineMutation.isPending}
          />
        )}
      </Dialog>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}
