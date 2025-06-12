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
      
      <main className="container mx-auto px-4 pt-16 pb-24 max-w-6xl flex flex-col" style={{ height: 'calc(100vh - 4rem)' }}>
        {/* Header compacto para ejercicios - adaptado a móvil */}
        <div className="mb-4 sm:mb-6 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 rounded-xl p-4 text-white shadow-lg relative overflow-hidden">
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

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="w-full flex flex-col flex-1 min-h-0">
          <TabsList className="grid w-full grid-cols-3 bg-white shadow-sm mb-6">
            <TabsTrigger value="exercises" className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Ejercicios
            </TabsTrigger>
            <TabsTrigger value="routines" className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4" />
              Rutinas
            </TabsTrigger>
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Crear
            </TabsTrigger>
          </TabsList>

          {/* Tab de Ejercicios */}
          <TabsContent value="exercises" className="space-y-4 flex flex-col h-full">
            {/* Panel de control moderno y profesional */}
            <div className="bg-gradient-to-br from-white via-slate-50/90 to-blue-50/80 backdrop-blur-lg border border-slate-200/50 rounded-xl border-2 relative overflow-hidden sticky top-0 z-10 flex-shrink-0">
              {/* Efectos de fondo modernos */}
              <div className="absolute inset-0">
                <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-blue-400/15 via-indigo-400/10 to-transparent rounded-full blur-3xl transform translate-x-8 -translate-y-8"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-cyan-400/10 via-blue-400/8 to-transparent rounded-full blur-2xl transform -translate-x-6 translate-y-6"></div>
                <div className="absolute top-1/2 left-1/2 w-20 h-20 bg-gradient-to-r from-indigo-300/8 to-purple-300/8 rounded-full blur-xl transform -translate-x-1/2 -translate-y-1/2"></div>
              </div>

              <div className="relative z-10 p-4 sm:p-6 lg:p-8">
                {/* Header del panel mejorado */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 rounded-2xl sm:rounded-3xl flex items-center justify-center border border-blue-300/30">
                      <Activity className="w-6 h-6 sm:w-8 sm:h-8 text-white drop-shadow-lg" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-tight">
                        Centro de Control
                      </h3>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        Gestiona tu biblioteca de ejercicios
                      </p>
                    </div>
                  </div>
                  
                  {/* Estadísticas en desktop */}
                  <div className="hidden sm:flex items-center gap-6">
                    <div className="text-center">
                      <div className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                        {ejercicios.length}
                      </div>
                      <div className="text-xs lg:text-sm text-slate-500 font-medium tracking-wide">
                        EJERCICIOS TOTALES
                      </div>
                    </div>
                    <div className="w-px h-12 bg-gradient-to-b from-transparent via-slate-300 to-transparent"></div>
                    <div className="text-center">
                      <div className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
                        {new Set(ejercicios.map((e: any) => e.categoria)).size}
                      </div>
                      <div className="text-xs lg:text-sm text-slate-500 font-medium tracking-wide">
                        CATEGORÍAS
                      </div>
                    </div>
                  </div>
                </div>

                {/* Estadísticas móviles */}
                <div className="sm:hidden grid grid-cols-2 gap-3 mb-6">
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-4 border border-blue-100/50">
                    <div className="text-center">
                      <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        {ejercicios.length}
                      </div>
                      <div className="text-xs text-slate-600 font-medium mt-1">
                        Ejercicios
                      </div>
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-50 to-cyan-50 rounded-2xl p-4 border border-emerald-100/50">
                    <div className="text-center">
                      <div className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
                        {new Set(ejercicios.map((e: any) => e.categoria)).size}
                      </div>
                      <div className="text-xs text-slate-600 font-medium mt-1">
                        Categorías
                      </div>
                    </div>
                  </div>
                </div>

                {/* Controles de búsqueda y filtros mejorados */}
                <div className="space-y-4">
                  {/* Barra de búsqueda principal */}
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Search className="h-5 w-5 text-slate-400 transition-colors group-focus-within:text-blue-500" />
                    </div>
                    <Input
                      placeholder="Buscar ejercicios por nombre o descripción..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-4 h-12 sm:h-14 bg-white/80 backdrop-blur-sm border-2 border-slate-200/50 focus:border-blue-400 rounded-2xl transition-all duration-300 hover:bg-white/90 text-slate-700 placeholder:text-slate-400"
                    />
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/5 to-indigo-500/5 opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                  
                  {/* Controles secundarios */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                    <div className="flex-1">
                      <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="w-full h-12 sm:h-14 bg-white/80 backdrop-blur-sm border-2 border-slate-200/50 hover:border-blue-300 rounded-2xl transition-all duration-300 hover:bg-white/90">
                          <div className="flex items-center gap-3">
                            <Filter className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
                            <SelectValue placeholder="Filtrar por categoría" className="text-slate-700" />
                          </div>
                        </SelectTrigger>
                        <SelectContent className="bg-white/95 backdrop-blur-xl border border-slate-200/60 rounded-2xl shadow-2xl min-w-[280px]">
                          <SelectItem value="all" className="hover:bg-blue-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-slate-400 to-slate-500 shadow-sm"></div>
                              <span className="font-medium">Todas las categorías</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="pecho" className="hover:bg-red-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-red-400 to-red-500 shadow-sm"></div>
                              <span className="font-medium">Pecho</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="espalda" className="hover:bg-green-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-green-400 to-green-500 shadow-sm"></div>
                              <span className="font-medium">Espalda</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="hombros" className="hover:bg-yellow-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-500 shadow-sm"></div>
                              <span className="font-medium">Hombros</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="biceps" className="hover:bg-blue-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-400 to-blue-500 shadow-sm"></div>
                              <span className="font-medium">Bíceps</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="triceps" className="hover:bg-purple-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-purple-400 to-purple-500 shadow-sm"></div>
                              <span className="font-medium">Tríceps</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="cuadriceps" className="hover:bg-orange-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-orange-400 to-orange-500 shadow-sm"></div>
                              <span className="font-medium">Cuádriceps</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="isquiotibiales" className="hover:bg-pink-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-pink-400 to-pink-500 shadow-sm"></div>
                              <span className="font-medium">Isquiotibiales</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="gluteos" className="hover:bg-teal-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-teal-400 to-teal-500 shadow-sm"></div>
                              <span className="font-medium">Glúteos</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="pantorrillas" className="hover:bg-indigo-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-indigo-400 to-indigo-500 shadow-sm"></div>
                              <span className="font-medium">Pantorrillas</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="abdomen" className="hover:bg-emerald-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 shadow-sm"></div>
                              <span className="font-medium">Abdomen</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="core" className="hover:bg-cyan-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-cyan-400 to-cyan-500 shadow-sm"></div>
                              <span className="font-medium">Core</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="cardio" className="hover:bg-rose-50/80 rounded-xl m-1 transition-colors">
                            <div className="flex items-center gap-3 py-1">
                              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-rose-400 to-rose-500 shadow-sm"></div>
                              <span className="font-medium">Cardio</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {/* Botón de nuevo ejercicio mejorado */}
                    <Button
                      onClick={() => {
                        setEditingExercise(null);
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
                        // Clear file inputs
                        const videoInput = document.getElementById('video-upload') as HTMLInputElement;
                        const imageInput = document.getElementById('image-upload') as HTMLInputElement;
                        if (videoInput) videoInput.value = "";
                        if (imageInput) imageInput.value = "";
                        setShowExerciseDialog(true);
                      }}
                      className="h-12 sm:h-14 px-6 sm:px-8 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:via-indigo-700 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 active:scale-95 rounded-2xl border-0 font-semibold text-white"
                    >
                      <Plus className="w-5 h-5 mr-2 drop-shadow-sm" />
                      <span className="hidden sm:inline">Nuevo Ejercicio</span>
                      <span className="sm:hidden">Nuevo</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Lista de ejercicios con diseño profesional */}
            <div className="space-y-4 overflow-y-auto flex-1 min-h-0">
              {ejerciciosLoading ? (
                <div className="flex flex-col items-center justify-center py-16 bg-gradient-to-br from-white to-blue-50/30 rounded-2xl border border-blue-100/50">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200"></div>
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent absolute top-0 left-0 animate-pulse"></div>
                  </div>
                  <p className="text-gray-600 mt-4 font-medium">Cargando ejercicios...</p>
                  <p className="text-gray-400 text-sm mt-1">Preparando tu biblioteca personal</p>
                </div>
              ) : filteredEjercicios.length === 0 ? (
                <div className="bg-gradient-to-br from-white via-gray-50 to-blue-50/30 rounded-2xl border border-gray-200/50 shadow-lg">
                  <div className="text-center py-16 px-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                      <Activity className="h-10 w-10 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">
                      {searchTerm || categoryFilter !== "all" 
                        ? "No se encontraron ejercicios" 
                        : "Tu biblioteca está vacía"
                      }
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto leading-relaxed">
                      {searchTerm || categoryFilter !== "all" 
                        ? "Prueba ajustando los filtros de búsqueda para encontrar lo que necesitas"
                        : "Comienza creando tu primer ejercicio y construye una biblioteca personalizada para tus rutinas"
                      }
                    </p>
                    <Button 
                      onClick={() => {
                        setEditingExercise(null);
                        ejercicioForm.reset();
                        setShowExerciseDialog(true);
                      }} 
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-8 py-3 rounded-xl"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Crear Primer Ejercicio
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-6">
                  {filteredEjercicios.map((ejercicio: Exercise, index: number) => (
                    <div
                      key={ejercicio.id}
                      className="group relative bg-white border border-gray-100/60 rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden hover:-translate-y-2 hover:scale-[1.02]"
                      style={{
                        animationDelay: `${index * 100}ms`,
                        animation: 'fadeInUp 0.6s ease-out forwards'
                      }}
                    >
                      {/* Efectos de fondo graduales */}
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-50/0 via-indigo-50/30 to-purple-50/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-400/10 to-indigo-400/5 rounded-full blur-3xl transform translate-x-8 -translate-y-8 group-hover:scale-150 transition-transform duration-700"></div>
                      
                      <div className="relative p-6 sm:p-8">
                        {/* Header del card con avatar y título */}
                        <div className="flex items-start gap-6 mb-6">
                          {/* Avatar profesional con gradiente dinámico */}
                          <div className="relative flex-shrink-0">
                            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl sm:text-3xl shadow-xl group-hover:shadow-2xl transition-all duration-500 transform group-hover:scale-110 group-hover:rotate-6">
                              {getInitial(ejercicio.nombre)}
                            </div>
                            {/* Badge de multimedia con animación */}
                            {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg group-hover:scale-125 transition-transform duration-300">
                                {ejercicio.videoUrl ? (
                                  <Video className="w-4 h-4 text-white" />
                                ) : (
                                  <ImageIcon className="w-4 h-4 text-white" />
                                )}
                              </div>
                            )}
                            {/* Indicador de estado activo */}
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center border-2 border-white shadow-md">
                              <CheckCircle className="w-3 h-3 text-white" />
                            </div>
                          </div>

                          {/* Información principal */}
                          <div className="flex-1 min-w-0">
                            <div className="mb-4">
                              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 group-hover:text-blue-700 transition-colors duration-300 leading-tight">
                                {ejercicio.nombre}
                              </h3>
                              
                              {/* Fecha de creación y estado */}
                              <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>
                                    {ejercicio.createdAt 
                                      ? new Date(ejercicio.createdAt).toLocaleDateString('es-ES', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric'
                                        })
                                      : "Reciente"
                                    }
                                  </span>
                                </div>
                                <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                                <div className="flex items-center gap-1">
                                  <div className={`w-2 h-2 rounded-full ${ejercicio.activo ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                                  <span>{ejercicio.activo ? 'Activo' : 'Inactivo'}</span>
                                </div>
                              </div>

                              {/* Descripción con mejor tipografía */}
                              {ejercicio.descripcion && (
                                <p className="text-gray-600 text-sm sm:text-base leading-relaxed mb-4 line-clamp-2 font-medium">
                                  {ejercicio.descripcion}
                                </p>
                              )}
                            </div>

                            {/* Tags/Badges profesionales */}
                            <div className="flex flex-wrap gap-2 sm:gap-3 mb-6">
                              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-50 to-blue-100 text-blue-800 rounded-2xl text-sm font-semibold border border-blue-200/50 shadow-sm hover:shadow-md transition-shadow duration-200">
                                <div className="w-3 h-3 rounded-full bg-blue-500 shadow-sm"></div>
                                <span className="capitalize">{ejercicio.categoria}</span>
                              </div>
                              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-50 to-purple-100 text-purple-800 rounded-2xl text-sm font-semibold border border-purple-200/50 shadow-sm hover:shadow-md transition-shadow duration-200">
                                <div className="w-3 h-3 rounded-full bg-purple-500 shadow-sm"></div>
                                <span className="capitalize">{ejercicio.tipoEjercicio}</span>
                              </div>
                              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-semibold border shadow-sm hover:shadow-md transition-shadow duration-200 ${
                                ejercicio.nivelDificultad === 'principiante' 
                                  ? 'bg-gradient-to-r from-green-50 to-green-100 text-green-800 border-green-200/50' :
                                ejercicio.nivelDificultad === 'intermedio' 
                                  ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 text-yellow-800 border-yellow-200/50' 
                                  : 'bg-gradient-to-r from-red-50 to-red-100 text-red-800 border-red-200/50'
                              }`}>
                                <div className={`w-3 h-3 rounded-full shadow-sm ${
                                  ejercicio.nivelDificultad === 'principiante' ? 'bg-green-500' :
                                  ejercicio.nivelDificultad === 'intermedio' ? 'bg-yellow-500' : 'bg-red-500'
                                }`}></div>
                                <span className="capitalize">{ejercicio.nivelDificultad}</span>
                              </div>
                            </div>

                            {/* Vista previa de instrucciones */}
                            {ejercicio.instrucciones && (
                              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-4 mb-6 border border-gray-200/50">
                                <div className="flex items-start gap-3">
                                  <div className="w-8 h-8 bg-gradient-to-br from-gray-400 to-gray-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <FileText className="w-4 h-4 text-white" />
                                  </div>
                                  <div className="flex-1">
                                    <h4 className="font-semibold text-gray-900 mb-2 text-sm">Instrucciones</h4>
                                    <p className="text-gray-600 text-sm leading-relaxed line-clamp-3">
                                      {ejercicio.instrucciones}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Botones de acción modernos */}
                            <div className="flex flex-wrap gap-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewExercise(ejercicio)}
                                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 border-2 border-blue-200 hover:border-blue-400 text-blue-700 hover:text-blue-800 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:scale-105 font-semibold"
                              >
                                <Eye className="w-4 h-4" />
                                <span>Ver Detalles</span>
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditExercise(ejercicio)}
                                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 border-2 border-amber-200 hover:border-amber-400 text-amber-700 hover:text-amber-800 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:scale-105 font-semibold"
                              >
                                <Edit className="w-4 h-4" />
                                <span>Editar</span>
                              </Button>
                              
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
                                    deleteEjercicioMutation.mutate(ejercicio.id);
                                  }
                                }}
                                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-red-50 to-red-100 hover:from-red-100 hover:to-red-200 border-2 border-red-200 hover:border-red-400 text-red-700 hover:text-red-800 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:scale-105 font-semibold"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span>Eliminar</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab de Rutinas */}
          <TabsContent value="routines" className="space-y-6">
            {/* Búsqueda y filtros */}
            <div className="space-y-4 bg-white p-4 rounded-xl shadow-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar rutinas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              {/* Chips de objetivos */}
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-2 min-w-max">
                  {[
                    { id: "all", label: "TODOS", color: "bg-gray-500", initial: "T" },
                    { id: "fuerza", label: "FUERZA", color: "bg-blue-500", initial: "F" },
                    { id: "hipertrofia", label: "HIPERTROFIA", color: "bg-purple-500", initial: "H" },
                    { id: "resistencia", label: "RESISTENCIA", color: "bg-green-500", initial: "R" },
                    { id: "perdida_peso", label: "PÉRDIDA PESO", color: "bg-orange-500", initial: "P" },
                    { id: "general", label: "GENERAL", color: "bg-indigo-500", initial: "G" }
                  ].map((objetivo) => {
                    const isSelected = filterObjective === objetivo.id;
                    return (
                      <button
                        key={objetivo.id}
                        onClick={() => setFilterObjective(objetivo.id)}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-full border-2 transition-all duration-200 hover:scale-105 flex-shrink-0 ${
                          isSelected
                            ? `${objetivo.color} border-gray-300 text-white shadow-lg`
                            : "bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        <div
                          className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : `${objetivo.color} text-white`
                          }`}
                        >
                          {objetivo.initial}
                        </div>
                        <span className="text-xs font-bold tracking-wide whitespace-nowrap">
                          {objetivo.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Lista de rutinas */}
            <div className="grid gap-4">
              {rutinasLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="text-gray-600 mt-2">Cargando rutinas...</p>
                </div>
              ) : filteredRutinas.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No hay rutinas</h3>
                    <p className="text-gray-600 mb-4">
                      {searchTerm || filterObjective !== "all" 
                        ? "No se encontraron rutinas con los filtros aplicados"
                        : "Crea tu primera rutina de entrenamiento"
                      }
                    </p>
                    <Button onClick={() => setActiveTab('create')} className="bg-blue-600 hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Crear Rutina
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                filteredRutinas.map((rutina: Routine) => (
                  <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-xl font-bold text-gray-900 mb-2">
                            {rutina.nombre}
                          </CardTitle>
                          <CardDescription className="text-gray-600 mb-3">
                            {rutina.descripcion}
                          </CardDescription>
                          <div className="flex flex-wrap gap-2 mb-3">
                            <Badge className={getObjectiveColor(rutina.objetivo)}>
                              <Target className="w-3 h-3 mr-1" />
                              {rutina.objetivo.charAt(0).toUpperCase() + rutina.objetivo.slice(1)}
                            </Badge>
                            <Badge className={getDifficultyColor(rutina.nivelDificultad)}>
                              <TrendingUp className="w-3 h-3 mr-1" />
                              {rutina.nivelDificultad.charAt(0).toUpperCase() + rutina.nivelDificultad.slice(1)}
                            </Badge>
                            <Badge variant="outline">
                              <Calendar className="w-3 h-3 mr-1" />
                              {rutina.duracionDias} días
                            </Badge>
                            <Badge variant="outline">
                              <Clock className="w-3 h-3 mr-1" />
                              {rutina.tiempoEstimado} min
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {/* Usuarios asignados */}
                      {(() => {
                        const usuariosAsignados = (asignaciones as any[])
                          .filter((a: any) => a.rutinaId === rutina.id && a.activa)
                          .map((a: any) => {
                            const usuario = (usuarios as any[]).find((u: any) => u.id === a.usuarioId);
                            return usuario;
                          })
                          .filter(Boolean);

                        if (usuariosAsignados.length > 0) {
                          return (
                            <div className="mb-4 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                                  <Users className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-sm font-medium text-green-800">
                                  {usuariosAsignados.length} usuario{usuariosAsignados.length !== 1 ? 's' : ''} asignado{usuariosAsignados.length !== 1 ? 's' : ''}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {usuariosAsignados.slice(0, 3).map((usuario: any) => (
                                  <div
                                    key={usuario.id}
                                    className="flex items-center gap-1 bg-white rounded-full px-2 py-1 border border-green-300"
                                    title={`${usuario.nombre} - ${usuario.email}`}
                                  >
                                    <div className="w-5 h-5 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                      {usuario.nombre.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-xs font-medium text-green-700 truncate max-w-20">
                                      {usuario.nombre.split(' ')[0]}
                                    </span>
                                  </div>
                                ))}
                                {usuariosAsignados.length > 3 && (
                                  <div className="flex items-center justify-center w-6 h-6 bg-green-100 rounded-full border border-green-300">
                                    <span className="text-xs font-bold text-green-600">
                                      +{usuariosAsignados.length - 3}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRoutine(rutina);
                            setShowCalendarDialog(true);
                          }}
                        >
                          <Calendar className="w-4 h-4 mr-2" />
                          Ver Calendario
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRoutine(rutina);
                            setShowAssignDialog(true);
                          }}
                        >
                          <Users className="w-4 h-4 mr-2" />
                          Asignar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingRoutine(rutina);
                            rutinaForm.reset({
                              nombre: rutina.nombre,
                              descripcion: rutina.descripcion || "",
                              objetivo: rutina.objetivo as any,
                              nivelDificultad: rutina.nivelDificultad as any,
                              duracionDias: (rutina.duracionDias === 15 || rutina.duracionDias === 30) ? rutina.duracionDias : 15,
                              diasPorSemana: rutina.diasPorSemana,
                              tiempoEstimado: rutina.tiempoEstimado,
                              equipoNecesario: rutina.equipoNecesario || [],
                              notasAdicionales: rutina.notasAdicionales || ""
                            });
                            // Cargar ejercicios existentes de la rutina
                            if (rutina.ejercicios) {
                              setDayExercises(rutina.ejercicios);
                            }
                            // Cargar días de entrenamiento seleccionados
                            if (rutina.ejercicios && rutina.ejercicios.length > 0) {
                              const uniqueDays = Array.from(new Set(rutina.ejercicios.map((e: any) => e.dia)));
                              setSelectedTrainingDays(uniqueDays);
                            }
                            // Switch to create tab for editing
                            setActiveTab('create');
                          }}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (confirm("¿Estás seguro de que quieres eliminar esta rutina?")) {
                              deleteRutinaMutation.mutate(rutina.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Eliminar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Tab de Crear Rutina */}
          <TabsContent value="create" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    {editingRoutine ? "Editar Rutina" : "Crear Nueva Rutina"}
                  </div>
                  {editingRoutine && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingRoutine(null);
                        rutinaForm.reset();
                        setDayExercises([]);
                        setSelectedTrainingDays([]);
                        setSelectedDay(1);
                      }}
                    >
                      Nueva Rutina
                    </Button>
                  )}
                </CardTitle>
                <CardDescription>
                  {editingRoutine 
                    ? "Modifica los detalles y ejercicios de la rutina existente"
                    : "Crea una rutina personalizada de 15 o 30 días con ejercicios asignados por día"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...rutinaForm}>
                  <form onSubmit={rutinaForm.handleSubmit(onSubmitRutina)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona un objetivo" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="fuerza">Fuerza</SelectItem>
                                <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                                <SelectItem value="resistencia">Resistencia</SelectItem>
                                <SelectItem value="perdida_peso">Pérdida de peso</SelectItem>
                                <SelectItem value="general">General</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={rutinaForm.control}
                        name="nivelDificultad"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nivel de dificultad</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona nivel" />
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
                            <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                              <Calendar className="h-4 w-4 text-blue-500" />
                              Duración del Plan
                            </FormLabel>
                            <FormControl>
                              <div className="grid grid-cols-2 gap-3">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    field.onChange(15);
                                    rutinaForm.setValue("duracionDias", 15, { 
                                      shouldValidate: true, 
                                      shouldDirty: true,
                                      shouldTouch: true 
                                    });
                                    rutinaForm.clearErrors("duracionDias");
                                    setTimeout(async () => {
                                      await rutinaForm.trigger("duracionDias");
                                    }, 100);
                                  }}
                                  className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                                    field.value === 15
                                      ? "border-blue-500 bg-blue-50 text-blue-700"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300"
                                  }`}
                                >
                                  <div className="text-center">
                                    <div className="text-2xl font-bold mb-1">15</div>
                                    <div className="text-sm font-medium">días</div>
                                    <div className="text-xs mt-1 opacity-75">2 semanas + 1 día</div>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    field.onChange(30);
                                    rutinaForm.setValue("duracionDias", 30, { 
                                      shouldValidate: true, 
                                      shouldDirty: true,
                                      shouldTouch: true 
                                    });
                                    rutinaForm.clearErrors("duracionDias");
                                    setTimeout(async () => {
                                      await rutinaForm.trigger("duracionDias");
                                    }, 100);
                                  }}
                                  className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                                    field.value === 30
                                      ? "border-blue-500 bg-blue-50 text-blue-700"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300"
                                  }`}
                                >
                                  <div className="text-center">
                                    <div className="text-2xl font-bold mb-1">30</div>
                                    <div className="text-sm font-medium">días</div>
                                    <div className="text-xs mt-1 opacity-75">4 semanas completas</div>
                                  </div>
                                </button>
                              </div>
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
                            <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                              <Calendar className="h-4 w-4 text-green-500" />
                              Días de Entrenamiento
                            </FormLabel>
                            <FormControl>
                              <div className="space-y-3">
                                <div className="grid grid-cols-7 gap-2">
                                  {[
                                    { id: 1, nombre: "Lun", full: "Lunes" },
                                    { id: 2, nombre: "Mar", full: "Martes" },
                                    { id: 3, nombre: "Mié", full: "Miércoles" },
                                    { id: 4, nombre: "Jue", full: "Jueves" },
                                    { id: 5, nombre: "Vie", full: "Viernes" },
                                    { id: 6, nombre: "Sáb", full: "Sábado" },
                                    { id: 7, nombre: "Dom", full: "Domingo" }
                                  ].map((dia) => {
                                    const isSelected = selectedTrainingDays.includes(dia.id);
                                    return (
                                      <button
                                        key={dia.id}
                                        type="button"
                                        onClick={() => toggleTrainingDay(dia.id)}
                                        className={`p-3 rounded-lg border-2 transition-all duration-200 text-center ${
                                          isSelected
                                            ? "border-green-500 bg-green-50 text-green-700"
                                            : "border-gray-200 bg-white text-gray-700 hover:border-green-300"
                                        }`}
                                      >
                                        <div className="text-sm font-bold">{dia.nombre}</div>
                                        <div className="text-xs mt-1 opacity-75">{dia.full}</div>
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {selectedTrainingDays.length > 0 ? (
                                    <span className="font-medium text-green-700">
                                      {selectedTrainingDays.length} días seleccionados
                                    </span>
                                  ) : (
                                    "Selecciona los días de entrenamiento"
                                  )}
                                </div>
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Información sobre la duplicación del plan */}
                      {selectedTrainingDays.length > 0 && rutinaForm.watch("duracionDias") && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                              <Calendar className="w-4 h-4 text-blue-600" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-blue-900 mb-2">
                                Cómo funciona tu plan de {rutinaForm.watch("duracionDias")} días
                              </h4>
                              <div className="text-sm text-blue-800 space-y-1">
                                <p>
                                  • Crea ejercicios para cada día seleccionado ({selectedTrainingDays.map(d => getDayName(d)).join(", ")})
                                </p>
                                <p>
                                  • Tu plan semanal se duplicará automáticamente para completar los {rutinaForm.watch("duracionDias")} días
                                </p>
                                {rutinaForm.watch("duracionDias") === 15 && (
                                  <p className="font-medium">
                                    → Plan de 15 días: 2 semanas completas + 1 día adicional
                                  </p>
                                )}
                                {rutinaForm.watch("duracionDias") === 30 && (
                                  <p className="font-medium">
                                    → Plan de 30 días: 4 semanas completas con repetición del patrón semanal
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <FormField
                        control={rutinaForm.control}
                        name="tiempoEstimado"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tiempo estimado (minutos)</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="15" 
                                max="120" 
                                placeholder="45" 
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
                      control={rutinaForm.control}
                      name="descripcion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Descripción</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe los objetivos y características de esta rutina..." 
                              {...field} 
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
                              placeholder="Notas sobre calentamiento, enfriamiento, consejos..." 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Calendario de ejercicios */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Ejercicios por día
                      </h3>
                      
                      {selectedTrainingDays.length === 0 ? (
                        <div className="text-center py-8 bg-gray-50 rounded-lg">
                          <Calendar className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                          <p className="text-gray-600">Primero selecciona los días de entrenamiento arriba</p>
                        </div>
                      ) : (
                        <>
                          {/* Vista de calendario semanal */}
                          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                            {/* Encabezados de días */}
                            <div className="grid grid-cols-7 bg-gray-50 border-b">
                              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day, index) => (
                                <div key={day} className="p-3 text-center text-sm font-medium text-gray-700 border-r last:border-r-0">
                                  {day}
                                </div>
                              ))}
                            </div>
                            
                            {/* Días del calendario */}
                            <div className="grid grid-cols-7">
                              {[1, 2, 3, 4, 5, 6, 7].map((dayId) => {
                                const dayName = getDayName(dayId);
                                const isTrainingDay = selectedTrainingDays.includes(dayId);
                                const isSelectedDay = selectedDay === dayId;
                                const dayExerciseCount = dayExercises.filter(e => e.dia === dayId).length;
                                const isWeekend = dayId === 6 || dayId === 7;
                                
                                return (
                                  <div
                                    key={dayId}
                                    className={`min-h-[140px] border-r border-b last:border-r-0 p-3 cursor-pointer transition-all duration-200 ${
                                      isTrainingDay 
                                        ? isSelectedDay 
                                          ? "bg-blue-100 border-blue-300" 
                                          : "bg-green-50 hover:bg-green-100" 
                                        : isWeekend 
                                          ? "bg-gray-50" 
                                          : "bg-gray-25 hover:bg-gray-50"
                                    }`}
                                    onClick={() => {
                                      if (isTrainingDay) {
                                        setSelectedDay(dayId);
                                      }
                                    }}
                                  >
                                    <div className="flex flex-col h-full">
                                      {/* Número y nombre del día */}
                                      <div className="flex items-center justify-between mb-2">
                                        <div className={`text-sm font-medium ${
                                          isTrainingDay ? "text-green-700" : "text-gray-500"
                                        }`}>
                                          {dayName}
                                        </div>
                                        {isTrainingDay && (
                                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                                            isSelectedDay ? "bg-blue-600 text-white" : "bg-green-600 text-white"
                                          }`}>
                                            {dayId}
                                          </div>
                                        )}
                                      </div>
                                      
                                      {/* Indicador de ejercicios */}
                                      {isTrainingDay && (
                                        <div className="flex-1 flex flex-col justify-center">
                                          {dayExerciseCount > 0 ? (
                                            <div className="space-y-1">
                                              <div className={`text-xs font-medium ${
                                                isSelectedDay ? "text-blue-700" : "text-green-700"
                                              }`}>
                                                {dayExerciseCount} ejercicio{dayExerciseCount !== 1 ? 's' : ''}
                                              </div>
                                              <div className="space-y-1">
                                                {dayExercises
                                                  .filter(e => e.dia === dayId)
                                                  .slice(0, 2)
                                                  .map((exercise, idx) => (
                                                    <div
                                                      key={idx}
                                                      className={`text-xs p-1 rounded truncate ${
                                                        isSelectedDay 
                                                          ? "bg-blue-200 text-blue-800" 
                                                          : "bg-green-200 text-green-800"
                                                      }`}
                                                    >
                                                      {exercise.ejercicio?.nombre || "Ejercicio"}
                                                    </div>
                                                  ))
                                                }
                                                {dayExerciseCount > 2 && (
                                                  <div className={`text-xs text-center ${
                                                    isSelectedDay ? "text-blue-600" : "text-green-600"
                                                  }`}>
                                                    +{dayExerciseCount - 2} más
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          ) : (
                                            <div className={`text-xs text-center ${
                                              isSelectedDay ? "text-blue-600" : "text-green-600"
                                            }`}>
                                              {isSelectedDay ? "Agregar ejercicios" : "Sin ejercicios"}
                                            </div>
                                          )}
                                        </div>
                                      )}
                                      
                                      {/* Indicador para días no seleccionados */}
                                      {!isTrainingDay && (
                                        <div className="flex-1 flex items-center justify-center">
                                          <div className="text-xs text-gray-400 text-center">
                                            {isWeekend ? "Descanso" : "No seleccionado"}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          
                          {/* Leyenda del calendario */}
                          <div className="flex items-center gap-6 text-sm bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
                              <span className="text-gray-600">Días de entrenamiento</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-blue-100 border border-blue-300 rounded"></div>
                              <span className="text-gray-600">Día seleccionado</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-gray-50 border border-gray-200 rounded"></div>
                              <span className="text-gray-600">Días de descanso</span>
                            </div>
                          </div>

                          {/* Botón para agregar ejercicios al día seleccionado */}
                          {selectedTrainingDays.includes(selectedDay) && (
                            <div className="flex justify-center">
                              <Button
                                type="button"
                                onClick={() => setShowExerciseSelector(true)}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Agregar Ejercicio a {getDayName(selectedDay)}
                              </Button>
                            </div>
                          )}
                        </>
                      )}

                      {/* Lista de ejercicios del día */}
                      {selectedTrainingDays.length > 0 && (
                        <div className="space-y-3">
                          {!selectedTrainingDays.includes(selectedDay) ? (
                            <div className="text-center py-6 bg-yellow-50 rounded-lg border border-yellow-200">
                              <Calendar className="mx-auto h-6 w-6 text-yellow-500 mb-2" />
                              <p className="text-yellow-700 text-sm">Selecciona un día de entrenamiento arriba</p>
                            </div>
                          ) : dayExercises.filter(e => e.dia === selectedDay).length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-lg">
                              <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                              <p className="text-gray-600">No hay ejercicios para {getDayName(selectedDay)}</p>
                              <p className="text-sm text-gray-500 mt-1">Haz clic en "Agregar Ejercicio" para comenzar</p>
                            </div>
                          ) : (
                            dayExercises
                              .filter(e => e.dia === selectedDay)
                              .map((exercise, index) => {
                                const dayExercisesForDay = dayExercises.filter(e => e.dia === selectedDay);
                                const isFirst = index === 0;
                                const isLast = index === dayExercisesForDay.length - 1;
                                
                                return (
                                  <Card key={index} className="p-4 border-l-4 border-l-green-500">
                                    <div className="flex items-center gap-3">
                                      {/* Drag handle y número de orden */}
                                      <div className="flex flex-col items-center gap-1">
                                        <div className="flex items-center justify-center w-6 h-6 bg-gray-100 rounded-full text-xs font-bold text-gray-600">
                                          {index + 1}
                                        </div>
                                        <GripVertical className="w-4 h-4 text-gray-400" />
                                      </div>

                                      {/* Información del ejercicio */}
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="font-medium">{exercise.ejercicio?.nombre}</h4>
                                          <Badge variant="outline" className="text-xs">
                                            {getDayName(selectedDay)}
                                          </Badge>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                          {exercise.series} series x {exercise.repeticiones} repeticiones
                                          {exercise.peso && ` • ${exercise.peso} kg`}
                                          {exercise.descanso && ` • ${exercise.descanso}s descanso`}
                                        </p>
                                        {exercise.notas && (
                                          <p className="text-xs text-gray-500 mt-1 italic">{exercise.notas}</p>
                                        )}
                                      </div>

                                      {/* Botones de reordenamiento */}
                                      <div className="flex flex-col gap-1">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => moveExerciseUp(index)}
                                          disabled={isFirst}
                                          className="h-8 w-8 p-0"
                                        >
                                          <ChevronUp className="w-4 h-4" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={() => moveExerciseDown(index)}
                                          disabled={isLast}
                                          className="h-8 w-8 p-0"
                                        >
                                          <ChevronDown className="w-4 h-4" />
                                        </Button>
                                      </div>

                                      {/* Botón eliminar */}
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => removeExerciseFromDay(index)}
                                        className="text-red-600 hover:text-red-700 hover:border-red-300 h-8 w-8 p-0"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  </Card>
                                );
                              })
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                      <Button
                        type="submit"
                        disabled={createRutinaMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                      >
                        {createRutinaMutation.isPending ? (
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Creando...
                          </div>
                        ) : (
                          <>
                            <Plus className="w-4 h-4 mr-2" />
                            Crear Rutina
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          rutinaForm.reset();
                          setDayExercises([]);
                          setSelectedTrainingDays([]);
                          setSelectedDay(1);
                        }}
                      >
                        Limpiar
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>


        </Tabs>

        {/* Dialog para crear/editar ejercicio */}
        <Dialog open={showExerciseDialog} onOpenChange={setShowExerciseDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingExercise ? "Editar Ejercicio" : "Crear Nuevo Ejercicio"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...ejercicioForm}>
              <form onSubmit={ejercicioForm.handleSubmit(onSubmitEjercicio)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={ejercicioForm.control}
                    name="nombre"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nombre del ejercicio</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Press de Banca" {...field} />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona categoría" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="pecho">Pecho</SelectItem>
                            <SelectItem value="espalda">Espalda</SelectItem>
                            <SelectItem value="hombros">Hombros</SelectItem>
                            <SelectItem value="biceps">Bíceps</SelectItem>
                            <SelectItem value="triceps">Tríceps</SelectItem>
                            <SelectItem value="cuadriceps">Cuádriceps</SelectItem>
                            <SelectItem value="isquiotibiales">Isquiotibiales</SelectItem>
                            <SelectItem value="gluteos">Glúteos</SelectItem>
                            <SelectItem value="pantorrillas">Pantorrillas</SelectItem>
                            <SelectItem value="abdomen">Abdomen</SelectItem>
                            <SelectItem value="core">Core</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={ejercicioForm.control}
                    name="tipoEjercicio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tipo de ejercicio</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona tipo" />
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona nivel" />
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
                  name="descripcion"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Breve descripción del ejercicio..." 
                          {...field} 
                        />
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
                      <FormLabel>Instrucciones de ejecución</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe paso a paso cómo realizar el ejercicio..." 
                          rows={4}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Media Upload Section */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    Multimedia (opcional)
                  </Label>
                  
                  {/* Vista previa de archivo actual */}
                  {(editingExercise?.videoUrl || editingExercise?.imagenUrl) && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          {editingExercise?.videoUrl ? <Video className="w-4 h-4 text-blue-600" /> : <ImageIcon className="w-4 h-4 text-blue-600" />}
                        </div>
                        <div>
                          <h4 className="font-medium text-blue-900">
                            {editingExercise?.videoUrl ? "Video actual" : "Imagen actual"}
                          </h4>
                          <p className="text-sm text-blue-700">
                            Este ejercicio ya tiene {editingExercise?.videoUrl ? "un video" : "una imagen"} asignado
                          </p>
                        </div>
                      </div>
                      {editingExercise?.videoUrl && (
                        <video 
                          src={editingExercise.videoUrl} 
                          controls 
                          className="w-full max-w-sm rounded-lg"
                          style={{ maxHeight: '200px' }}
                        />
                      )}
                      {editingExercise?.imagenUrl && (
                        <img 
                          src={editingExercise.imagenUrl} 
                          alt="Vista previa" 
                          className="w-full max-w-sm rounded-lg"
                          style={{ maxHeight: '200px', objectFit: 'cover' }}
                        />
                      )}
                    </div>
                  )}

                  {/* Selector de tipo de archivo */}
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <div className="text-sm text-gray-700 mb-3">
                      <strong>Subir nuevo archivo:</strong> Selecciona solo una imagen o un video
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Upload de Video */}
                      <div className="space-y-2">
                        <Label htmlFor="video-upload" className="text-sm flex items-center gap-2">
                          <Video className="w-4 h-4" />
                          Video demostrativo
                        </Label>
                        <Input
                          id="video-upload"
                          type="file"
                          accept="video/mp4,video/mov,video/avi,video/webm"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              // Validar tamaño de archivo (máximo 50MB)
                              if (file.size > 50 * 1024 * 1024) {
                                toast({
                                  title: "Error",
                                  description: "El video no puede superar los 50MB",
                                  variant: "destructive"
                                });
                                e.target.value = "";
                                return;
                              }

                              // Validar duración del video
                              const video = document.createElement('video');
                              video.preload = 'metadata';
                              video.onloadedmetadata = () => {
                                window.URL.revokeObjectURL(video.src);
                                if (video.duration > 45) {
                                  toast({
                                    title: "Error",
                                    description: "El video no puede superar los 45 segundos",
                                    variant: "destructive"
                                  });
                                  e.target.value = "";
                                  return;
                                } else {
                                  console.log("Video válido, configurando en formulario:", file);
                                  console.log("Duración del video:", video.duration);
                                  ejercicioForm.setValue('mediaFile', file);
                                  ejercicioForm.setValue('mediaType', 'video');
                                  ejercicioForm.setValue('videoDuration', video.duration);
                                  
                                  // Limpiar el input de imagen
                                  const imageInput = document.getElementById('image-upload') as HTMLInputElement;
                                  if (imageInput) imageInput.value = "";
                                  
                                  console.log("Valores del formulario después de seleccionar video:", {
                                    mediaFile: ejercicioForm.getValues('mediaFile'),
                                    mediaType: ejercicioForm.getValues('mediaType'),
                                    videoDuration: ejercicioForm.getValues('videoDuration')
                                  });
                                  
                                  toast({
                                    title: "Video seleccionado",
                                    description: `Video de ${Math.round(video.duration)}s listo para subir`
                                  });
                                }
                              };
                              video.src = URL.createObjectURL(file);
                            }
                          }}
                          className="cursor-pointer"
                        />
                        <div className="text-xs text-gray-500">
                          Máximo 45 segundos, 50MB. Formatos: MP4, MOV, AVI, WebM
                        </div>
                      </div>

                      {/* Upload de Imagen */}
                      <div className="space-y-2">
                        <Label htmlFor="image-upload" className="text-sm flex items-center gap-2">
                          <ImageIcon className="w-4 h-4" />
                          Imagen de referencia
                        </Label>
                        <Input
                          id="image-upload"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              // Validar tamaño de archivo (máximo 10MB)
                              if (file.size > 10 * 1024 * 1024) {
                                toast({
                                  title: "Error",
                                  description: "La imagen no puede superar los 10MB",
                                  variant: "destructive"
                                });
                                e.target.value = "";
                                return;
                              }

                              console.log("Archivo de imagen seleccionado:", file);
                              ejercicioForm.setValue('mediaFile', file);
                              ejercicioForm.setValue('mediaType', 'image');
                              
                              // Limpiar el input de video
                              const videoInput = document.getElementById('video-upload') as HTMLInputElement;
                              if (videoInput) videoInput.value = "";
                              
                              console.log("Valores del formulario después de seleccionar imagen:", {
                                mediaFile: ejercicioForm.getValues('mediaFile'),
                                mediaType: ejercicioForm.getValues('mediaType')
                              });
                              
                              toast({
                                title: "Imagen seleccionada",
                                description: "Imagen lista para subir"
                              });
                            }
                          }}
                          className="cursor-pointer"
                        />
                        <div className="text-xs text-gray-500">
                          Máximo 10MB. Formatos: JPG, PNG, WebP
                        </div>
                      </div>
                    </div>

                    {/* Vista previa del archivo seleccionado */}
                    {ejercicioForm.watch('mediaFile') && (
                      <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2 text-green-700">
                          {ejercicioForm.watch('mediaType') === 'video' ? <Video className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                          <span className="text-sm font-medium">
                            {ejercicioForm.watch('mediaType') === 'video' ? 'Video' : 'Imagen'} seleccionado:
                          </span>
                          <span className="text-sm">
                            {ejercicioForm.watch('mediaFile')?.name}
                          </span>
                        </div>
                        {ejercicioForm.watch('videoDuration') && (
                          <div className="text-xs text-green-600 mt-1">
                            Duración: {Math.round(ejercicioForm.watch('videoDuration') || 0)} segundos
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    type="submit"
                    disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    {(createEjercicioMutation.isPending || updateEjercicioMutation.isPending) ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        {editingExercise ? "Actualizando..." : "Creando..."}
                      </div>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        {editingExercise ? "Actualizar Ejercicio" : "Crear Ejercicio"}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowExerciseDialog(false);
                      setEditingExercise(null);
                      ejercicioForm.reset();
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Dialog para vista detallada del ejercicio con diseño profesional */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col rounded-3xl border-0 shadow-2xl bg-gradient-to-br from-white via-blue-50/30 to-indigo-50/20">
            {/* Header con gradiente profesional */}
            <div className="flex-shrink-0 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 text-white p-6 sm:p-8 relative overflow-hidden">
              {/* Efectos de fondo del header */}
              <div className="absolute inset-0">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/15 to-transparent rounded-full blur-3xl transform translate-x-8 -translate-y-8"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-cyan-400/20 to-transparent rounded-full blur-2xl transform -translate-x-4 translate-y-4"></div>
              </div>

              <div className="relative z-10">
                <div className="flex items-start gap-6 mb-6">
                  {/* Avatar con diseño profesional */}
                  <div className="relative flex-shrink-0">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl sm:text-3xl shadow-2xl border border-white/20">
                      {selectedExercise ? getInitial(selectedExercise.nombre) : "?"}
                    </div>
                    {/* Badge de multimedia */}
                    {(selectedExercise?.videoUrl || selectedExercise?.imagenUrl) && (
                      <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full flex items-center justify-center shadow-lg border-2 border-white/30">
                        {selectedExercise?.videoUrl ? (
                          <Video className="w-4 h-4 text-white" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-white" />
                        )}
                      </div>
                    )}
                    {/* Indicador de estado */}
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center border-2 border-white shadow-md">
                      <CheckCircle className="w-3 h-3 text-white" />
                    </div>
                  </div>

                  {/* Información del header */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <DialogTitle className="text-2xl sm:text-3xl font-bold text-white mb-3 leading-tight">
                          {selectedExercise?.nombre}
                        </DialogTitle>
                        
                        {/* Información secundaria */}
                        <div className="flex items-center gap-4 text-white/80 text-sm mb-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>
                              {selectedExercise?.createdAt 
                                ? new Date(selectedExercise.createdAt).toLocaleDateString('es-ES', {
                                    day: 'numeric',
                                    month: 'long',
                                    year: 'numeric'
                                  })
                                : "Ejercicio reciente"
                              }
                            </span>
                          </div>
                          <div className="w-1 h-1 bg-white/40 rounded-full"></div>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${selectedExercise?.activo ? 'bg-green-400' : 'bg-gray-400'}`}></div>
                            <span>{selectedExercise?.activo ? 'Activo' : 'Inactivo'}</span>
                          </div>
                        </div>

                        {/* Tags profesionales */}
                        <div className="flex flex-wrap gap-3">
                          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-2xl text-sm font-semibold border border-white/30 shadow-lg">
                            <div className="w-3 h-3 rounded-full bg-blue-400 shadow-sm"></div>
                            <span className="capitalize">{selectedExercise?.categoria}</span>
                          </div>
                          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-2xl text-sm font-semibold border border-white/30 shadow-lg">
                            <div className="w-3 h-3 rounded-full bg-purple-400 shadow-sm"></div>
                            <span className="capitalize">{selectedExercise?.tipoEjercicio}</span>
                          </div>
                          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-2xl text-sm font-semibold border border-white/30 shadow-lg">
                            <div className={`w-3 h-3 rounded-full shadow-sm ${
                              selectedExercise?.nivelDificultad === 'principiante' ? 'bg-green-400' :
                              selectedExercise?.nivelDificultad === 'intermedio' ? 'bg-yellow-400' : 'bg-red-400'
                            }`}></div>
                            <span className="capitalize">{selectedExercise?.nivelDificultad}</span>
                          </div>
                        </div>
                      </div>
                      
                      {/* Botón de cerrar */}
                      <button
                        onClick={() => setShowDetailModal(false)}
                        className="w-10 h-10 bg-white/15 hover:bg-white/25 backdrop-blur-sm rounded-2xl flex items-center justify-center transition-all duration-300 border border-white/20 hover:scale-105"
                      >
                        <X className="w-5 h-5 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contenido scrolleable */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6 sm:p-8 space-y-8">
                {/* Sección de multimedia */}
                {(selectedExercise?.videoUrl || selectedExercise?.imagenUrl) && (
                  <div className="bg-gradient-to-br from-white to-gray-50/50 rounded-3xl p-6 sm:p-8 border border-gray-100/60 shadow-lg">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <Camera className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Material Visual</h3>
                        <p className="text-gray-600 text-sm">Contenido multimedia demostrativo</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {selectedExercise?.videoUrl && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <Video className="w-4 h-4 text-emerald-600" />
                            <span>Video demostrativo</span>
                          </div>
                          <video 
                            controls 
                            className="w-full rounded-2xl shadow-lg border border-gray-200"
                            src={selectedExercise.videoUrl}
                          >
                            Tu navegador no soporta video.
                          </video>
                        </div>
                      )}
                      
                      {selectedExercise?.imagenUrl && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <ImageIcon className="w-4 h-4 text-emerald-600" />
                            <span>Imagen de referencia</span>
                          </div>
                          <img 
                            src={selectedExercise.imagenUrl} 
                            alt={selectedExercise.nombre}
                            className="w-full rounded-2xl shadow-lg border border-gray-200"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Descripción */}
                {selectedExercise?.descripcion && (
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-3xl p-6 sm:p-8 border border-blue-100/60 shadow-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <Info className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Descripción</h3>
                        <p className="text-gray-600 text-sm">Información general del ejercicio</p>
                      </div>
                    </div>
                    <p className="text-gray-700 leading-relaxed text-base font-medium">
                      {selectedExercise.descripcion}
                    </p>
                  </div>
                )}

                {/* Instrucciones */}
                {selectedExercise?.instrucciones && (
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50/50 rounded-3xl p-6 sm:p-8 border border-purple-100/60 shadow-lg">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Instrucciones de Ejecución</h3>
                        <p className="text-gray-600 text-sm">Guía paso a paso para realizar el ejercicio</p>
                      </div>
                    </div>
                    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-purple-200/50 shadow-sm">
                      <p className="text-gray-700 leading-relaxed text-base font-medium whitespace-pre-line">
                        {selectedExercise.instrucciones}
                      </p>
                    </div>
                  </div>
                )}

                {/* Información adicional */}
                <div className="bg-gradient-to-br from-amber-50 to-orange-50/50 rounded-3xl p-6 sm:p-8 border border-amber-100/60 shadow-lg">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <BarChart className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">Información del Ejercicio</h3>
                      <p className="text-gray-600 text-sm">Detalles técnicos y metadatos</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/50 shadow-sm">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center">
                          <Target className="w-4 h-4 text-white" />
                        </div>
                        <h4 className="font-semibold text-gray-900">Categoría</h4>
                      </div>
                      <p className="text-gray-700 capitalize font-medium">{selectedExercise?.categoria}</p>
                    </div>
                    
                    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/50 shadow-sm">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-purple-600 rounded-lg flex items-center justify-center">
                          <Activity className="w-4 h-4 text-white" />
                        </div>
                        <h4 className="font-semibold text-gray-900">Tipo</h4>
                      </div>
                      <p className="text-gray-700 capitalize font-medium">{selectedExercise?.tipoEjercicio}</p>
                    </div>
                    
                    <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-amber-200/50 shadow-sm">
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          selectedExercise?.nivelDificultad === 'principiante' 
                            ? 'bg-gradient-to-br from-green-400 to-green-600' :
                          selectedExercise?.nivelDificultad === 'intermedio' 
                            ? 'bg-gradient-to-br from-yellow-400 to-yellow-600' 
                            : 'bg-gradient-to-br from-red-400 to-red-600'
                        }`}>
                          <TrendingUp className="w-4 h-4 text-white" />
                        </div>
                        <h4 className="font-semibold text-gray-900">Dificultad</h4>
                      </div>
                      <p className="text-gray-700 capitalize font-medium">{selectedExercise?.nivelDificultad}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para selector de ejercicios */}
        <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Seleccionar Ejercicio</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar ejercicios..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="grid gap-3 max-h-96 overflow-y-auto">
                {ejerciciosLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="text-gray-600 mt-2">Cargando ejercicios...</p>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="text-center py-8">
                    <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-600">No hay ejercicios disponibles</p>
                  </div>
                ) : (
                  filteredEjercicios.map((ejercicio: Exercise) => (
                    <Card
                      key={ejercicio.id}
                      className="p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => addExerciseToDay(ejercicio)}
                    >
                      <div className="flex items-center gap-4">
                        {/* Avatar del ejercicio */}
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                          {ejercicio.nombre.charAt(0).toUpperCase()}
                        </div>

                        {/* Información del ejercicio */}
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-semibold text-gray-900 leading-tight">
                              {ejercicio.nombre}
                            </h3>
                            {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                              <div className="flex items-center gap-1 text-blue-600">
                                {ejercicio.videoUrl && <Video className="w-4 h-4" />}
                                {ejercicio.imagenUrl && <ImageIcon className="w-4 h-4" />}
                              </div>
                            )}
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.categoria}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {ejercicio.tipoEjercicio}
                            </Badge>
                            <Badge className={getDifficultyColor(ejercicio.nivelDificultad)}>
                              {ejercicio.nivelDificultad}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para calendario de rutina */}
        <Dialog open={showCalendarDialog} onOpenChange={setShowCalendarDialog}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Vista Semanal: {selectedRoutine?.nombre}</DialogTitle>
            </DialogHeader>
            
            {selectedRoutine && <RoutineCalendarView selectedRoutine={selectedRoutine} />}
          </DialogContent>
        </Dialog>

        {/* Dialog profesional para asignación de rutinas */}
        <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-4xl sm:h-auto sm:max-h-[95vh] overflow-hidden p-0 gap-0 border-0 shadow-2xl rounded-none sm:rounded-2xl m-0" hideCloseButton={true}>
            <ProfessionalRoutineAssignmentModal 
              selectedRoutine={selectedRoutine}
              usuarios={(usuarios as any[]) || []}
              asignaciones={(asignaciones as any[]) || []}
              selectedUsers={selectedUsers}
              setSelectedUsers={setSelectedUsers}
              onClose={() => {
                setShowAssignDialog(false);
                setSelectedUsers([]);
                setSelectedRoutine(null);
              }}
              onAssign={async (userIds) => {
                if (!selectedRoutine) return;
                
                await assignRutinaMutation.mutateAsync({
                  rutinaId: selectedRoutine.id,
                  usuarioIds: userIds
                });
              }}
              onUnassign={async (userIds) => {
                await unassignRutinaMutation.mutateAsync(userIds);
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Dialog para crear nueva asignación */}
        <Dialog open={showAssignmentDialog} onOpenChange={setShowAssignmentDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nueva Asignación de Rutina</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Seleccionar rutina */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">1. Selecciona una rutina</h3>
                <div className="grid gap-3 max-h-64 overflow-y-auto">
                  {rutinasLoading ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                      <p className="text-gray-600 mt-2">Cargando rutinas...</p>
                    </div>
                  ) : (rutinas as Routine[]).length === 0 ? (
                    <div className="text-center py-8">
                      <Dumbbell className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <p className="text-gray-600">No hay rutinas disponibles</p>
                    </div>
                  ) : (
                    (rutinas as Routine[]).map((rutina: Routine) => (
                      <Card
                        key={rutina.id}
                        className={`p-4 cursor-pointer transition-all ${
                          selectedRoutine?.id === rutina.id 
                            ? 'ring-2 ring-blue-500 bg-blue-50' 
                            : 'hover:shadow-md'
                        }`}
                        onClick={() => setSelectedRoutine(rutina)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                            {rutina.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{rutina.nombre}</h4>
                            <p className="text-sm text-gray-600">{rutina.descripcion}</p>
                            <div className="flex gap-2 mt-2">
                              <Badge className={getObjectiveColor(rutina.objetivo)}>
                                {rutina.objetivo}
                              </Badge>
                              <Badge className={getDifficultyColor(rutina.nivelDificultad)}>
                                {rutina.nivelDificultad}
                              </Badge>
                              <Badge variant="outline">
                                {rutina.duracionDias} días
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>

              {/* Seleccionar usuarios */}
              {selectedRoutine && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">2. Selecciona usuarios</h3>
                  <div className="grid gap-3 max-h-64 overflow-y-auto">
                    {usuariosLoading ? (
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
                        <p className="text-gray-600 mt-2">Cargando usuarios...</p>
                      </div>
                    ) : (usuarios as any[]).filter((u: any) => u.rol === "usuario").length === 0 ? (
                      <div className="text-center py-8">
                        <User className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                        <p className="text-gray-600">No hay usuarios disponibles</p>
                      </div>
                    ) : (
                      (usuarios as any[])
                        .filter((u: any) => u.rol === "usuario")
                        .map((usuario: any) => (
                          <Card key={usuario.id} className="p-4">
                            <div className="flex items-center gap-4">
                              <Checkbox
                                checked={selectedUsers.includes(usuario.id)}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedUsers([...selectedUsers, usuario.id]);
                                  } else {
                                    setSelectedUsers(selectedUsers.filter(id => id !== usuario.id));
                                  }
                                }}
                              />
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-bold">
                                {usuario.nombre.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <h4 className="font-medium">{usuario.nombre}</h4>
                                <p className="text-sm text-gray-600">{usuario.email}</p>
                              </div>
                            </div>
                          </Card>
                        ))
                    )}
                  </div>
                </div>
              )}

              {/* Botones de acción */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  onClick={() => {
                    if (selectedRoutine && selectedUsers.length > 0) {
                      assignRutinaMutation.mutate({
                        rutinaId: selectedRoutine.id,
                        usuarioIds: selectedUsers
                      });
                    }
                  }}
                  disabled={!selectedRoutine || selectedUsers.length === 0 || assignRutinaMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
                >
                  {assignRutinaMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Asignando...
                    </div>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Asignar rutina a {selectedUsers.length} usuarios
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowAssignmentDialog(false);
                    setSelectedUsers([]);
                    setSelectedRoutine(null);
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para configurar ejercicio */}
        <Dialog open={showExerciseConfigDialog} onOpenChange={setShowExerciseConfigDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Configurar Ejercicio</DialogTitle>
              <p className="text-sm text-gray-600">
                {selectedExerciseForConfig?.nombre}
              </p>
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
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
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
                          <Input
                            placeholder="12 o 8-12"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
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
                        <FormLabel>Peso (kg)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="60 o peso corporal"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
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
                            min="15"
                            max="300"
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
                  control={exerciseConfigForm.control}
                  name="notas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notas (opcional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Consejos específicos para este ejercicio..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar ejercicio
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowExerciseConfigDialog(false);
                      setSelectedExerciseForConfig(null);
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}