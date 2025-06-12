typescript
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
        <div className="h-full p-3 sm:p-6">
          {/* Barra de búsqueda y filtros */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nombre o email..."
                className="pl-10 h-10 sm:h-12 border-2 border-gray-200 focus:border-blue-400 rounded-xl"
              />
            </div>

            <Select value={filterBy} onValueChange={(value: any) => setFilterBy(value)}>
              <SelectTrigger className="w-full sm:w-48 h-10 sm:h-12 border-2 border-gray-200 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los usuarios</SelectItem>
                <SelectItem value="compatible">Compatibles</SelectItem>
                <SelectItem value="beginner">Principiantes</SelectItem>
                <SelectItem value="advanced">Avanzados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Lista de usuarios */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'assign' ? (
              <div className="space-y-3">
                {usuariosDisponibles.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-500 mb-2">
                      {searchTerm ? 'No se encontraron usuarios' : 'No hay usuarios disponibles'}
                    </h3>
                    <p className="text-gray-400">
                      {searchTerm ? 'Prueba con otros términos de búsqueda' : 'Todos los usuarios ya tienen esta rutina asignada'}
                    </p>
                  </div>
                ) : (
                  usuariosDisponibles.map((usuario: any) => {
                    const compatibility = calcularCompatibilidad(usuario);
                    const isSelected = selectedUsers.includes(usuario.id);

                    return (
                      <div
                        key={usuario.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                          } else {
                            setSelectedUsers([...selectedUsers, usuario.id]);
                          }
                        }}
                        className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all duration-300 hover:shadow-lg transform hover:-translate-y-1 ${
                          isSelected
                            ? 'border-green-400 bg-gradient-to-r from-green-50 to-blue-50 shadow-md'
                            : 'border-gray-200 hover:border-green-300'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full border-2 transition-all duration-300 ${
                            isSelected
                              ? 'bg-green-500 border-green-500'
                              : 'border-gray-300 hover:border-green-400'
                          }`} />

                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                            isSelected
                              ? 'bg-gradient-to-br from-green-500 to-blue-500'
                              : 'bg-gradient-to-br from-gray-400 to-gray-600'
                          }`}>
                            {usuario.nombre.charAt(0).toUpperCase()}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-semibold text-gray-900 truncate">{usuario.nombre}</h4>
                                <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                              </div>

                              <div className="flex items-center gap-1">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <div
                                    key={i}
                                    className={`w-2 h-2 rounded-full ${
                                      i < compatibility ? 'bg-green-400' : 'bg-gray-200'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline" className="text-xs">
                                {getObjectiveIcon(usuario.objetivo)} {usuario.objetivo}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {usuario.experiencia}
                              </Badge>
                              <Badge variant="outline" className={`text-xs ${getActivityColor(usuario.nivelActividad)}`}>
                                {usuario.nivelActividad}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {usuariosConRutina.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-500 mb-2">
                      No hay usuarios asignados
                    </h3>
                    <p className="text-gray-400">
                      Esta rutina aún no ha sido asignada a ningún usuario
                    </p>
                  </div>
                ) : (
                  usuariosConRutina.map((usuario: any) => {
                    const isSelected = selectedUsers.includes(usuario.id);

                    return (
                      <div
                        key={usuario.id}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                          } else {
                            setSelectedUsers([...selectedUsers, usuario.id]);
                          }
                        }}
                        className={`bg-white rounded-xl border-2 p-4 cursor-pointer transition-all duration-300 hover:shadow-lg transform hover:-translate-y-1 ${
                          isSelected
                            ? 'border-red-400 bg-gradient-to-r from-red-50 to-pink-50 shadow-md'
                            : 'border-gray-200 hover:border-red-300'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full border-2 transition-all duration-300 ${
                            isSelected
                              ? 'bg-red-500 border-red-500'
                              : 'border-gray-300 hover:border-red-400'
                          }`} />

                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                            isSelected
                              ? 'bg-gradient-to-br from-red-500 to-pink-500'
                              : 'bg-gradient-to-br from-green-500 to-blue-500'
                          }`}>
                            {usuario.nombre.charAt(0).toUpperCase()}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="font-semibold text-gray-900 truncate">{usuario.nombre}</h4>
                                <p className="text-sm text-gray-600 truncate">{usuario.email}</p>
                              </div>

                              <Badge className="bg-green-100 text-green-700">
                                Asignado
                              </Badge>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Badge variant="outline" className="text-xs">
                                {getObjectiveIcon(usuario.objetivo)} {usuario.objetivo}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {usuario.experiencia}
                              </Badge>
                              <Badge variant="outline" className={`text-xs ${getActivityColor(usuario.nivelActividad)}`}>
                                {usuario.nivelActividad}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer con botones de acción */}
      <div className="bg-white border-t border-gray-100 p-3 sm:p-6 flex-shrink-0">
        {selectedUsers.length > 0 && (
          <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-xl p-3 sm:p-4 mb-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                  </p>
                  <p className="text-sm text-gray-600">
                    {activeTab === 'assign' ? 'Listos para asignar' : 'Listos para desasignar'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUsers([])}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            className="flex-1 h-12 border-2"
            onClick={onClose}
          >
            Cancelar
          </Button>

          {activeTab === 'assign' ? (
            <Button
              onClick={handleAssign}
              disabled={selectedUsers.length === 0 || isProcessing}
              className="flex-1 h-12 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
            >
              {isProcessing ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Asignando...
                </div>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleUnassign}
              disabled={selectedUsers.length === 0 || isProcessing}
              className="flex-1 h-12 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700"
            >
              {isProcessing ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Desasignando...
                </div>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Desasignar de {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// Componente para vista de calendario semanal
function RoutineCalendarView({ selectedRoutine }: { selectedRoutine: any }) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const duracion = selectedRoutine.duracionDias || 7;
  const ejercicios = selectedRoutine.ejercicios || [];

  // Generar calendario completo según duración
  const generateCalendarDays = () => {
    const today = new Date();
    const startDate = new Date(today);
    const days = [];

    for (let i = 0; i < duracion; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);

      // Calcular día de la semana para el plan base (1-7)
      const dayOfWeek = ((i % 7) + 1);
      const dayEjercicios = ejercicios.filter((e: any) => e.dia === dayOfWeek);

      days.push({
        date: currentDate,
        dayNumber: i + 1,
        dayOfWeek,
        ejercicios: dayEjercicios,
        totalEjercicios: dayEjercicios.length,
        tiempoEstimado: dayEjercicios.reduce((sum: number, e: any) => {
          // Estimar tiempo: 3 min por serie + tiempo de descanso
          const tiempoEjercicio = (e.series || 3) * 3 + ((e.descanso || 60) * (e.series || 3)) / 60;
          return sum + tiempoEjercicio;
        }, 0)
      });
    }

    return days;
  };

  const calendarDays = generateCalendarDays();
  const selectedDayData = selectedDay ? calendarDays.find(d => d.dayNumber === selectedDay) : null;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Alerta informativa sobre el plan actual */}
      <div className="bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 rounded-lg p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white/20 backdrop-blur rounded-full flex items-center justify-center flex-shrink-0">
            <Dumbbell className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-base mb-1">
              {duracion === 30 ? "Rutina Mensual" : duracion === 15 ? "Rutina Quincenal" : "Rutina Semanal"}
            </h4>
            <p className="text-white/90 text-sm">
              Rutina planificada para <span className="font-semibold">{duracion} días</span> iniciando el {new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}
            </p>
          </div>
        </div>
      </div>

      {/* Estadísticas del plan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Calendar className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-purple-700">{duracion}</div>
          <div className="text-sm text-purple-600 font-medium">Días totales</div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <CheckCircle2 className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-green-700">
            {calendarDays.filter(d => d.ejercicios.length > 0).length}
          </div>
          <div className="text-sm text-green-600 font-medium">Días activos</div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Dumbbell className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {calendarDays.reduce((sum, d) => sum + d.totalEjercicios, 0)}
          </div>
          <div className="text-sm text-blue-600 font-medium">Ejercicios totales</div>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200 text-center">
          <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Clock className="h-6 w-6 text-white" />
          </div>
          <div className="text-2xl font-bold text-orange-700">
            {Math.round(calendarDays.reduce((sum, d) => sum + d.tiempoEstimado, 0) / duracion) || 0}
          </div>
          <div className="text-sm text-orange-600 font-medium">Min promedio/día</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendario principal */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Header del calendario */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-teal-400 rounded flex items-center justify-center">
                    <span className="text-white text-xs font-bold">💪</span>
                  </div>
                  Cronograma de Entrenamiento
                </h4>
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-gradient-to-r from-green-400 to-green-500 rounded-full"></div>
                    <span className="text-gray-600 font-medium">Con ejercicios</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                    <span className="text-gray-600 font-medium">Descanso</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 bg-gradient-to-r from-purple-400 to-purple-500 rounded-full"></div>
                    <span className="text-gray-600 font-medium">Seleccionado</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4">
              {/* Días de la semana */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day, index) => (
                  <div key={day} className="text-center py-2">
                    <div className={`text-xs font-bold ${index === 0 || index === 6 ? 'text-orange-600' : 'text-gray-700'}`}>
                      {day}
                    </div>
                  </div>
                ))}
              </div>

              {/* Grid del calendario */}
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((day) => {
                  const isSelected = selectedDay === day.dayNumber;
                  const hasExercises = day.ejercicios.length > 0;
                  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;

                  return (
                    <button
                      key={day.dayNumber}
                      onClick={() => setSelectedDay(isSelected ? null : day.dayNumber)}
                      className={`relative w-full h-24 p-2 rounded border transition-all duration-200 text-left hover:shadow-sm flex flex-col ${
                        isSelected 
                          ? 'border-purple-500 bg-gradient-to-b from-purple-100 to-purple-200 shadow-md scale-105' 
                          : hasExercises 
                            ? 'border-green-400 bg-gradient-to-b from-green-50 to-green-100 hover:border-green-500' 
                            : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      {/* Número del día */}
                      <div className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold mb-1 flex-shrink-0 ${
                        isSelected 
                          ? 'bg-purple-600 text-white' 
                          : hasExercises 
                            ? 'bg-green-500 text-white' 
                            : 'bg-gray-400 text-white'
                      }`}>
                        {day.dayNumber}
                      </div>

                      {/* Fecha */}
                      <div className="text-xs text-gray-600 font-medium leading-none mb-1">
                        {day.date.getDate()} {day.date.toLocaleDateString('es-ES', { month: 'short' }).slice(0, 3)}
                      </div>

                      {/* Indicador visual de ejercicios */}
                      <div className="flex-1 flex flex-col justify-center">
                        {hasExercises ? (
                          <div className="space-y-1">
                            <div className="text-center">
                              <div className="text-xs font-bold text-gray-700">
                                {day.totalEjercicios} ej
                              </div>
                              <div className="text-xs text-gray-500">
                                {Math.round(day.tiempoEstimado)}min
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center">
                            <div className="text-xs text-gray-400">
                              Descanso
                            </div>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Panel lateral de detalles */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden h-fit sticky top-6">
            {selectedDayData ? (
              <div>
                {/* Header del día seleccionado */}
                <div className="bg-gradient-to-r from-purple-500 to-blue-500 text-white p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-lg">
                      Día {selectedDayData.dayNumber}
                    </h4>
                    <button 
                      onClick={() => setSelectedDay(null)}
                      className="text-white/80 hover:text-white"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="text-white/90 text-sm">
                    {selectedDayData.date.toLocaleDateString('es-ES', { 
                      weekday: 'long', 
                      day: 'numeric', 
                      month: 'long' 
                    })}
                  </div>
                </div>

                {/* Contenido del día */}
                <div className="p-4 space-y-4">
                  {selectedDayData.ejercicios.length > 0 ? (
                    <>
                      {/* Estadísticas del día */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <div className="text-xl font-bold text-blue-700">
                            {selectedDayData.totalEjercicios}
                          </div>
                          <div className="text-xs text-blue-600">Ejercicios</div>
                        </div>
                        <div className="text-center p-3 bg-green-50 rounded-lg">
                          <div className="text-xl font-bold text-green-700">
                            {Math.round(selectedDayData.tiempoEstimado)}
                          </div>
                          <div className="text-xs text-green-600">Minutos</div>
                        </div>
                      </div>

                      {/* Lista de ejercicios */}
                      <div className="space-y-3">
                        <h5 className="font-semibold text-gray-900 flex items-center gap-2">
                          <Dumbbell className="w-4 h-4" />
                          Ejercicios del día
                        </h5>

                        {selectedDayData.ejercicios.map((ejercicio: any, index: number) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-3 border">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                                {index + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h6 className="font-medium text-gray-900 truncate">
                                  {ejercicio.ejercicio?.nombre || `Ejercicio ${ejercicio.ejercicioId}`}
                                </h6>
                                <div className="text-sm text-gray-600 space-y-1">
                                  <div>{ejercicio.series} series × {ejercicio.repeticiones} reps</div>
                                  {ejercicio.peso && <div>Peso: {ejercicio.peso} kg</div>}
                                  {ejercicio.descanso && <div>Descanso: {ejercicio.descanso}s</div>}
                                  {ejercicio.notas && (
                                    <div className="text-xs text-gray-500 italic">
                                      {ejercicio.notas}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Calendar className="h-8 w-8 text-gray-400" />
                      </div>
                      <h4 className="font-bold text-gray-900 mb-2">
                        Día de descanso
                      </h4>
                      <p className="text-sm text-gray-600 leading-relaxed px-4">
                        Este día está programado como descanso para recuperación.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-br from-purple-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-8 w-8 text-purple-500" />
                </div>
                <h4 className="font-bold text-gray-900 mb-2">
                  Selecciona un día
                </h4>
                <p className="text-sm text-gray-600 leading-relaxed px-4">
                  Haz clic en cualquier día del calendario para ver los ejercicios programados.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Información adicional de la rutina */}
      <div className="grid md:grid-cols-2 gap-6">
        {selectedRoutine?.notasAdicionales && (
          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
            <h4 className="font-semibold text-yellow-800 mb-2 flex items-center gap-2">
              <Info className="w-4 h-4" />
              Notas adicionales
            </h4>
            <p className="text-yellow-700 text-sm">{selectedRoutine.notasAdicionales}</p>
          </div>
        )}

        {selectedRoutine?.equipoNecesario && selectedRoutine.equipoNecesario.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg border">
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Dumbbell className="w-4 h-4" />
              Equipo necesario
            </h4>
            <div className="flex flex-wrap gap-2">
              {selectedRoutine.equipoNecesario.map((equipo: string, index: number) => (
                <Badge key={index} variant="outline" className="capitalize">
                  {equipo}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrainerRoutines() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Estados principales
  const [activeTab, setActiveTab] = useState<'exercises' | 'routines' | 'create' | 'assignments'>('exercises');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showCalendarDialog, setShowCalendarDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterObjective, setFilterObjective] = useState<string>("all");

  // Estados para ejercicios
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<any>(null);
  const [editingExercise, setEditingExercise] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Estados del calendario
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [dayExercises, setDayExercises] = useState<RoutineExercise[]>([]);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [showExerciseConfigDialog, setShowExerciseConfigDialog] = useState(false);
  const [selectedExerciseForConfig, setSelectedExerciseForConfig] = useState<Exercise | null>(null);

  // Estados de asignación
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);

  // Estados para selección de días de entrenamiento
  const [selectedTrainingDays, setSelectedTrainingDays] = useState<number[]>([]);

  // Función para alternar selección de días de entrenamiento
  const toggleTrainingDay = (dayId: number) => {
    setSelectedTrainingDays(prev => {
      const updated = prev.includes(dayId) 
        ? prev.filter(d => d !== dayId)
        : [...prev, dayId];

      // Actualizar también el valor del formulario
      rutinaForm.setValue("diasPorSemana", updated.length);

      // Si se deselecciona el día actual, cambiar al primer día disponible
      if (!updated.includes(selectedDay) && updated.length > 0) {
        setSelectedDay(updated[0]);
      } else if (updated.length === 0) {
        setSelectedDay(1);
      }

      return updated;
    });
  };

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Form para ejercicios
  const ejercicioForm = useForm<EjercicioForm>({
    resolver: zodResolver(ejercicioSchema.passthrough()),
    defaultValues: {
      nombre: "",
      descripcion: "",
      categoria: "pecho",
      tipoEjercicio: "fuerza",
      instrucciones: "",
      nivelDificultad: "principiante",
      videoUrl: "",
      imagenUrl: "",
      mediaFile: null,
      mediaType: null,
      videoDuration: null
    }
  });

  // Form para rutinas
  const rutinaForm = useForm<RutinaForm>({
    resolver: zodResolver(rutinaSchema),
    defaultValues: {
      nombre: "",
      descripcion: "",
      objetivo: "general",
      nivelDificultad: "principiante",
      duracionDias: 15,
      diasPorSemana: 0,
      tiempoEstimado: 45,
      equipoNecesario: [],
      notasAdicionales: ""
    }
  });

  // Formulario para configurar ejercicio en rutina
  const exerciseConfigForm = useForm<{
    series: number;
    repeticiones: string;
    peso: string;
    descanso: number;
    notas: string;
  }>({
    defaultValues: {
      series: 3,
      repeticiones: "12",
      peso: "",
      descanso: 60,
      notas: ""
    }
  });

  // Queries
  const { data: rutinas = [], isLoading: rutinasLoading } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: ejercicios = [], isLoading: ejerciciosLoading } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: usuarios = [], isLoading: usuariosLoading } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: asignaciones = [], isLoading: asignacionesLoading } = useQuery({
    queryKey: ["/api/rutinas/asignaciones"],
    enabled: !!user && user.rol === "entrenador"
  });

  // Mutations para ejercicios
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      let finalData = { ...data };

      // Upload media file if exists
      if (data.mediaFile) {
        const formData = new FormData();
        formData.append('media', data.mediaFile);

        const uploadResponse = await fetch('/api/ejercicios/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.message || 'Error uploading file');
        }

        const uploadResult = await uploadResponse.json();

        if (data.mediaType === 'video') {
          finalData.videoUrl = uploadResult.url;
        } else {
          finalData.imagenUrl = uploadResult.url;
        }
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;

      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al crear ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio creado exitosamente" });
      setShowExerciseDialog(false);
      // Reset form with default values
      ejercicioForm.reset({
        nombre: "",
        descripcion: "",
        categoria: "pecho",
        tipoEjercicio: "fuerza",
        instrucciones: "",
        nivelDificultad: "principiante",
        videoUrl: "",
        imagenUrl: "",
        mediaFile: null,
        mediaType: null,
        videoDuration: null
      });
      setEditingExercise(null);

      // Clear file inputs
      const videoInput = document.getElementById('video-upload') as HTMLInputElement;
      const imageInput = document.getElementById('image-upload') as HTMLInputElement;
      if (videoInput) videoInput.value = "";
      if (imageInput) imageInput.value = "";
    },
    onError: () => {
      toast({ title: "Error al crear ejercicio", variant: "destructive" });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm & { id: number }) => {
      let finalData = { ...data };

      // Upload media file if exists
      if (data.mediaFile) {
        const formData = new FormData();
        formData.append('media', data.mediaFile);

        const uploadResponse = await fetch('/api/ejercicios/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          throw new Error(errorData.message || 'Error uploading file');
        }

        const uploadResult = await uploadResponse.json();

        if (data.mediaType === 'video') {
          finalData.videoUrl = uploadResult.url;
        } else {
          finalData.imagenUrl = uploadResult.url;
        }
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;

      const response = await fetch(`/api/ejercicios/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al actualizar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio actualizado exitosamente" });
      setShowExerciseDialog(false);
      setEditingExercise(null);
      ejercicioForm.reset();
    },
    onError: () => {
      toast({ title: "Error al actualizar ejercicio", variant: "destructive" });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/ejercicios/${id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al eliminar ejercicio");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ title: "Ejercicio eliminado exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar ejercicio", variant: "destructive" });
    }
  });

  // Mutations para rutinas
  const createRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: RoutineExercise[] }) => {
      const response = await fetch("/api/rutinas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al crear rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "Rutina creada exitosamente" });
      setShowCreateDialog(false);
      rutinaForm.reset();
      setDayExercises([]);
      setSelectedTrainingDays([]);
      setEditingRoutine(null);
      // Redirigir automáticamente a la pestaña de rutinas
      setActiveTab('routines');
    },
    onError: () => {
      toast({ title: "Error al crear rutina", variant: "destructive" });
    }
  });

  const assignRutinaMutation = useMutation({
    mutationFn: async (data: { rutinaId: number; usuarioIds: number[] }) => {
      // Asignar a múltiples usuarios
      const promises = data.usuarioIds.map(usuarioId =>
        fetch("/api/rutinas/asignar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            usuarioId,
            rutinaId: data.rutinaId,
            entrenadorId: user.id
          }),
          credentials: "include"
        }).then(res => {
          if (!res.ok) throw new Error("Error al asignar rutina");
          return res.json();
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      toast({ 
        title: "Rutina asignada exitosamente", 
        description: `Rutina asignada a ${variables.usuarioIds.length} usuario(s)`
      });
      setShowAssignDialog(false);
      setShowAssignmentDialog(false);
      setSelectedUsers([]);
      setSelectedRoutine(null);
    },
    onError: () => {
      toast({ title: "Error al asignar rutina", variant: "destructive" });
    }
  });

  const unassignRutinaMutation = useMutation({
    mutationFn: async (userIds: number[]) => {
      if (!selectedRoutine) throw new Error("No hay rutina seleccionada");

      const promises = userIds.map(usuarioId =>
        fetch("/api/rutinas/desasignar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            usuarioId,
            rutinaId: selectedRoutine.id
          }),
          credentials: "include"
        }).then(res => {
          if (!res.ok) throw new Error("Error al desasignar rutina");
          return res.json();
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usuarios"] });
      toast({ 
        title: "Rutina desasignada exitosamente", 
        description: `Rutina desasignada de ${variables.length} usuario(s)`
      });
      setSelectedUsers([]);
    },
    onError: () => {
      toast({ title: "Error al desasignar rutina", variant: "destructive" });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: async (data: RutinaForm & { ejercicios: RoutineExercise[] }) => {
      if (!editingRoutine) throw new Error("No hay rutina para editar");
      const response = await fetch(`/api/rutinas/${editingRoutine.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al actualizar rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ title: "Rutina actualizada exitosamente" });
      setShowCreateDialog(false);
      rutinaForm.reset();
      setDayExercises([]);
      setEditingRoutine(null);
      setSelectedTrainingDays([]);
      setSelectedDay(1);
      // Redirect to routines tab after successful edit
      setActiveTab('routines');
    },
    onError: () => {
      toast({ title: "Error al actualizar rutina", variant: "destructive" });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: async (rutinaId: number) => {
      const response = await fetch(`/api/rutinas/${rutinaId}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al eliminar rutina");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas/asignaciones"] });
      toast({ title: "Rutina eliminada exitosamente" });
    },
    onError: () => {
      toast({ title: "Error al eliminar rutina", variant: "destructive" });
    }
  });

  // Funciones auxiliares para ejercicios
  const handleEditExercise = (ejercicio: Exercise) => {
    console.log("Editando ejercicio:", ejercicio);
    console.log("Video URL:", ejercicio.videoUrl);
    console.log("Imagen URL:", ejercicio.imagenUrl);

    setEditingExercise(ejercicio);
    ejercicioForm.reset({
      nombre: ejercicio.nombre,
      descripcion: ejercicio.descripcion || "",
      categoria: ejercicio.categoria as any,
      tipoEjercicio: ejercicio.tipoEjercicio as any,
      instrucciones: ejercicio.instrucciones || "",
      nivelDificultad: ejercicio.nivelDificultad as any,
      videoUrl: ejercicio.videoUrl || "",
      imagenUrl: ejercicio.imagenUrl || "",
      mediaFile: null,
      mediaType: null,
      videoDuration: null
    });
    setShowExerciseDialog(true);
  };

  const handleViewExercise = (ejercicio: Exercise) => {
    setSelectedExercise(ejercicio);
    setShowDetailModal(true);
  };

  const onSubmitEjercicio = async (data: EjercicioForm) => {
    console.log("=== INICIO SUBMIT EJERCICIO ===");
    console.log("Datos del formulario ejercicio:", data);
    console.log("MediaFile presente:", !!data.mediaFile);
    console.log("MediaFile name:", data.mediaFile?.name);
    console.log("MediaFile size:", data.mediaFile?.size);
    console.log("MediaType:", data.mediaType);
    console.log("Todos los valores del formulario:", ejercicioForm.getValues());

    try {
      let mediaUrl = "";

      // Si hay archivo multimedia, subirlo primero
      if (data.mediaFile) {
        console.log("Subiendo archivo multimedia...");
        const formData = new FormData();
        formData.append('media', data.mediaFile);

        const uploadResponse = await fetch('/api/ejercicios/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadResponse.ok) {
          throw new Error('Error al subir el archivo multimedia');
        }

        const uploadResult = await uploadResponse.json();
        mediaUrl = uploadResult.fileUrl;
        console.log("Archivo multimedia subido:", mediaUrl);
      }

      // Preparar datos del ejercicio
      const ejercicioData = {
        ...data,
        videoUrl: data.mediaType === 'video' ? mediaUrl : (data.videoUrl || ""),
        imagenUrl: data.mediaType === 'image' ? mediaUrl : (data.imagenUrl || ""),
        // Eliminar los campos de multimedia que no van al servidor
        mediaFile: undefined,
        mediaType: undefined,
        videoDuration: undefined
      };

      console.log("Datos finales del ejercicio:", ejercicioData);

      if (editingExercise) {
        updateEjercicioMutation.mutate({ ...ejercicioData, id: editingExercise.id });
      } else {
        createEjercicioMutation.mutate(ejercicioData);
      }
    } catch (error) {
      console.error("Error al procesar el ejercicio:", error);
      toast({
        title: "Error",
        description: "Error al procesar el archivo multimedia",
        variant: "destructive"
      });
    }
  };

  const getInitial = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  // Funciones auxiliares para rutinas
  const getDifficultyColor = (nivel: string) => {
    switch (nivel) {
      case "principiante": return "bg-green-100 text-green-800";
      case "intermedio": return "bg-yellow-100 text-yellow-800";
      case "avanzado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getObjectiveColor = (objetivo: string) => {
    switch (objetivo) {
      case "fuerza": return "bg-blue-100 text-blue-800";
      case "hipertrofia": return "bg-purple-100 text-purple-800";
      case "resistencia": return "bg-green-100 text-green-800";
      case "perdida_peso": return "bg-orange-100 text-orange-800";
      case "general": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getDayName = (day: number) => {
    const days = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    return days[(day - 1) % 7];
  };

  const addExerciseToDay = (ejercicio: Exercise) => {
    setSelectedExerciseForConfig(ejercicio);
    setShowExerciseSelector(false);
    setShowExerciseConfigDialog(true);
    // Reset form with default values
    exerciseConfigForm.reset({
      series: 3,
      repeticiones: "12",
      peso: "",
      descanso: 60,
      notas: ""
    });
  };

  const confirmExerciseConfig = (data: any) => {
    if (selectedExerciseForConfig) {
      const newExercise: RoutineExercise = {
        ejercicioId: selectedExerciseForConfig.id,
        dia: selectedDay,
        orden: dayExercises.filter(e => e.dia === selectedDay).length + 1,
        series: data.series,
        repeticiones: data.repeticiones,
        peso: data.peso,
        descanso: data.descanso,
        notas: data.notas,
        ejercicio: selectedExerciseForConfig
      };
      setDayExercises([...dayExercises, newExercise]);
      setShowExerciseConfigDialog(false);
      setSelectedExerciseForConfig(null);
    }
  };

  const removeExerciseFromDay = (index: number) => {
    const newExercises = dayExercises.filter((_, i) => i !== index);
    setDayExercises(newExercises);
  };

  const moveExerciseUp = (index: number) => {
    if (index > 0) {
      const newExercises = [...dayExercises];
      const dayExercisesForDay = newExercises.filter(e => e.dia === selectedDay);
      const otherExercises = newExercises.filter(e => e.dia !== selectedDay);

      // Intercambiar posiciones
      [dayExercisesForDay[index], dayExercisesForDay[index - 1]] = 
      [dayExercisesForDay[index - 1], dayExercisesForDay[index]];

      // Actualizar orden
      dayExercisesForDay.forEach((exercise, i) => {
        exercise.orden = i + 1;
      });

      setDayExercises([...otherExercises, ...dayExercisesForDay]);
    }
  };

  const moveExerciseDown = (index: number) => {
    const dayExercisesForDay = dayExercises.filter(e => e.dia === selectedDay);
    if (index < dayExercisesForDay.length - 1) {
      const newExercises = [...dayExercises];
      const otherExercises = newExercises.filter(e => e.dia !== selectedDay);

      // Intercambiar posiciones
      [dayExercisesForDay[index], dayExercisesForDay[index + 1]] = 
      [dayExercisesForDay[index + 1], dayExercisesForDay[index]];

      // Actualizar orden
      dayExercisesForDay.forEach((exercise, i) => {
        exercise.orden = i + 1;
      });

      setDayExercises([...otherExercises, ...dayExercisesForDay]);
    }
  };

  // Función para generar plan completo según duración (igual que en dietas)
  const generarPlanCompletoEjercicios = (ejerciciosBase: RoutineExercise[], duracion: number) => {
    console.log("Generando plan completo de ejercicios para", duracion, "días");
    console.log("Ejercicios base:", ejerciciosBase.length);

    const ejerciciosCompletos: RoutineExercise[] = [];

    if (duracion === 15) {
      // 15 días: Exactamente 2 semanas completas (14 días) + 1 día adicional
      console.log("Generando plan de 15 días (2 semanas completas + 1 día)");

      for (let diaActual = 1; diaActual <= 15; diaActual++) {
        // Calcular el día de la semana (1-7) basado en el día actual
        const diaSemana = ((diaActual - 1) % 7) + 1;

        const ejerciciosDelDia = ejerciciosBase.filter(e => e.dia === diaSemana);

        ejerciciosDelDia.forEach(ejercicio => {
          ejerciciosCompletos.push({
            ...ejercicio,
            dia: diaActual
          });
        });
      }
    } else if (duracion === 30) {
      // 30 días: 4 semanas completas más 2 días (lunes a domingo repetido)
      console.log("Generando plan de 30 días (4+ semanas completas)");

      for (let diaActual = 1; diaActual <= 30; diaActual++) {
        // Calcular el día de la semana (1-7) basado en el día actual
        const diaSemana = ((diaActual - 1) % 7) + 1;

        const ejerciciosDelDia = ejerciciosBase.filter(e => e.dia === diaSemana);

        ejerciciosDelDia.forEach(ejercicio => {
          ejerciciosCompletos.push({
            ...ejercicio,
            dia: diaActual
          });
        });
      }
    } else {
      // Plan semanal normal (7 días)
      console.log("Manteniendo plan semanal base");
      ejerciciosCompletos.push(...ejerciciosBase);
    }

    console.log("Plan completo generado:", ejerciciosCompletos.length, "ejercicios");
    console.log("Días únicos en el plan:", Array.from(new Set(ejerciciosCompletos.map(e => e.dia))).length);

    return ejerciciosCompletos;
  };

  const onSubmitRutina = (data: RutinaForm) => {
    // Validar que se hayan seleccionado días de entrenamiento
    if (selectedTrainingDays.length === 0) {
      toast({ 
        title: "Error", 
        description: "Debes seleccionar al menos un día de entrenamiento",
        variant: "destructive" 
      });
      return;
    }

    // Validar que se hayan agregado ejercicios
    if (dayExercises.length === 0) {
      toast({ 
        title: "Error", 
        description: "Debes agregar al menos un ejercicio a la rutina",
        variant: "destructive" 
      });
      return;
    }

    // Validar que los ejercicios correspondan a los días seleccionados
    const allExerciseDays = dayExercises.map(e => e.dia);
    const uniqueDays: number[] = [];
    allExerciseDays.forEach(day => {
      if (!uniqueDays.includes(day)) {
        uniqueDays.push(day);
      }
    });
    const invalidDays = uniqueDays.filter(day => !selectedTrainingDays.includes(day));

    if (invalidDays.length > 0) {
      toast({ 
        title: "Error", 
        description: "Hay ejercicios asignados a días no seleccionados para entrenamiento",
        variant: "destructive" 
      });
      return;
    }

    // Generar plan completo según duración seleccionada
    const ejerciciosCompletos = generarPlanCompletoEjercicios(dayExercises, data.duracionDias);

    console.log("Datos finales de la rutina:", {
      ...data,
      ejercicios: ejerciciosCompletos
    });

    // Mostrar toast informativo sobre el plan generado
    toast({
      title: "✅ Rutina lista para crear",
      description: `Plan de ${data.duracionDias} días con ${ejerciciosCompletos.length} ejercicios distribuidos. ${
        data.duracionDias === 15 ? 'Plan semanal repetido por 2 semanas completas + 1 día.' : 
        data.duracionDias === 30 ? 'Plan semanal repetido por 4 semanas completas + 2 días.' : 
        'Plan semanal básico.'
      }`
    });

    if (editingRoutine) {
      updateRutinaMutation.mutate({
        ...data,
        ejercicios: ejerciciosCompletos
      });
    } else {
      createRutinaMutation.mutate({
        ...data,
        ejercicios: ejerciciosCompletos
      });
    }
  };

  const filteredRutinas = (rutinas as Routine[]).filter((rutina: Routine) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesObjective = filterObjective === "all" || rutina.objetivo === filterObjective;
    return matchesSearch && matchesObjective;
  });

  const filteredEjercicios = (ejercicios as Exercise[]).filter((ejercicio: Exercise) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ejercicio.descripcion && ejercicio.descripcion.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || ejercicio.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <MobileHeader user={user} />

      <div className="flex flex-col h-full" style={{ height: 'calc(100vh - 4rem)' }}>
        {/* Header fijo compacto para ejercicios - adaptado a móvil */}
        <div className="flex-shrink-0 mb-4 sm:mb-6 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 rounded-xl p-4 text-white shadow-lg relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-2xl transform translate-x-4 -translate-y-4"></div>
            <div className="absolute bottom-0 left-0 w-12 h-12 bg-gradient-to-tr from-cyan-400/15 to-transparent rounded-full blur-xl transform -translate-x-2 translate-y-2"></div>
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-md border border-white/20">
                  <Dumbbell className="h-5 w-5 text-white drop-shadow" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold leading-tight">
                    Biblioteca de Ejercicios
                  </h2>
                  <p className="text-white/80 text-sm">
                    Gestiona ejercicios y rutinas
                  </p>
                </div>
              </div>
            </div>

            {/* Estadísticas compactas */}
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-sm rounded-lg p-2 text-center border border-white/10">
                <div className="w-6 h-6 bg-gradient-to-br from-emerald-400 to-green-500 rounded-md flex items-center justify-center mx-auto mb-1">
                  <Activity className="h-3 w-3 text-white" />
                </div>
                <div className="text-lg font-bold text-white">
                  {ejerciciosLoading ? "..." : ejercicios.length}
                </div>
                <div className="text-white/70 text-xs font-medium">Ejercicios</div>
              </div>

              <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-sm rounded-lg p-2 text-center border border-white/10">
                <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-md flex items-center justify-center mx-auto mb-1">
                  <Target className="h-3 w-3 text-white" />
                </div>
                <div className="text-lg font-bold text-white">
                  {ejerciciosLoading ? "..." : new Set(ejercicios.map((e: any) => e.categoria)).size}
                </div>
                <div className="text-white/70 text-xs font-medium">Categorías</div>
              </div>

              <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-sm rounded-lg p-2 text-center border border-white/10">
                <div className="w-6 h-6 bg-gradient-to-br from-purple-400 to-pink-500 rounded-md flex items-center justify-center mx-auto mb-1">
                  <BarChart className="h-3 w-3 text-white" />
                </div>
                <div className="text-lg font-bold text-white">
                  {rutinasLoading ? "..." : rutinas.length}
                </div>
                <div className="text-white/70 text-xs font-medium">Rutinas</div>
              </div>

              <div className="bg-gradient-to-br from-white/15 to-white/5 backdrop-blur-sm rounded-lg p-2 text-center border border-white/10">
                <div className="w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-md flex items-center justify-center mx-auto mb-1">
                  <Users className="h-3 w-3 text-white" />
                </div>
                <div className="text-lg font-bold text-white">
                  {asignacionesLoading ? "..." : new Set(asignaciones.filter((a: any) => a.activa).map((a: any) => a.usuarioId)).size}
                </div>
                <div className="text-white/70 text-xs font-medium">Usuarios</div>
              </div>
            </div>
          </div>
        </div>