import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertRutinaSchema, type InsertRutina, type User, type Rutina, type Ejercicio } from "@shared/schema";
import { 
  Calendar, 
  Clock, 
  Dumbbell, 
  Play, 
  Check, 
  Plus, 
  Edit, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Target, 
  Flame, 
  Timer,
  Activity,
  CheckCircle,
  Circle,
  Zap,
  Trophy,
  TrendingUp,
  Heart,
  Star,
  RotateCcw,
  Pause
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, addDays, startOfWeek, isSameDay, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import Exercises from "@/pages/exercises";
import { z } from "zod";

interface RutinaWithDetails extends Rutina {
  ejerciciosDetalle?: Ejercicio[];
}

interface RutinaAsignada {
  id: number;
  usuarioId: number;
  rutinaId: number;
  entrenadorId: number;
  diaSemana: string;
  fechaAsignacion: string;
  activa: boolean;
  rutina: RutinaWithDetails;
}

interface RutinaCompletada {
  id: number;
  usuarioId: number;
  rutinaAsignadaId: number;
  fecha: string;
  completada: boolean;
  ejerciciosCompletados: Array<{
    ejercicioId: number;
    completado: boolean;
    series: number;
    repeticiones: number;
  }>;
  tiempoTotal?: number;
  notas?: string;
}

interface ActiveWorkoutProps {
  rutina: RutinaAsignada;
  rutinaCompletada: RutinaCompletada;
  onClose: () => void;
  onComplete: () => void;
}

function ActiveWorkout({ rutina, rutinaCompletada, onClose, onComplete }: ActiveWorkoutProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tiempoInicio] = useState(Date.now());
  const [tiempoTranscurrido, setTiempoTranscurrido] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTiempoTranscurrido(Math.floor((Date.now() - tiempoInicio) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [tiempoInicio]);

  const actualizarEjercicioMutation = useMutation({
    mutationFn: async ({ ejercicioId, completado }: { ejercicioId: number; completado: boolean }) => {
      return apiRequest(`/api/rutinas/${rutinaCompletada.id}/ejercicio/${ejercicioId}`, {
        method: "PATCH",
        body: JSON.stringify({ completado }),
        headers: { "Content-Type": "application/json" }
      });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['/api/rutinas/completadas'], (old: any) => 
        old?.map((r: any) => r.id === data.id ? data : r) || []
      );

      if (data.completada) {
        toast({
          title: "¡Rutina completada!",
          description: "Has terminado todos los ejercicios de la rutina",
        });
        onComplete();
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el ejercicio",
        variant: "destructive",
      });
    }
  });

  const formatTiempo = (segundos: number) => {
    const minutos = Math.floor(segundos / 60);
    const segs = segundos % 60;
    return `${minutos}:${segs.toString().padStart(2, '0')}`;
  };

  const ejerciciosCompletos = rutinaCompletada.ejerciciosCompletados?.filter(e => e.completado).length || 0;
  const totalEjercicios = rutinaCompletada.ejerciciosCompletados?.length || 0;
  const progreso = totalEjercicios > 0 ? (ejerciciosCompletos / totalEjercicios) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-white">
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Salir
            </Button>
            <div className="text-center">
              <div className="flex items-center text-lg font-semibold">
                <Timer className="w-5 h-5 mr-2" />
                {formatTiempo(tiempoTranscurrido)}
              </div>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-xl font-bold">{rutina.rutina.nombre}</h1>
            <div className="flex items-center mt-2 text-sm opacity-90">
              <Target className="w-4 h-4 mr-1" />
              {ejerciciosCompletos}/{totalEjercicios} ejercicios completados
            </div>

            <div className="mt-2 bg-white/20 rounded-full h-2">
              <div 
                className="bg-white rounded-full h-2 transition-all duration-300"
                style={{ width: `${progreso}%` }}
              />
            </div>
          </div>
        </div>

        {/* Lista de ejercicios */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {rutina.rutina.ejercicios?.map((ejercicio, index) => {
              const ejercicioCompletado = rutinaCompletada.ejerciciosCompletados?.find(
                e => e.ejercicioId === ejercicio.ejercicioId
              );
              const isCompleted = ejercicioCompletado?.completado || false;

              return (
                <Card key={ejercicio.ejercicioId} className={`transition-all ${isCompleted ? 'bg-green-50 border-green-200' : 'hover:shadow-md'}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                            isCompleted ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
                          }`}>
                            {isCompleted ? <Check className="w-4 h-4" /> : index + 1}
                          </div>
                          <h3 className="font-semibold text-gray-900">Ejercicio {index + 1}</h3>
                        </div>

                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div className="text-center p-2 bg-blue-50 rounded-lg">
                            <div className="font-semibold text-blue-700">{ejercicio.series}</div>
                            <div className="text-blue-600">Series</div>
                          </div>
                          <div className="text-center p-2 bg-orange-50 rounded-lg">
                            <div className="font-semibold text-orange-700">{ejercicio.repeticiones}</div>
                            <div className="text-orange-600">Reps</div>
                          </div>
                          <div className="text-center p-2 bg-purple-50 rounded-lg">
                            <div className="font-semibold text-purple-700">{ejercicio.descanso}s</div>
                            <div className="text-purple-600">Descanso</div>
                          </div>
                        </div>
                      </div>

                      <Checkbox
                        checked={isCompleted}
                        onCheckedChange={(checked) => {
                          actualizarEjercicioMutation.mutate({
                            ejercicioId: ejercicio.ejercicioId,
                            completado: checked as boolean
                          });
                        }}
                        className="ml-4 w-6 h-6"
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}

const categoriaFormSchema = z.object({
  nombre: z.string().min(2, {
    message: "Category name must be at least 2 characters.",
  }),
  descripcion: z.string().optional(),
  icono: z.string().optional(),
  imagenUrl: z.string().optional(),
  color: z.string().optional(),
});

const ejercicioFormSchema = z.object({
  nombre: z.string().min(2, {
    message: "Exercise name must be at least 2 characters.",
  }),
  descripcion: z.string().optional(),
  instrucciones: z.string().optional(),
  categoriaId: z.number(),
  parteCuerpo: z.string().optional(),
  dificultad: z.enum(["principiante", "intermedio", "avanzado"]).default("principiante"),
  equipamiento: z.string().optional(),
  duracion: z.number().optional(),
  repeticiones: z.number().optional(),
  series: z.number().optional(),
  descanso: z.number().optional(),
  calorias: z.number().optional(),
  imagenUrl: z.string().optional(),
  videoUrl: z.string().optional(),
});

export default function RoutinesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [activeWorkout, setActiveWorkout] = useState<{ rutina: RutinaAsignada; rutinaCompletada: RutinaCompletada } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedEquipment, setSelectedEquipment] = useState('all');
  const [selectedExercise, setSelectedExercise] = useState(null);

  if (!user) {
    return null;
  }

  // Obtener rutinas del usuario
  const { data: rutinasUsuario = [] } = useQuery({
    queryKey: ['/api/rutinas/usuario'],
    enabled: !!user,
  });

  // Obtener rutinas completadas
  const { data: rutinasCompletadas = [] } = useQuery({
    queryKey: ['/api/rutinas/completadas'],
    enabled: !!user,
  });

  // Obtener todas las rutinas para entrenadores
  const { data: todasLasRutinas = [] } = useQuery({
    queryKey: ['/api/rutinas'],
    enabled: user?.rol === 'entrenador',
  });

  // Obtener ejercicios
  const { data: ejercicios = [] } = useQuery({
    queryKey: ['/api/ejercicios'],
    enabled: !!user,
  });

  // Obtener categorías
  const { data: categorias = [] } = useQuery({
    queryKey: ['/api/categorias'],
    enabled: !!user,
  });

  // Crear rutina
  const createRutinaMutation = useMutation({
    mutationFn: async (data: InsertRutina) => {
      return apiRequest('/api/rutinas', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      setShowCreateModal(false);
      toast({
        title: "Rutina creada",
        description: "La rutina se ha creado exitosamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la rutina",
        variant: "destructive",
      });
    }
  });

  // Iniciar rutina
  const iniciarRutinaMutation = useMutation({
    mutationFn: async (rutinaAsignadaId: number) => {
      return apiRequest('/api/rutinas/iniciar', {
        method: 'POST',
        body: JSON.stringify({ rutinaAsignadaId }),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: (rutinaCompletada, rutinaAsignadaId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas/completadas'] });
      const rutina = rutinasUsuario.find((r: RutinaAsignada) => r.id === rutinaAsignadaId);
      if (rutina) {
        setActiveWorkout({ rutina, rutinaCompletada });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo iniciar la rutina",
        variant: "destructive",
      });
    }
  });

  const form = useForm<InsertRutina>({
    resolver: zodResolver(insertRutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      dificultad: "intermedio",
      ejercicios: [],
      imagenUrl: "",
      tiempoEstimado: 60,
      creadoPor: user?.id,
      esPublica: false
    },
  });

  // Función para generar gradientes aleatorios
  const getRandomGradient = () => {
    const gradients = [
      'bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700',
      'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700',
      'bg-gradient-to-br from-rose-600 via-pink-600 to-purple-700',
      'bg-gradient-to-br from-orange-600 via-red-600 to-pink-700',
      'bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700',
      'bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-700',
      'bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700',
      'bg-gradient-to-br from-amber-600 via-orange-600 to-red-700',
      'bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-700',
      'bg-gradient-to-br from-purple-600 via-violet-600 to-pink-700'
    ];
    
    // Usar el ID del ejercicio como semilla para consistencia
    const index = selectedExercise?.id ? selectedExercise.id % gradients.length : Math.floor(Math.random() * gradients.length);
    return gradients[index];
  };

  // Exercise forms
  const categoryForm = useForm<z.infer<typeof categoriaFormSchema>>({
    resolver: zodResolver(categoriaFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      icono: "💪",
      imagenUrl: "",
      color: "bg-indigo-100 text-indigo-800"
    },
  });

  const exerciseForm = useForm<z.infer<typeof ejercicioFormSchema>>({
    resolver: zodResolver(ejercicioFormSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      instrucciones: "",
      categoriaId: 0,
      parteCuerpo: "",
      dificultad: "principiante",
      equipamiento: "",
      duracion: 0,
      repeticiones: 0,
      series: 0,
      descanso: 0,
      calorias: 0,
      imagenUrl: "",
      videoUrl: ""
    },
  });

  // Obtener rutinas del día actual
  const rutinasDelDia = rutinasUsuario.filter((rutina: RutinaAsignada) => {
    const today = format(new Date(), 'EEEE', { locale: es }).toLowerCase();
    return rutina.diaSemana === today && rutina.activa;
  });

  // Verificar si hay rutina completada hoy
  const rutinaCompletadaHoy = (rutinaAsignadaId: number) => {
    const today = format(selectedDate, 'yyyy-MM-dd');
    return rutinasCompletadas.find((rc: RutinaCompletada) => 
      rc.rutinaAsignadaId === rutinaAsignadaId && 
      format(parseISO(rc.fecha), 'yyyy-MM-dd') === today
    );
  };

  // Generar días de la semana
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  if (activeWorkout) {
    return (
      <ActiveWorkout
        rutina={activeWorkout.rutina}
        rutinaCompletada={activeWorkout.rutinaCompletada}
        onClose={() => setActiveWorkout(null)}
        onComplete={() => {
          setActiveWorkout(null);
          queryClient.invalidateQueries({ queryKey: ['/api/rutinas/completadas'] });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        <div className="p-4">
          <div className="max-w-md mx-auto space-y-6">
            {/* Header Banner - Estilo claro profesional */}
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold mb-2">Rutinas</h1>
                    <p className="text-gray-600">Gestiona y realiza tus entrenamientos</p>
                  </div>
                  <div className="w-16 h-16 bg-purple-500 rounded-2xl flex items-center justify-center">
                    <Dumbbell className="w-8 h-8 text-white" />
                  </div>
                </div>
              </div>
            </div>

        {user?.rol === 'entrenador' && (
          <div className="flex justify-end">
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Rutina
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Crear Nueva Rutina</DialogTitle>
                  <DialogDescription>
                    Diseña una rutina de entrenamiento personalizada
                  </DialogDescription>
                </DialogHeader>
                {/* Form para crear rutina - implementación similar a dietas */}
              </DialogContent>
            </Dialog>
          </div>
        )}

        <Tabs defaultValue="calendario" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="calendario">Calendario</TabsTrigger>
            <TabsTrigger value="rutinas">Mis Rutinas</TabsTrigger>
          </TabsList>

          <TabsContent value="calendario" className="space-y-4">
            {/* Calendario semanal */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDate(addDays(selectedDate, -7))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <h3 className="text-sm font-medium text-gray-900">
                    {format(weekStart, "d 'de' MMMM", { locale: es })} - {format(addDays(weekStart, 6), "d 'de' MMMM", { locale: es })}
                  </h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDate(addDays(selectedDate, 7))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-1">
                  {weekDays.map((day) => {
                    const dayName = format(day, 'EEEE', { locale: es }).toLowerCase();
                    const rutinasDelDia = rutinasUsuario.filter((r: RutinaAsignada) => 
                      r.diaSemana === dayName && r.activa
                    );
                    const isSelected = isSameDay(day, selectedDate);
                    const hasCompletedRoutine = rutinasDelDia.some((r: RutinaAsignada) => 
                      rutinaCompletadaHoy(r.id)?.completada
                    );

                    return (
                      <button
                        key={day.toString()}
                        onClick={() => setSelectedDate(day)}
                        className={`p-2 text-center rounded-lg transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : hasCompletedRoutine
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : rutinasDelDia.length > 0
                            ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <div className="text-xs font-medium">
                          {format(day, 'EEE', { locale: es })}
                        </div>
                        <div className="text-lg font-bold">
                          {format(day, 'd')}
                        </div>
                        {rutinasDelDia.length > 0 && (
                          <div className="flex justify-center mt-1">
                            <div className={`w-2 h-2 rounded-full ${
                              hasCompletedRoutine ? 'bg-green-500' : 'bg-orange-500'
                            }`} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Información sobre los indicadores del calendario */}
            <Card>
              <CardContent className="p-6 text-center">
                <h3 className="font-semibold text-gray-900 mb-3">Leyenda del calendario</h3>
                <div className="flex justify-center gap-6 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                    <span className="text-gray-600">Rutina programada</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-gray-600">Rutina completada</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rutinas" className="space-y-4">
            {/* Lista de rutinas del día actual */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center">
                    <Calendar className="w-5 h-5 mr-2 text-gray-700" />
                    <div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        Mis Rutinas para Hoy
                      </CardTitle>
                      <CardDescription className="text-sm text-gray-500">
                        {format(new Date(), "EEEE d 'de' MMMM", { locale: es })}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {rutinasDelDia.length === 0 ? (
                <div className="text-center py-8">
                      <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">No tienes rutinas asignadas para hoy</p>
                      <p className="text-sm text-gray-500 mt-1">¡Perfecto día para descansar!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {rutinasDelDia.map((rutina: RutinaAsignada) => {
                        const completada = rutinaCompletadaHoy(rutina.id);

                        return (
                          <Card key={rutina.id} className={`${completada?.completada ? 'bg-green-50 border-green-200' : ''}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <h4 className="font-semibold text-gray-900">{rutina.rutina.nombre}</h4>
                                    {completada?.completada && (
                                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                                        <Check className="w-3 h-3 mr-1" />
                                        Completada
                                      </Badge>
                                    )}
                                  </div>

                                  <p className="text-sm text-gray-600 mb-3">{rutina.rutina.descripcion}</p>

                                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                    <div className="flex items-center whitespace-nowrap">
                                      <Clock className="w-3 h-3 mr-1" />
                                      {rutina.rutina.tiempoEstimado}min
                                    </div>
                                    <div className="flex items-center whitespace-nowrap">
                                      <Dumbbell className="w-3 h-3 mr-1" />
                                      {rutina.rutina.ejercicios?.length || 0} ejercicios
                                    </div>
                                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                                      {rutina.rutina.dificultad}
                                    </Badge>
                                  </div>
                                </div>

                                <div className="ml-4">
                                  {completada?.completada ? (
                                    <div className="text-center">
                                      <div className="w-12 h-12 bg-green-500 text-white rounded-full flex items-center justify-center mb-1">
                                        <Check className="w-6 h-6" />
                                      </div>
                                      <span className="text-xs text-green-600 font-medium">Hecho</span>
                                    </div>
                                  ) : (
                                    <Button
                                      onClick={() => iniciarRutinaMutation.mutate(rutina.id)}
                                      disabled={iniciarRutinaMutation.isPending}
                                      className="bg-blue-600 hover:bg-blue-700"
                                    >
                                      <Play className="w-4 h-4 mr-2" />
                                      Iniciar
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Sección de Ejercicios */}
              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-3xl p-6 text-gray-900 relative overflow-hidden border border-gray-200">
                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Ejercicios</h2>
                      <p className="text-gray-600">Biblioteca de ejercicios disponibles</p>
                    </div>
                    <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center">
                      <Activity className="w-8 h-8 text-white" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Buscador de ejercicios */}
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Buscar ejercicios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <div className="w-4 h-4 text-gray-400">🔍</div>
                </div>
              </div>

              {/* Selector de partes del cuerpo */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-700">Partes del Cuerpo</h3>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {/* Opción "Todas" */}
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`flex-shrink-0 flex flex-col items-center p-3 rounded-2xl transition-all ${
                      selectedCategory === 'all'
                        ? 'bg-blue-100 border-2 border-blue-500'
                        : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                      selectedCategory === 'all' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
                    }`}>
                      ∀
                    </div>
                    <span className="text-xs mt-2 font-medium text-center">Todas</span>
                  </button>

                  {/* Partes del cuerpo predefinidas */}
                  {[
                    { name: 'Pecho', gradient: 'from-red-400 to-pink-500' },
                    { name: 'Brazos', gradient: 'from-orange-400 to-red-500' },
                    { name: 'Espalda', gradient: 'from-blue-400 to-indigo-500' },
                    { name: 'Piernas', gradient: 'from-green-400 to-emerald-500' },
                    { name: 'Abdomen', gradient: 'from-purple-400 to-violet-500' },
                    { name: 'Hombros', gradient: 'from-yellow-400 to-orange-500' },
                    { name: 'Glúteos', gradient: 'from-pink-400 to-rose-500' },
                    { name: 'Cardio', gradient: 'from-red-500 to-pink-600' },
                    { name: 'Core', gradient: 'from-cyan-400 to-blue-500' },
                    { name: 'Pantorrillas', gradient: 'from-teal-400 to-cyan-500' },
                    { name: 'Cuello', gradient: 'from-indigo-400 to-purple-500' },
                    { name: 'Muñecas', gradient: 'from-emerald-400 to-teal-500' },
                    { name: 'Antebrazos', gradient: 'from-amber-400 to-yellow-500' },
                    { name: 'Isquiotibiales', gradient: 'from-violet-400 to-purple-500' },
                    { name: 'Cuádriceps', gradient: 'from-lime-400 to-green-500' }
                  ].map((parte) => {
                    const isSelected = selectedCategory === parte.name;
                    // Obtener la primera letra de la categoría
                    const initialLetter = parte.name.charAt(0).toUpperCase();
                    
                    return (
                      <button
                        key={parte.name}
                        onClick={() => setSelectedCategory(parte.name)}
                        className={`flex-shrink-0 flex flex-col items-center p-3 rounded-2xl transition-all ${
                          isSelected
                            ? 'bg-blue-100 border-2 border-blue-500'
                            : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                          isSelected 
                            ? 'bg-blue-500 text-white' 
                            : `bg-gradient-to-br ${parte.gradient} text-white shadow-md`
                        }`}>
                          {initialLetter}
                        </div>
                        <span className="text-xs mt-2 font-medium text-center max-w-16 truncate">
                          {parte.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtros adicionales */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Dificultad</Label>
                  <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
                    <SelectTrigger className="text-sm">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas</SelectItem>
                      <SelectItem value="principiante">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          Principiante
                        </div>
                      </SelectItem>
                      <SelectItem value="intermedio">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                          Intermedio
                        </div>
                      </SelectItem>
                      <SelectItem value="avanzado">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                          Avanzado
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Equipamiento</Label>
                  <Select value={selectedEquipment} onValueChange={setSelectedEquipment}>
                    <SelectTrigger className="text-sm">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="sin equipamiento">Sin equipo</SelectItem>
                      <SelectItem value="mancuernas">Mancuernas</SelectItem>
                      <SelectItem value="bandas de resistencia">Bandas</SelectItem>
                      <SelectItem value="barras">Barras</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Lista de ejercicios */}
              <div className="space-y-3">
                {ejercicios
                  .filter((ejercicio: any) => {
                    const matchesSearch = ejercicio.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                        ejercicio.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
                    const matchesDifficulty = selectedDifficulty === "all" || ejercicio.dificultad === selectedDifficulty;
                    const matchesBodyPart = selectedCategory === "all" || ejercicio.parteCuerpo?.toLowerCase().includes(selectedCategory.toLowerCase());
                    const matchesEquipment = selectedEquipment === "all" || ejercicio.equipamiento === selectedEquipment;

                    return matchesSearch && matchesDifficulty && matchesBodyPart && matchesEquipment;
                  })
                  .sort((a: any, b: any) => {
                    // Ordenar por dificultad: principiante -> intermedio -> avanzado
                    const difficultyOrder = { 'principiante': 1, 'intermedio': 2, 'avanzado': 3 };
                    const orderA = difficultyOrder[a.dificultad as keyof typeof difficultyOrder] || 4;
                    const orderB = difficultyOrder[b.dificultad as keyof typeof difficultyOrder] || 4;
                    
                    if (orderA !== orderB) {
                      return orderA - orderB;
                    }
                    
                    // Si tienen la misma dificultad, ordenar alfabéticamente
                    return a.nombre.localeCompare(b.nombre);
                  })
                  .map((ejercicio: any) => (
                    <Card key={ejercicio.id} className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer relative overflow-hidden"
                          onClick={() => setSelectedExercise(ejercicio)}>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-4">
                          {/* Imagen del ejercicio o placeholder */}
                          <div className="w-16 h-16 rounded-full overflow-hidden flex-shrink-0 bg-gray-100 relative">
                            {ejercicio.imagenUrl || ejercicio.imagen_url ? (
                              <img 
                                src={ejercicio.imagenUrl || ejercicio.imagen_url} 
                                alt={ejercicio.nombre}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Si la imagen falla al cargar, mostrar el placeholder
                                  const target = e.currentTarget as HTMLImageElement;
                                  target.style.display = 'none';
                                  const placeholder = target.nextElementSibling as HTMLElement;
                                  if (placeholder) {
                                    placeholder.style.display = 'flex';
                                  }
                                }}
                              />
                            ) : null}
                            <div className={`absolute inset-0 bg-gray-200 flex flex-col items-center justify-center text-gray-500 ${
                              ejercicio.imagenUrl || ejercicio.imagen_url ? 'hidden' : 'flex'
                            }`}>
                              <Activity className="w-6 h-6 mb-1" />
                              <span className="text-xs font-medium">Sin imagen</span>
                            </div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 truncate">{ejercicio.nombre}</h3>
                            <p className="text-sm text-gray-500 line-clamp-2 mt-1">{ejercicio.descripcion}</p>

                            <div className="flex flex-wrap items-center gap-2 mt-2">
                              <Badge 
                                variant="outline" 
                                className={`text-xs whitespace-nowrap ${
                                  ejercicio.dificultad === 'principiante' ? 'bg-green-100 text-green-700' :
                                  ejercicio.dificultad === 'intermedio' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}
                              >
                                {ejercicio.dificultad}
                              </Badge>
                              {ejercicio.parteCuerpo && (
                                <Badge variant="outline" className="text-xs whitespace-nowrap">
                                  {ejercicio.parteCuerpo}
                                </Badge>
                              )}
                            </div>
                          </div>

                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        </div>
                        
                        {/* Barra de dificultad */}
                        <div className={`absolute bottom-0 left-0 right-0 h-1 ${
                          ejercicio.dificultad === 'principiante' ? 'bg-green-500' :
                          ejercicio.dificultad === 'intermedio' ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`} />
                      </CardContent>
                    </Card>
                  ))
                }
              </div>
            </div>
          </TabsContent>
        </Tabs>
          </div>
        </div>
      </main>

      <BottomNavigation currentPath="/routines" />

      {/* Modal de ejercicio - Diseño moderno con fondo aleatorio */}
      {selectedExercise && (
        <Dialog open={!!selectedExercise} onOpenChange={() => setSelectedExercise(null)}>
          <DialogContent className="max-w-sm p-0 gap-0 border-0 shadow-xl rounded-2xl overflow-hidden [&>button]:hidden">
            {/* Header con gradiente aleatorio y título */}
            <div className={`relative ${getRandomGradient()} p-4 text-white`}>
              {/* Botón cerrar circular */}
              <button
                onClick={() => setSelectedExercise(null)}
                className="absolute top-3 right-3 w-8 h-8 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center backdrop-blur-sm transition-all duration-200 border border-white/20"
              >
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Título y badges horizontales */}
              <div className="pr-12">
                <h2 className="text-lg font-bold mb-3">{selectedExercise.nombre}</h2>
                
                {/* Badges horizontales pequeños */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 backdrop-blur-sm border border-white/30">
                    {selectedExercise.dificultad}
                  </span>
                  {selectedExercise.equipamiento && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 backdrop-blur-sm border border-white/30">
                      {selectedExercise.equipamiento}
                    </span>
                  )}
                  {selectedExercise.parteCuerpo && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 backdrop-blur-sm border border-white/30">
                      {selectedExercise.parteCuerpo}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Imagen/Cover del ejercicio */}
            <div className="relative h-48 bg-gray-100">
              {selectedExercise.imagenUrl || selectedExercise.imagen_url ? (
                <img 
                  src={selectedExercise.imagenUrl || selectedExercise.imagen_url} 
                  alt={selectedExercise.nombre}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Si la imagen falla al cargar, mostrar el placeholder
                    const target = e.currentTarget as HTMLImageElement;
                    target.style.display = 'none';
                    const placeholder = target.nextElementSibling as HTMLElement;
                    if (placeholder) {
                      placeholder.style.display = 'flex';
                    }
                  }}
                />
              ) : null}
              <div className={`absolute inset-0 bg-gray-200 flex flex-col items-center justify-center text-gray-500 ${
                selectedExercise.imagenUrl || selectedExercise.imagen_url ? 'hidden' : 'flex'
              }`}>
                <Dumbbell className="w-12 h-12 mb-2 opacity-60" />
                <p className="text-sm font-medium">Sin imagen</p>
                <p className="text-xs opacity-75">El entrenador puede asignar una imagen</p>
              </div>
              
              {/* Overlay con dificultad */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                <div className="flex items-center justify-center">
                  <div className={`px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm border ${
                    selectedExercise.dificultad === 'principiante' 
                      ? 'bg-green-500/80 text-white border-green-300/30' 
                      : selectedExercise.dificultad === 'intermedio'
                      ? 'bg-yellow-500/80 text-white border-yellow-300/30'
                      : 'bg-red-500/80 text-white border-red-300/30'
                  }`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        selectedExercise.dificultad === 'principiante' 
                          ? 'bg-green-200' 
                          : selectedExercise.dificultad === 'intermedio'
                          ? 'bg-yellow-200'
                          : 'bg-red-200'
                      }`} />
                      Nivel {selectedExercise.dificultad}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contenido */}
            <div className="p-4 space-y-4">
              {selectedExercise.descripcion && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Target className="w-4 h-4 text-blue-600" />
                    Descripción
                  </h3>
                  <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {selectedExercise.descripcion}
                  </p>
                </div>
              )}

              {selectedExercise.instrucciones && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-green-600" />
                    Instrucciones
                  </h3>
                  <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">
                    {selectedExercise.instrucciones}
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}