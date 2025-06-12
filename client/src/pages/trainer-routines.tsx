import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, startOfDay } from "date-fns";
import { es } from "date-fns/locale";

import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Search, 
  Users,
  Edit,
  Trash2,
  Dumbbell,
  Activity,
  Calendar,
  TrendingUp,
  Filter,
  Video,
  ImageIcon,
  Camera,
  FileText,
  Info,
  Clock,
  Target,
  ChevronLeft,
  ChevronRight,
  User,
  CheckCircle2,
  CheckCircle,
  BarChart,
  X,
  ChevronUp,
  ChevronDown,
  GripVertical
} from "lucide-react";

// Esquemas de validación
const ejercicioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  categoria: z.enum([
    "pecho", "espalda", "hombros", "biceps", "triceps", "antebrazos",
    "abdomen", "oblicuos", "zona_lumbar", "gluteos", "cuadriceps", 
    "isquiotibiales", "pantorrillas", "cardio", "core"
  ]),
  tipoEjercicio: z.enum(["fuerza", "cardio", "flexibilidad", "resistencia"]),
  instrucciones: z.string().min(10, "Las instrucciones deben tener al menos 10 caracteres"),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  videoUrl: z.string().nullable().optional(),
  imagenUrl: z.string().nullable().optional()
});

const rutinaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  descripcion: z.string().optional(),
  objetivo: z.enum(["fuerza", "hipertrofia", "resistencia", "perdida_peso", "general"]),
  nivelDificultad: z.enum(["principiante", "intermedio", "avanzado"]),
  duracionDias: z.number().refine((val) => val === 15 || val === 30, {
    message: "La duración debe ser 15 o 30 días"
  }),
  diasPorSemana: z.number().min(1).max(7),
  tiempoEstimado: z.number().min(15).max(120),
  equipoNecesario: z.array(z.string()).default([]),
  notasAdicionales: z.string().optional()
});

const rutinaEjercicioSchema = z.object({
  ejercicioId: z.number(),
  dia: z.number(),
  orden: z.number(),
  series: z.number().min(1).max(10),
  repeticiones: z.string().min(1, "Las repeticiones son requeridas"),
  peso: z.string().optional(),
  descanso: z.number().min(30).max(300).optional(),
  notas: z.string().optional(),
  tiempoEjecucion: z.number().optional()
});

type EjercicioForm = z.infer<typeof ejercicioSchema> & {
  mediaFile?: File | null;
  mediaType?: 'image' | 'video' | null;
  videoDuration?: number | null;
};
type RutinaForm = z.infer<typeof rutinaSchema>;
type RutinaEjercicioForm = z.infer<typeof rutinaEjercicioSchema>;

interface Exercise {
  id: number;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipoEjercicio: string;
  instrucciones?: string;
  nivelDificultad: string;
  videoUrl?: string;
  imagenUrl?: string;
  creadoPor: number;
  activo: boolean;
  createdAt: string;
}

interface RoutineExercise extends RutinaEjercicioForm {
  ejercicio?: Exercise;
}

interface Routine {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivo: string;
  nivelDificultad: string;
  duracionDias: number;
  diasPorSemana: number;
  tiempoEstimado: number;
  equipoNecesario: string[];
  notasAdicionales?: string;
  creadoPor: number;
  activa: boolean;
  createdAt: string;
  ejercicios?: RoutineExercise[];
}

// Componente profesional para asignación de rutinas
function ProfessionalRoutineAssignmentModal({ 
  selectedRoutine, 
  usuarios, 
  asignaciones,
  selectedUsers, 
  setSelectedUsers, 
  onClose, 
  onAssign,
  onUnassign 
}: {
  selectedRoutine: any;
  usuarios: any[];
  asignaciones: any[];
  selectedUsers: number[];
  setSelectedUsers: (users: number[]) => void;
  onClose: () => void;
  onAssign: (userIds: number[]) => Promise<void>;
  onUnassign: (userIds: number[]) => Promise<void>;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState<'assign' | 'manage'>('assign');
  const [filterBy, setFilterBy] = useState<'all' | 'compatible' | 'beginner' | 'advanced'>('all');
  const { toast } = useToast();

  // Obtener usuarios ya asignados a esta rutina
  const usuariosAsignados = asignaciones
    .filter((a: any) => a.rutinaId === selectedRoutine?.id && a.activa)
    .map((a: any) => a.usuarioId);

  // Función para calcular compatibilidad
  const calcularCompatibilidad = (usuario: any) => {
    let score = 0;
    const rutinaDificultad = selectedRoutine?.nivelDificultad;
    const rutinaObjetivo = selectedRoutine?.objetivo;

    // Compatibilidad por objetivo
    if ((usuario.objetivo === 'perder_peso' && rutinaObjetivo === 'perdida_peso') ||
        (usuario.objetivo === 'ganar_masa' && rutinaObjetivo === 'hipertrofia') ||
        (usuario.objetivo === 'fuerza' && rutinaObjetivo === 'fuerza') ||
        (usuario.objetivo === 'mantenimiento' && rutinaObjetivo === 'general')) {
      score += 3;
    } else {
      score += 1;
    }

    // Compatibilidad por nivel de experiencia
    if ((usuario.experiencia === 'principiante' && rutinaDificultad === 'principiante') ||
        (usuario.experiencia === 'intermedio' && rutinaDificultad === 'intermedio') ||
        (usuario.experiencia === 'avanzado' && rutinaDificultad === 'avanzado')) {
      score += 2;
    } else {
      score += 1;
    }

    return Math.min(score, 5);
  };

  // Filtrar usuarios disponibles (no asignados)
  const usuariosDisponibles = usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || usuariosAsignados.includes(u.id)) return false;

    const matchesSearch = u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         u.email.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    switch (filterBy) {
      case 'compatible':
        return calcularCompatibilidad(u) >= 4;
      case 'beginner':
        return u.experiencia === 'principiante' || u.experiencia === 'novato';
      case 'advanced':
        return u.experiencia === 'avanzado' || u.experiencia === 'experto';
      default:
        return true;
    }
  });

  // Usuarios actualmente asignados con filtro
  const usuariosConRutina = usuarios.filter((u: any) => 
    usuariosAsignados.includes(u.id) &&
    (u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
     u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleAssign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "Selección requerida",
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onAssign(selectedUsers);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUnassign = async () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "Selección requerida", 
        description: "Por favor selecciona al menos un usuario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    try {
      await onUnassign(selectedUsers);
    } finally {
      setIsProcessing(false);
    }
  };

  const getObjectiveIcon = (objetivo: string) => {
    switch (objetivo) {
      case 'perdida_peso': return '🔥';
      case 'hipertrofia': return '💪';
      case 'fuerza': return '⚡';
      case 'resistencia': return '🏃';
      default: return '🎯';
    }
  };

  const getActivityColor = (nivel: string) => {
    switch (nivel) {
      case 'bajo': return 'bg-gray-100 text-gray-700';
      case 'medio': return 'bg-blue-100 text-blue-700';
      case 'alto': return 'bg-green-100 text-green-700';
      case 'muy_activo': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-500';
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-br from-gray-50 to-blue-50 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-green-600 via-blue-700 to-teal-800 p-3 pt-6 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-32 sm:h-32 bg-gradient-to-br from-white/15 to-transparent rounded-full blur-2xl sm:blur-3xl transform translate-x-4 sm:translate-x-8 -translate-y-4 sm:-translate-y-8"></div>
          <div className="absolute bottom-0 left-0 w-12 h-12 sm:w-24 sm:h-24 bg-gradient-to-tr from-cyan-400/20 to-transparent rounded-full blur-xl sm:blur-2xl transform -translate-x-2 sm:-translate-x-4 translate-y-2 sm:translate-y-4"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-3 sm:mb-6">
            <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
              <div className="w-8 h-8 sm:w-16 sm:h-16 bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-3xl flex items-center justify-center flex-shrink-0 shadow-lg border border-white/20">
                <Dumbbell className="h-4 w-4 sm:h-8 sm:w-8 text-white drop-shadow-lg" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg sm:text-2xl font-bold mb-1 sm:mb-3 leading-tight bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  Gestión de Asignaciones
                </h3>
                <div className="bg-gradient-to-r from-white/20 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-2 sm:p-3 border border-white/20">
                  <p className="text-white/95 text-xs sm:text-sm font-medium leading-tight mb-1 truncate">
                    "{selectedRoutine?.nombre}"
                  </p>
                  <p className="text-white/80 text-xs leading-relaxed line-clamp-1 sm:line-clamp-2">
                    {selectedRoutine?.descripcion || "Rutina de entrenamiento personalizada"}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-white/15 to-white/5 backdrop-blur hover:from-white/25 hover:to-white/10 rounded-lg sm:rounded-2xl flex items-center justify-center transition-all duration-300 flex-shrink-0 border border-white/20 shadow-lg hover:scale-105"
            >
              <X className="w-4 h-4 sm:w-6 sm:h-6 text-white drop-shadow" />
            </button>
          </div>

          {/* Estadísticas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl p-2 sm:p-4 text-center border border-white/20 shadow-lg">
              <div className="w-6 h-6 sm:w-10 sm:h-10 bg-gradient-to-br from-orange-400 to-red-500 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-1 sm:mb-2 shadow-md">
                <Target className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
              </div>
              <div className="text-lg sm:text-2xl font-bold text-white mb-0 sm:mb-1">{selectedRoutine?.tiempoEstimado}</div>
              <div className="text-white/80 text-xs font-medium">min/día</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl p-2 sm:p-4 text-center border border-white/20 shadow-lg">
              <div className="w-6 h-6 sm:w-10 sm:h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-1 sm:mb-2 shadow-md">
                <Calendar className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
              </div>
              <div className="text-lg sm:text-2xl font-bold text-white mb-0 sm:mb-1">{selectedRoutine?.duracionDias || 7}</div>
              <div className="text-white/80 text-xs font-medium">Días totales</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl p-2 sm:p-4 text-center border border-white/20 shadow-lg">
              <div className="w-6 h-6 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-1 sm:mb-2 shadow-md">
                <CheckCircle className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
              </div>
              <div className="text-lg sm:text-2xl font-bold text-white mb-0 sm:mb-1">{usuariosAsignados.length}</div>
              <div className="text-white/80 text-xs font-medium">Asignados</div>
            </div>
            <div className="bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl p-2 sm:p-4 text-center border border-white/20 shadow-lg">
              <div className="w-6 h-6 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg sm:rounded-xl flex items-center justify-center mx-auto mb-1 sm:mb-2 shadow-md">
                <Users className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
              </div>
              <div className="text-lg sm:text-2xl font-bold text-white mb-0 sm:mb-1">{usuariosDisponibles.length}</div>
              <div className="text-white/80 text-xs font-medium">Disponibles</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas */}
      <div className="bg-white border-b border-gray-100 px-3 sm:px-6 shadow-sm flex-shrink-0">
        <div className="flex relative">
          <div 
            className={`absolute bottom-0 h-1 bg-gradient-to-r from-green-500 to-blue-500 transition-all duration-300 ease-out rounded-full ${
              activeTab === 'assign' ? 'left-0 w-1/2' : 'left-1/2 w-1/2'
            }`}
          />

          <button
            onClick={() => {
              setActiveTab('assign');
              setSelectedUsers([]);
              setSearchTerm('');
              setFilterBy('all');
            }}
            className={`flex-1 py-3 sm:py-5 px-2 sm:px-6 text-xs sm:text-sm font-semibold transition-all duration-300 relative overflow-hidden group touch-manipulation ${
              activeTab === 'assign'
                ? 'text-green-600 bg-gradient-to-b from-green-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 relative z-10">
              <div className={`w-6 h-6 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center transition-all duration-300 ${
                activeTab === 'assign'
                  ? 'bg-gradient-to-br from-green-500 to-blue-500 text-white shadow-lg scale-110'
                  : 'bg-gray-100 text-gray-500 group-hover:bg-green-100 group-hover:text-green-600'
              }`}>
                <Plus className="h-3 w-3 sm:h-5 sm:w-5" />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-xs sm:text-sm">Asignar</div>
                <div className={`text-xs mt-0.5 ${
                  activeTab === 'assign' ? 'text-green-500' : 'text-gray-400'
                }`}>
                  {usuariosDisponibles.length} disponibles
                </div>
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              setActiveTab('manage');
              setSelectedUsers([]);
              setSearchTerm('');
              setFilterBy('all');
            }}
            className={`flex-1 py-3 sm:py-5 px-2 sm:px-6 text-xs sm:text-sm font-semibold transition-all duration-300 relative overflow-hidden group touch-manipulation ${
              activeTab === 'manage'
                ? 'text-purple-600 bg-gradient-to-b from-purple-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3 relative z-10">
              <div className={`w-6 h-6 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center transition-all duration-300 ${
                activeTab === 'manage'
                  ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg scale-110'
                  : 'bg-gray-100 text-gray-500 group-hover:bg-purple-100 group-hover:text-purple-600'
              }`}>
                <Users className="h-3 w-3 sm:h-5 sm:w-5" />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-xs sm:text-sm">Gestionar</div>
                <div className={`text-xs mt-0.5 ${
                  activeTab === 'manage' ? 'text-purple-500' : 'text-gray-400'
                }`}>
                  {usuariosConRutina.length} asignados
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="flex-1 overflow-hidden">
        {/* Contenido principal con scroll */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6">
            <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
              <TabsList className="grid w-full grid-cols-4 mb-6">
                <TabsTrigger value="exercises" className="text-xs">
                  <Activity className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Ejercicios</span>
                  <span className="sm:hidden">Ejerc.</span>
                </TabsTrigger>
                <TabsTrigger value="routines" className="text-xs">
                  <Target className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Rutinas</span>
                  <span className="sm:hidden">Rutinas</span>
                </TabsTrigger>
                <TabsTrigger value="create" className="text-xs">
                  <Plus className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Crear</span>
                  <span className="sm:hidden">Crear</span>
                </TabsTrigger>
                <TabsTrigger value="assignments" className="text-xs">
                  <Users className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Asignaciones</span>
                  <span className="sm:hidden">Asign.</span>
                </TabsTrigger>
              </TabsList>

              {/* Tab Content: Ejercicios */}
              <TabsContent value="exercises" className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                  <h2 className="text-lg font-semibold">Biblioteca de Ejercicios</h2>
                  <Button
                    onClick={() => {
                      setEditingExercise(null);
                      ejercicioForm.reset();
                      setShowExerciseDialog(true);
                    }}
                    className="w-full sm:w-auto"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Nuevo Ejercicio
                  </Button>
                </div>

                {/* Filtros */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Buscar ejercicios..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las categorías</SelectItem>
                      <SelectItem value="pecho">Pecho</SelectItem>
                      <SelectItem value="espalda">Espalda</SelectItem>
                      <SelectItem value="hombros">Hombros</SelectItem>
                      <SelectItem value="biceps">Bíceps</SelectItem>
                      <SelectItem value="triceps">Tríceps</SelectItem>
                      <SelectItem value="antebrazos">Antebrazos</SelectItem>
                      <SelectItem value="abdomen">Abdomen</SelectItem>
                      <SelectItem value="oblicuos">Oblicuos</SelectItem>
                      <SelectItem value="zona_lumbar">Zona Lumbar</SelectItem>
                      <SelectItem value="gluteos">Glúteos</SelectItem>
                      <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                      <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                      <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                      <SelectItem value="cardio">Cardio</SelectItem>
                      <SelectItem value="core">Core</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Lista de ejercicios */}
                <div className="grid gap-4">
                  {ejerciciosLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
                    </div>
                  ) : filteredEjercicios.length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {searchTerm || categoryFilter !== "all" ? "No se encontraron ejercicios" : "No hay ejercicios aún"}
                        </h3>
                        <p className="text-gray-500">
                          {searchTerm || categoryFilter !== "all" ? "Intenta con otros filtros" : "Comienza creando tu primer ejercicio"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    filteredEjercicios.map((ejercicio: Exercise) => (
                      <Card key={ejercicio.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                                  {getInitial(ejercicio.nombre)}
                                </div>
                                <div>
                                  <h3 className="font-semibold text-gray-900">{ejercicio.nombre}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className="text-xs capitalize">
                                      {ejercicio.categoria.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="outline" className={`text-xs ${getDifficultyColor(ejercicio.nivelDificultad)}`}>
                                      {ejercicio.nivelDificultad}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs capitalize">
                                      {ejercicio.tipoEjercicio}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              {ejercicio.descripcion && (
                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{ejercicio.descripcion}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleViewExercise(ejercicio)}
                              >
                                <Info className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditExercise(ejercicio)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => deleteEjercicioMutation.mutate(ejercicio.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Tab Content: Rutinas */}
              <TabsContent value="routines" className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
                  <h2 className="text-lg font-semibold">Rutinas Creadas</h2>
                  <Button
                    onClick={() => {
                      setEditingRoutine(null);
                      rutinaForm.reset();
                      setActiveTab('create');
                    }}
                    className="w-full sm:w-auto"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Nueva Rutina
                  </Button>
                </div>

                {/* Filtros */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Buscar rutinas..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={filterObjective} onValueChange={setFilterObjective}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Objetivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los objetivos</SelectItem>
                      <SelectItem value="fuerza">Fuerza</SelectItem>
                      <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                      <SelectItem value="resistencia">Resistencia</SelectItem>
                      <SelectItem value="perdida_peso">Pérdida de Peso</SelectItem>
                      <SelectItem value="general">General</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Lista de rutinas */}
                <div className="grid gap-4">
                  {rutinasLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
                    </div>
                  ) : filteredRutinas.length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {searchTerm || filterObjective !== "all" ? "No se encontraron rutinas" : "No hay rutinas aún"}
                        </h3>
                        <p className="text-gray-500">
                          {searchTerm || filterObjective !== "all" ? "Intenta con otros filtros" : "Comienza creando tu primera rutina"}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    filteredRutinas.map((rutina: Routine) => (
                      <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                                  {getInitial(rutina.nombre)}
                                </div>
                                <div>
                                  <h3 className="font-semibold text-gray-900">{rutina.nombre}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className={`text-xs ${getObjectiveColor(rutina.objetivo)}`}>
                                      {rutina.objetivo.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="outline" className={`text-xs ${getDifficultyColor(rutina.nivelDificultad)}`}>
                                      {rutina.nivelDificultad}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {rutina.duracionDias} días
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {rutina.tiempoEstimado}min
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              {rutina.descripcion && (
                                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{rutina.descripcion}</p>
                              )}
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  {rutina.diasPorSemana} días/semana
                                </span>
                                <span className="flex items-center gap-1">
                                  <Activity className="w-4 h-4" />
                                  {rutina.ejercicios?.length || 0} ejercicios
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedRoutine(rutina);
                                  setShowCalendarDialog(true);
                                }}
                              >
                                <Calendar className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedRoutine(rutina);
                                  setShowAssignmentDialog(true);
                                }}
                              >
                                <Users className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingRoutine(rutina);
                                  // Load routine data into form
                                  rutinaForm.reset({
                                    nombre: rutina.nombre,
                                    descripcion: rutina.descripcion || "",
                                    objetivo: rutina.objetivo as any,
                                    nivelDificultad: rutina.nivelDificultad as any,
                                    duracionDias: rutina.duracionDias,
                                    diasPorSemana: rutina.diasPorSemana,
                                    tiempoEstimado: rutina.tiempoEstimado,
                                    equipoNecesario: rutina.equipoNecesario || [],
                                    notasAdicionales: rutina.notasAdicionales || ""
                                  });

                                  // Load exercises
                                  setDayExercises(rutina.ejercicios || []);

                                  // Load selected training days
                                  const uniqueDays = Array.from(new Set((rutina.ejercicios || []).map(e => e.dia)));
                                  setSelectedTrainingDays(uniqueDays);

                                  if (uniqueDays.length > 0) {
                                    setSelectedDay(uniqueDays[0]);
                                  }

                                  setActiveTab('create');
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => deleteRutinaMutation.mutate(rutina.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </TabsContent>

              {/* Tab Content: Crear Rutina */}
              <TabsContent value="create" className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    {editingRoutine ? 'Editar Rutina' : 'Crear Nueva Rutina'}
                  </h2>
                  {editingRoutine && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditingRoutine(null);
                        rutinaForm.reset();
                        setDayExercises([]);
                        setSelectedTrainingDays([]);
                        setSelectedDay(1);
                      }}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Cancelar Edición
                    </Button>
                  )}
                </div>

                <Form {...rutinaForm}>
                  <form onSubmit={rutinaForm.handleSubmit(onSubmitRutina)} className="space-y-6">
                    {/* Información básica */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Información Básica</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={rutinaForm.control}
                            name="nombre"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nombre de la rutina</FormLabel>
                                <FormControl>
                                  <Input placeholder="Ej: Rutina de Fuerza Principiante" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={rutinaForm.control}
                            name="objetivo"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Objetivo</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue placeholder="Selecciona un objetivo" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="fuerza">Fuerza</SelectItem>
                                    <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                                    <SelectItem value="resistencia">Resistencia</SelectItem>
                                    <SelectItem value="perdida_peso">Pérdida de Peso</SelectItem>
                                    <SelectItem value="general">General</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={rutinaForm.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descripción</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe los beneficios y características de esta rutina..."
                                  className="min-h-20"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <FormField
                            control={rutinaForm.control}
                            name="nivelDificultad"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nivel</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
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
                            control={rutinaForm.control}
                            name="duracionDias"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Duración</FormLabel>
                                <Select onValueChange={(value) => field.onChange(Number(value))} value={field.value?.toString()}>
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="15">15 días</SelectItem>
                                    <SelectItem value="30">30 días</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={rutinaForm.control}
                            name="tiempoEstimado"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Tiempo (min)</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="15" 
                                    max="120" 
                                    value={field.value || ''}
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={rutinaForm.control}
                            name="diasPorSemana"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Días/Semana</FormLabel>
                                <FormControl>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    max="7" 
                                    value={selectedTrainingDays.length}
                                    readOnly
                                    className="bg-gray-50"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Días de entrenamiento */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Días de Entrenamiento</CardTitle>
                        <CardDescription>
                          Selecciona los días de la semana para entrenar
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-7 gap-2">
                          {[
                            { id: 1, name: "Lun", full: "Lunes" },
                            { id: 2, name: "Mar", full: "Martes" },
                            { id: 3, name: "Mié", full: "Miércoles" },
                            { id: 4, name: "Jue", full: "Jueves" },
                            { id: 5, name: "Vie", full: "Viernes" },
                            { id: 6, name: "Sáb", full: "Sábado" },
                            { id: 7, name: "Dom", full: "Domingo" }
                          ].map((day) => (
                            <Button
                              key={day.id}
                              type="button"
                              variant={selectedTrainingDays.includes(day.id) ? "default" : "outline"}
                              className={`h-auto py-3 px-2 flex flex-col gap-1 ${
                                selectedTrainingDays.includes(day.id) 
                                  ? "bg-blue-600 hover:bg-blue-700" 
                                  : "hover:bg-blue-50"
                              }`}
                              onClick={() => toggleTrainingDay(day.id)}
                            >
                              <span className="text-xs font-medium">{day.name}</span>
                              <span className="text-xs opacity-75 hidden sm:block">{day.full}</span>
                            </Button>
                          ))}
                        </div>
                        {selectedTrainingDays.length === 0 && (
                          <p className="text-sm text-red-600 mt-2">
                            Debes seleccionar al menos un día de entrenamiento
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Planificación de ejercicios */}
                    {selectedTrainingDays.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Planificación de Ejercicios</CardTitle>
                          <CardDescription>
                            Agrega ejercicios para cada día de entrenamiento
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Selector de día */}
                          <div className="flex flex-wrap gap-2">
                            {selectedTrainingDays.map((dayId) => (
                              <Button
                                key={dayId}
                                type="button"
                                variant={selectedDay === dayId ? "default" : "outline"}
                                size="sm"
                                onClick={() => setSelectedDay(dayId)}
                              >
                                {getDayName(dayId)}
                                <Badge variant="secondary" className="ml-2">
                                  {dayExercises.filter(e => e.dia === dayId).length}
                                </Badge>
                              </Button>
                            ))}
                          </div>

                          {/* Ejercicios del día seleccionado */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium">
                                Ejercicios para {getDayName(selectedDay)}
                              </h4>
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => setShowExerciseSelector(true)}
                              >
                                <Plus className="w-4 h-4 mr-1" />
                                Agregar
                              </Button>
                            </div>

                            {dayExercises.filter(e => e.dia === selectedDay).map((exercise, index) => (
                              <div key={index} className="bg-gray-50 rounded-lg p-3 flex items-center justify-between">
                                <div className="flex items-center gap-3 flex-1">
                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => moveExerciseUp(index)}
                                      disabled={index === 0}
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => moveExerciseDown(index)}
                                      disabled={index === dayExercises.filter(e => e.dia === selectedDay).length - 1}
                                    >
                                      <ChevronDown className="w-4 h-4" />
                                    </Button>
                                  </div>
                                  <div className="flex-1">
                                    <h5 className="font-medium">{exercise.ejercicio?.nombre}</h5>
                                    <div className="text-sm text-gray-600">
                                      {exercise.series} series × {exercise.repeticiones} reps
                                      {exercise.peso && ` (${exercise.peso} kg)`}
                                      {exercise.descanso && ` - ${exercise.descanso}s descanso`}
                                    </div>
                                    {exercise.notas && (
                                      <div className="text-xs text-gray-500 italic mt-1">
                                        {exercise.notas}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => removeExerciseFromDay(dayExercises.indexOf(exercise))}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            ))}

                            {dayExercises.filter(e => e.dia === selectedDay).length === 0 && (
                              <div className="text-center py-8 text-gray-500">
                                <Activity className="w-12 h-12 mx-auto mb-2 opacity-50" />
                                <p>No hay ejercicios para este día</p>
                                <p className="text-sm">Haz clic en "Agregar" para añadir ejercicios</p>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Información adicional */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Información Adicional</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <FormField
                          control={rutinaForm.control}
                          name="equipoNecesario"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Equipo necesario (separado por comas)</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Ej: mancuernas, banca, barras"
                                  value={field.value?.join(', ') || ''}
                                  onChange={(e) => {
                                    const equipment = e.target.value.split(',').map(item => item.trim()).filter(item => item);
                                    field.onChange(equipment);
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={rutinaForm.control}
                          name="notasAdicionales"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Notas adicionales</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Consejos, precauciones o instrucciones especiales..."
                                  className="min-h-20"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </CardContent>
                    </Card>

                    {/* Botones de acción */}
                    <div className="flex gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setActiveTab('routines');
                          if (editingRoutine) {
                            setEditingRoutine(null);
                            rutinaForm.reset();
                            setDayExercises([]);
                            setSelectedTrainingDays([]);
                          }
                        }}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        className="flex-1"
                        disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                      >
                        {createRutinaMutation.isPending || updateRutinaMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            {editingRoutine ? 'Actualizando...' : 'Creando...'}
                          </div>
                        ) : (
                          <>
                            {editingRoutine ? (
                              <>
                                <Edit className="w-4 h-4 mr-2" />
                                Actualizar Rutina
                              </>
                            ) : (
                              <>
                                <Plus className="w-4 h-4 mr-2" />
                                Crear Rutina
                              </>
                            )}
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </TabsContent>

              {/* Tab Content: Asignaciones */}
              <TabsContent value="assignments" className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Gestión de Asignaciones</h2>
                </div>

                <div className="grid gap-4">
                  {rutinasLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
                    </div>
                  ) : rutinas.length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          No hay rutinas para asignar
                        </h3>
                        <p className="text-gray-500">
                          Crea rutinas primero para poder asignarlas a tus usuarios
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    rutinas.map((rutina: Routine) => {
                      const usuariosAsignados = asignaciones
                        .filter((a: any) => a.rutinaId === rutina.id && a.activa)
                        .length;

                      return (
                        <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3 flex-1">
                                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center text-white font-bold">
                                  {getInitial(rutina.nombre)}
                                </div>
                                <div className="flex-1">
                                  <h3 className="font-semibold text-gray-900">{rutina.nombre}</h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className={`text-xs ${getObjectiveColor(rutina.objetivo)}`}>
                                      {rutina.objetivo.replace('_', ' ')}
                                    </Badge>
                                    <Badge variant="outline" className="text-xs">
                                      {usuariosAsignados} usuarios asignados
                                    </Badge>
                                  </div>
                                  {rutina.descripcion && (
                                    <p className="text-sm text-gray-600 mt-1 line-clamp-1">{rutina.descripcion}</p>
                                  )}
                                </div>
                              </div>
                              <Button
                                onClick={() => {
                                  setSelectedRoutine(rutina);
                                  setShowAssignmentDialog(true);
                                }}
                                className="ml-4"
                              >
                                <Users className="w-4 h-4 mr-2" />
                                <span className="hidden sm:inline">Gestionar Asignaciones</span>
                                <span className="sm:hidden">Gestionar</span>
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      <TrainerBottomNavigation currentPath="/trainer/routines" />

      {/* Dialogs y Modals */}

      {/* Modal de detalle de ejercicio */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              {selectedExercise?.nombre}
            </DialogTitle>
          </DialogHeader>
          {selectedExercise && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="text-center">
                  <Badge className={`${getDifficultyColor(selectedExercise.nivelDificultad)} mb-2`}>
                    {selectedExercise.nivelDificultad}
                  </Badge>
                  <p className="text-sm text-gray-600">Nivel</p>
                </div>
                <div className="text-center">
                  <Badge variant="outline" className="mb-2 capitalize">
                    {selectedExercise.categoria.replace('_', ' ')}
                  </Badge>
                  <p className="text-sm text-gray-600">Categoría</p>
                </div>
                <div className="text-center">
                  <Badge variant="outline" className="mb-2 capitalize">
                    {selectedExercise.tipoEjercicio}
                  </Badge>
                  <p className="text-sm text-gray-600">Tipo</p>
                </div>
              </div>

              {selectedExercise.descripcion && (
                <div>
                  <h4 className="font-medium mb-2">Descripción</h4>
                  <p className="text-gray-700">{selectedExercise.descripcion}</p>
                </div>
              )}

              {selectedExercise.instrucciones && (
                <div>
                  <h4 className="font-medium mb-2">Instrucciones</h4>
                  <p className="text-gray-700 whitespace-pre-line">{selectedExercise.instrucciones}</p>
                </div>
              )}

              {/* Media display */}
              {selectedExercise.videoUrl && (
                <div>
                  <h4 className="font-medium mb-2">Video</h4>
                  <video 
                    controls 
                    className="w-full rounded-lg max-h-64"
                    src={selectedExercise.videoUrl}
                  >
                    Tu navegador no soporta videos.
                  </video>
                </div>
              )}

              {selectedExercise.imagenUrl && (
                <div>
                  <h4 className="font-medium mb-2">Imagen</h4>
                  <img 
                    src={selectedExercise.imagenUrl} 
                    alt="Current"
                    className="w-full rounded-lg max-h-64 object-cover"
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Selector de ejercicios */}
      <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Seleccionar Ejercicio</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Filtros */}
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar ejercicios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Categoría" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="pecho">Pecho</SelectItem>
                  <SelectItem value="espalda">Espalda</SelectItem>
                  <SelectItem value="hombros">Hombros</SelectItem>
                  <SelectItem value="biceps">Bíceps</SelectItem>
                  <SelectItem value="triceps">Tríceps</SelectItem>
                  <SelectItem value="abdomen">Abdomen</SelectItem>
                  <SelectItem value="gluteos">Glúteos</SelectItem>
                  <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                  <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                  <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Lista de ejercicios */}
            <div className="grid gap-2 max-h-96 overflow-y-auto">
              {filteredEjercicios.map((ejercicio: Exercise) => (
                <div
                  key={ejercicio.id}
                  onClick={() => addExerciseToDay(ejercicio)}
                  className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                      {getInitial(ejercicio.nombre)}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{ejercicio.nombre}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs capitalize">
                          {ejercicio.categoria.replace('_', ' ')}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {ejercicio.nivelDificultad}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Configuración de ejercicio */}
      <Dialog open={showExerciseConfigDialog} onOpenChange={setShowExerciseConfigDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configurar Ejercicio</DialogTitle>
          </DialogHeader>
          <Form {...exerciseConfigForm}>
            <form onSubmit={exerciseConfigForm.handleSubmit(confirmExerciseConfig)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={exerciseConfigForm.control}
                  name="series"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Series</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          max="10"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseConfigForm.control}
                  name="repeticiones"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Repeticiones</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: 12, 8-12, máx" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={exerciseConfigForm.control}
                  name="peso"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Peso (kg) - Opcional</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: 20, 15-20" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={exerciseConfigForm.control}
                  name="descanso"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descanso (seg)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="30" 
                          max="300"
                          {...field}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={exerciseConfigForm.control}
                name="notas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas adicionales</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Consejos de técnica, variaciones, etc."
                        className="min-h-16"
                        {...field}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowExerciseConfigDialog(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  Agregar Ejercicio
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Modal de creación/edición de ejercicios */}
      <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingExercise ? 'Editar Ejercicio' : 'Crear Nuevo Ejercicio'}
            </DialogTitle>
          </DialogHeader>
          <Form {...ejercicioForm}>
            <form onSubmit={ejercicioForm.handleSubmit(onSubmitEjercicio)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={ejercicioForm.control}
                  name="nombre"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre del ejercicio</FormLabel>
                      <FormControl>
                        <Input placeholder="Ej: Press de banca con mancuernas" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={ejercicioForm.control}
                  name="categoria"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoría</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona una categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="pecho">Pecho</SelectItem>
                          <SelectItem value="espalda">Espalda</SelectItem>
                          <SelectItem value="hombros">Hombros</SelectItem>
                          <SelectItem value="biceps">Bíceps</SelectItem>
                          <SelectItem value="triceps">Tríceps</SelectItem>
                          <SelectItem value="antebrazos">Antebrazos</SelectItem>
                          <SelectItem value="abdomen">Abdomen</SelectItem>
                          <SelectItem value="oblicuos">Oblicuos</SelectItem>
                          <SelectItem value="zona_lumbar">Zona Lumbar</SelectItem>
                          <SelectItem value="gluteos">Glúteos</SelectItem>
                          <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                          <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                          <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                          <SelectItem value="cardio">Cardio</SelectItem>
                          <SelectItem value="core">Core</SelectItem>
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
                      <Textarea 
                        placeholder="Breve descripción del ejercicio..."
                        className="min-h-20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={ejercicioForm.control}
                  name="tipoEjercicio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de ejercicio</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="fuerza">Fuerza</SelectItem>
                          <SelectItem value="cardio">Cardio</SelectItem>
                          <SelectItem value="flexibilidad">Flexibilidad</SelectItem>
                          <SelectItem value="resistencia">Resistencia</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={ejercicioForm.control}
                  name="nivelDificultad"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nivel de dificultad</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Nivel" />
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
              </div>

              <FormField
                control={ejercicioForm.control}
                name="instrucciones"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instrucciones de ejecución</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Explica paso a paso cómo realizar el ejercicio..."
                        className="min-h-24"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Media upload section */}
              <div className="space-y-3">
                <Label>Multimedia (opcional)</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="video-upload" className="cursor-pointer">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                        <Video className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                        <span className="text-sm text-gray-600">Subir video</span>
                      </div>
                    </Label>
                    <input
                      id="video-upload"
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          ejercicioForm.setValue('mediaFile', file);
                          ejercicioForm.setValue('mediaType', 'video');
                        }
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="image-upload" className="cursor-pointer">
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors">
                        <ImageIcon className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                        <span className="text-sm text-gray-600">Subir imagen</span>
                      </div>
                    </Label>
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          ejercicioForm.setValue('mediaFile', file);
                          ejercicioForm.setValue('mediaType', 'image');
                        }
                      }}
                    />
                  </div>
                </div>

                {/* File info */}
                {ejercicioForm.watch('mediaFile') && (
                  <div className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                    Archivo seleccionado: {ejercicioForm.watch('mediaFile')?.name} 
                    ({ejercicioForm.watch('mediaType')})
                  </div>
                )}

                {/* Current media display for editing */}
                {editingExercise && (
                  <div className="space-y-2">
                    {editingExercise.videoUrl && (
                      <div>
                        <Label className="text-sm text-gray-600">Video actual:</Label>
                        <video 
                          controls 
                          className="w-full rounded max-h-32"
                          src={editingExercise.videoUrl}
                        />
                      </div>
                    )}
                    {editingExercise.imagenUrl && (
                      <div>
                        <Label className="text-sm text-gray-600">Imagen actual:</Label>
                        <img 
                          src={editingExercise.imagenUrl} 
                          alt="Current"
                          className="w-full rounded max-h-32 object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowExerciseDialog(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  className="flex-1"
                  disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                >
                  {createEjercicioMutation.isPending || updateEjercicioMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {editingExercise ? 'Actualizando...' : 'Creando...'}
                    </div>
                  ) : (
                    editingExercise ? 'Actualizar Ejercicio' : 'Crear Ejercicio'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Modal de vista de calendario */}
      <Dialog open={showCalendarDialog} onOpenChange={setShowCalendarDialog}>
        <DialogContent className="max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Vista de Calendario - {selectedRoutine?.nombre}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-hidden">
            {selectedRoutine && (
              <RoutineCalendarView selectedRoutine={selectedRoutine} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de asignación profesional */}
      <Dialog open={showAssignmentDialog} onOpenChange={setShowAssignmentDialog}>
        <DialogContent className="max-w-6xl max-h-[95vh] overflow-hidden p-0">
          {selectedRoutine && (
            <ProfessionalRoutineAssignmentModal
              selectedRoutine={selectedRoutine}
              usuarios={usuarios}
              asignaciones={asignaciones}
              selectedUsers={selectedUsers}
              setSelectedUsers={setSelectedUsers}
              onClose={() => {
                setShowAssignmentDialog(false);
                setSelectedUsers([]);
                setSelectedRoutine(null);
              }}
              onAssign={async (userIds: number[]) => {
                await assignRutinaMutation.mutateAsync({
                  rutinaId: selectedRoutine.id,
                  usuarioIds: userIds
                });
              }}
              onUnassign={async (userIds: number[]) => {
                await unassignRutinaMutation.mutateAsync(userIds);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}