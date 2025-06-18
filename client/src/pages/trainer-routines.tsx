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
import { ExerciseModal } from "@/components/ExerciseModal";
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
  Check,
  BarChart,
  Eye,
  X,
  MoreVertical,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Settings,
  BarChart3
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
  objetivo: z.enum(["fuerza", "hipertrofia", "tonificacion", "resistencia", "perdida_peso", "general"]),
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

// Componente para la vista semanal de rutinas
function RoutineWeeklyView({ selectedRoutine }: { selectedRoutine: any }) {
  const diasSemana = [
    { id: 1, nombre: "Lunes", abrev: "L" },
    { id: 2, nombre: "Martes", abrev: "M" },
    { id: 3, nombre: "Miércoles", abrev: "X" },
    { id: 4, nombre: "Jueves", abrev: "J" },
    { id: 5, nombre: "Viernes", abrev: "V" },
    { id: 6, nombre: "Sábado", abrev: "S" },
    { id: 7, nombre: "Domingo", abrev: "D" }
  ];

  const getTrainingDays = () => {
    if (!selectedRoutine.diasPorSemana) return [];
    const days = [];
    const totalDays = selectedRoutine.diasPorSemana;
    
    // Distribuir días de entrenamiento de manera equilibrada
    const interval = Math.floor(7 / totalDays);
    for (let i = 0; i < totalDays; i++) {
      days.push((i * interval + 1) % 7 || 7);
    }
    return days.sort((a, b) => a - b);
  };

  const trainingDays = getTrainingDays();

  const getExercisesForDay = (dayId: number) => {
    if (!selectedRoutine.ejercicios) return [];
    return selectedRoutine.ejercicios.filter((ex: any) => ex.dia === dayId);
  };

  return (
    <div className="space-y-6">
      {/* Resumen de la rutina */}
      <div className="bg-gradient-to-r from-purple-50 to-teal-50 rounded-xl p-4 border border-purple-200">
        <h3 className="font-bold text-purple-900 mb-3 flex items-center gap-2">
          <Dumbbell className="h-5 w-5" />
          Resumen de la Rutina
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-purple-600">{selectedRoutine.duracionDias}</div>
            <div className="text-purple-700 text-xs font-medium">días totales</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-teal-600">{selectedRoutine.diasPorSemana}</div>
            <div className="text-teal-700 text-xs font-medium">días/semana</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-orange-600">{selectedRoutine.ejercicios?.length || 0}</div>
            <div className="text-orange-700 text-xs font-medium">ejercicios</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">{selectedRoutine.tiempoEstimado}</div>
            <div className="text-green-700 text-xs font-medium">min/sesión</div>
          </div>
        </div>
      </div>

      {/* Calendario semanal */}
      <div className="space-y-4">
        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-purple-500" />
          Planificación Semanal
        </h4>
        
        <div className="grid grid-cols-7 gap-2">
          {diasSemana.map((dia) => {
            const isTrainingDay = trainingDays.includes(dia.id);
            const dayExercises = getExercisesForDay(dia.id);
            
            return (
              <div
                key={dia.id}
                className={`p-3 rounded-lg border text-center ${
                  isTrainingDay 
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-300' 
                    : 'bg-gray-50 border-gray-200'
                }`}
              >
                <div className={`font-bold text-sm mb-1 ${
                  isTrainingDay ? 'text-green-700' : 'text-gray-500'
                }`}>
                  {dia.abrev}
                </div>
                <div className="text-xs text-gray-600 mb-2">
                  {dia.nombre.slice(0, 3)}
                </div>
                {isTrainingDay ? (
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-green-800">
                      {dayExercises.length} ejercicios
                    </div>
                    <div className="w-full h-2 bg-green-200 rounded-full">
                      <div className="h-full bg-green-500 rounded-full" style={{
                        width: `${Math.min(100, (dayExercises.length / 5) * 100)}%`
                      }} />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-400">Descanso</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lista de ejercicios por día */}
      <div className="space-y-4">
        <h4 className="font-semibold text-gray-900 flex items-center gap-2">
          <Activity className="h-5 w-5 text-purple-500" />
          Ejercicios por Día
        </h4>
        
        {trainingDays.map((dayId) => {
          const dia = diasSemana.find(d => d.id === dayId);
          const dayExercises = getExercisesForDay(dayId);
          
          return (
            <div key={dayId} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 p-4">
                <h5 className="font-bold text-green-900 flex items-center gap-2">
                  <span className="w-6 h-6 bg-green-500 rounded-full text-white text-xs flex items-center justify-center">
                    {dayId}
                  </span>
                  {dia?.nombre}
                  <span className="text-green-700 text-sm font-normal">
                    ({dayExercises.length} ejercicios)
                  </span>
                </h5>
              </div>
              
              {dayExercises.length > 0 ? (
                <div className="p-4 space-y-3">
                  {dayExercises.map((exercise: any, index: number) => (
                    <div key={index} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                      <div className="w-8 h-8 bg-purple-500 rounded-full text-white text-sm font-bold flex items-center justify-center">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{exercise.ejercicio?.nombre}</div>
                        <div className="text-sm text-gray-600">
                          {exercise.series} series × {exercise.repeticiones} reps
                          {exercise.peso && ` • ${exercise.peso}kg`}
                          {exercise.descanso && ` • ${exercise.descanso}s descanso`}
                        </div>
                        {exercise.notas && (
                          <div className="text-xs text-gray-500 italic mt-1">{exercise.notas}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 text-center text-gray-500">
                  No hay ejercicios programados para este día
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Componente para la vista de calendario de rutinas
function RoutineCalendarView({ selectedRoutine }: { selectedRoutine: any }) {
  const getDaysInMonth = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay() === 0 ? 7 : firstDay.getDay();
    
    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth();
  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  const getTrainingDays = () => {
    if (!selectedRoutine.diasPorSemana) return [];
    const days = [];
    const totalDays = selectedRoutine.diasPorSemana;
    const interval = Math.floor(7 / totalDays);
    for (let i = 0; i < totalDays; i++) {
      days.push((i * interval + 1) % 7 || 7);
    }
    return days.sort((a, b) => a - b);
  };

  const trainingDays = getTrainingDays();

  const isTrainingDay = (date: number) => {
    const dayOfWeek = new Date(year, month, date).getDay();
    const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
    return trainingDays.includes(adjustedDay);
  };

  return (
    <div className="space-y-6">
      {/* Header del calendario */}
      <div className="text-center">
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          {monthNames[month]} {year}
        </h3>
        <p className="text-gray-600 text-sm">
          Vista calendario de la rutina - {selectedRoutine.diasPorSemana} días por semana
        </p>
      </div>

      {/* Calendario */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Días de la semana */}
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day) => (
            <div key={day} className="p-3 text-center text-xs font-bold text-gray-600">
              {day}
            </div>
          ))}
        </div>

        {/* Días del mes */}
        <div className="grid grid-cols-7">
          {/* Espacios vacíos antes del primer día */}
          {Array.from({ length: startingDayOfWeek - 1 }).map((_, index) => (
            <div key={`empty-${index}`} className="aspect-square p-2 border-b border-r border-gray-100" />
          ))}
          
          {/* Días del mes */}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const date = index + 1;
            const isTraining = isTrainingDay(date);
            const isToday = new Date().getDate() === date && 
                           new Date().getMonth() === month && 
                           new Date().getFullYear() === year;
            
            return (
              <div
                key={date}
                className={`aspect-square p-2 border-b border-r border-gray-100 flex flex-col ${
                  isTraining 
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50' 
                    : 'bg-white hover:bg-gray-50'
                } ${isToday ? 'ring-2 ring-blue-500' : ''}`}
              >
                <div className={`text-sm font-medium mb-1 ${
                  isToday 
                    ? 'text-blue-600' 
                    : isTraining 
                      ? 'text-green-700' 
                      : 'text-gray-700'
                }`}>
                  {date}
                </div>
                {isTraining && (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <Dumbbell className="w-3 h-3 text-white" />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-4 text-sm bg-gray-50 p-4 rounded-xl">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300 rounded"></div>
          <span className="text-gray-700 font-medium">Días de entrenamiento</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white border-2 border-blue-500 rounded"></div>
          <span className="text-gray-700 font-medium">Hoy</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white border-2 border-gray-200 rounded"></div>
          <span className="text-gray-700 font-medium">Días de descanso</span>
        </div>
      </div>
    </div>
  );
}

// Componente para la vista detallada de rutinas
function RoutineDetailedView({ selectedRoutine }: { selectedRoutine: any }) {
  return (
    <div className="space-y-6">
      {/* Información general */}
      <div className="bg-gradient-to-r from-purple-50 to-teal-50 rounded-xl p-6 border border-purple-200">
        <h3 className="font-bold text-purple-900 mb-4 flex items-center gap-2">
          <Info className="h-5 w-5" />
          Información Detallada
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Objetivo</label>
              <div className="text-lg font-semibold text-purple-700 capitalize">
                {selectedRoutine.objetivo}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Nivel de Dificultad</label>
              <div className="text-lg font-semibold text-teal-700 capitalize">
                {selectedRoutine.nivelDificultad}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Duración Total</label>
              <div className="text-lg font-semibold text-orange-700">
                {selectedRoutine.duracionDias} días
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Días por Semana</label>
              <div className="text-lg font-semibold text-green-700">
                {selectedRoutine.diasPorSemana} días
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tiempo Estimado</label>
              <div className="text-lg font-semibold text-blue-700">
                {selectedRoutine.tiempoEstimado} minutos
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Total de Ejercicios</label>
              <div className="text-lg font-semibold text-red-700">
                {selectedRoutine.ejercicios?.length || 0} ejercicios
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Equipo necesario */}
      {selectedRoutine.equipoNecesario && selectedRoutine.equipoNecesario.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5 text-gray-600" />
            Equipo Necesario
          </h4>
          <div className="flex flex-wrap gap-2">
            {selectedRoutine.equipoNecesario.map((equipo: string, index: number) => (
              <span
                key={index}
                className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
              >
                {equipo}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Notas adicionales */}
      {selectedRoutine.notasAdicionales && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-gray-600" />
            Notas Adicionales
          </h4>
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans leading-relaxed">
              {selectedRoutine.notasAdicionales}
            </pre>
          </div>
        </div>
      )}

      {/* Estadísticas de ejercicios */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-gray-600" />
          Estadísticas de Ejercicios
        </h4>
        
        {selectedRoutine.ejercicios && selectedRoutine.ejercicios.length > 0 ? (
          <div className="space-y-4">
            {/* Gráfico de ejercicios por día */}
            <div className="grid grid-cols-7 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((dayId) => {
                const dayExercises = selectedRoutine.ejercicios.filter((ex: any) => ex.dia === dayId);
                const dayNames = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
                
                return (
                  <div key={dayId} className="text-center">
                    <div className="text-xs font-medium text-gray-600 mb-2">
                      {dayNames[dayId - 1]}
                    </div>
                    <div className="h-20 bg-gray-100 rounded flex items-end justify-center p-1">
                      {dayExercises.length > 0 && (
                        <div
                          className="bg-purple-500 rounded w-full transition-all duration-300"
                          style={{
                            height: `${Math.max(20, (dayExercises.length / 5) * 100)}%`
                          }}
                        />
                      )}
                    </div>
                    <div className="text-xs font-bold text-gray-700 mt-1">
                      {dayExercises.length}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Resumen de series y repeticiones */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {selectedRoutine.ejercicios.reduce((sum: number, ex: any) => sum + (ex.series || 0), 0)}
                </div>
                <div className="text-sm text-gray-600">Series totales</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-teal-600">
                  {selectedRoutine.ejercicios.reduce((sum: number, ex: any) => sum + (ex.repeticiones || 0), 0)}
                </div>
                <div className="text-sm text-gray-600">Reps totales</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {selectedRoutine.ejercicios.filter((ex: any) => ex.peso).length}
                </div>
                <div className="text-sm text-gray-600">Con peso</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {Math.round(selectedRoutine.ejercicios.reduce((sum: number, ex: any) => sum + (ex.descanso || 0), 0) / 60)}
                </div>
                <div className="text-sm text-gray-600">Min descanso</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No hay ejercicios en esta rutina
          </div>
        )}
      </div>
    </div>
  );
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
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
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
      // Incluir la fecha de inicio en la asignación
      await onAssign(selectedUsers, fechaInicio);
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
      <div className="bg-gradient-to-br from-green-600 via-blue-700 to-teal-800 p-2 text-white relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-32 sm:h-32 bg-gradient-to-br from-white/15 to-transparent rounded-full blur-2xl sm:blur-3xl transform translate-x-4 sm:translate-x-8 -translate-y-4 sm:-translate-y-8"></div>
          <div className="absolute bottom-0 left-0 w-12 h-12 sm:w-24 sm:h-24 bg-gradient-to-tr from-cyan-400/20 to-transparent rounded-full blur-xl sm:blur-2xl transform -translate-x-2 sm:-translate-x-4 translate-y-2 sm:translate-y-4"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-2 sm:mb-4">
            <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg border border-white/20">
                <Dumbbell className="h-4 w-4 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base sm:text-xl font-bold mb-1 sm:mb-2 leading-tight text-white">
                  Gestión de Asignaciones
                </h3>
                <div className="bg-gradient-to-r from-white/20 to-white/10 backdrop-blur-sm rounded-lg p-2 border border-white/20">
                  <p className="text-white/95 text-xs sm:text-sm font-medium leading-tight mb-0.5 truncate">
                    "{selectedRoutine?.nombre}"
                  </p>
                  <p className="text-white/80 text-xs leading-tight line-clamp-1">
                    {selectedRoutine?.descripcion || "Rutina de entrenamiento personalizada"}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-white/15 to-white/5 backdrop-blur hover:from-white/25 hover:to-white/10 rounded-lg flex items-center justify-center transition-all duration-300 flex-shrink-0 border border-white/20 shadow-lg hover:scale-105"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow" />
            </button>
          </div>

          {/* Estadísticas ultracompactas */}
          <div className="flex gap-1">
            <div className="flex-1 bg-white/20 rounded p-1 text-center">
              <div className="text-xs font-bold text-white">{selectedRoutine?.tiempoEstimado}min</div>
            </div>
            <div className="flex-1 bg-white/20 rounded p-1 text-center">
              <div className="text-xs font-bold text-white">{selectedRoutine?.duracionDias || 15}d</div>
            </div>
            <div className="flex-1 bg-white/20 rounded p-1 text-center">
              <div className="text-xs font-bold text-white">{usuariosAsignados.length} asig</div>
            </div>
            <div className="flex-1 bg-white/20 rounded p-1 text-center">
              <div className="text-xs font-bold text-white">{usuariosDisponibles.length} disp</div>
            </div>
          </div>
        </div>
      </div>

      {/* Navegación por pestañas compacta */}
      <div className="bg-white border-b border-gray-100 px-2 shadow-sm flex-shrink-0">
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
            className={`flex-1 py-2 px-2 text-xs font-semibold transition-all duration-300 relative overflow-hidden group touch-manipulation ${
              activeTab === 'assign'
                ? 'text-green-600 bg-gradient-to-b from-green-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-3 relative z-10">
              <div className={`w-5 h-5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center transition-all duration-300 ${
                activeTab === 'assign'
                  ? 'bg-gradient-to-br from-green-500 to-blue-500 text-white shadow-lg scale-110'
                  : 'bg-gray-100 text-gray-500 group-hover:bg-green-100 group-hover:text-green-600'
              }`}>
                <Plus className="h-2.5 w-2.5 sm:h-4 sm:w-4" />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-xs sm:text-sm">Asignar</div>
                <div className={`text-xs ${
                  activeTab === 'assign' ? 'text-green-500' : 'text-gray-400'
                }`}>
                  {usuariosDisponibles.length} disp.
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
            className={`flex-1 py-2 sm:py-4 px-2 sm:px-6 text-xs sm:text-sm font-semibold transition-all duration-300 relative overflow-hidden group touch-manipulation ${
              activeTab === 'manage'
                ? 'text-purple-600 bg-gradient-to-b from-purple-50 to-white'
                : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-pink-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-3 relative z-10">
              <div className={`w-5 h-5 sm:w-8 sm:h-8 rounded-md sm:rounded-lg flex items-center justify-center transition-all duration-300 ${
                activeTab === 'manage'
                  ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg scale-110'
                  : 'bg-gray-100 text-gray-500 group-hover:bg-purple-100 group-hover:text-purple-600'
              }`}>
                <Users className="h-2.5 w-2.5 sm:h-4 sm:w-4" />
              </div>
              <div className="text-center sm:text-left">
                <div className="font-bold text-xs sm:text-sm">Gestionar</div>
                <div className={`text-xs ${
                  activeTab === 'manage' ? 'text-purple-500' : 'text-gray-400'
                }`}>
                  {usuariosConRutina.length} asig.
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Contenido principal scrolleable */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-2">
          {/* Configuración de fechas ultracompacta */}
          {activeTab === 'assign' && (
            <div className="bg-white rounded-lg border border-gray-200 p-2 mb-3 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                    <Calendar className="h-3 w-3 text-blue-600" />
                  </div>
                  <span className="text-xs font-medium text-gray-700">Inicio</span>
                </div>
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                  className="text-xs border border-gray-200 rounded px-2 py-1 focus:border-blue-400 focus:outline-none bg-white"
                />
                <div className="text-xs text-gray-500">
                  {selectedRoutine?.duracionDias || 15}d
                </div>
              </div>
            </div>
          )}

          {/* Barra de búsqueda y filtros */}
          <div className="flex flex-col sm:flex-row gap-2 mb-3">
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
          <div className="space-y-3 mb-20">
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

      {/* Footer con botones de acción - fijo en la parte inferior */}
      <div className="bg-white border-t border-gray-100 p-2 flex-shrink-0 sticky bottom-0 z-10 shadow-lg">
        {selectedUsers.length > 0 && (
          <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg p-2 sm:p-3 mb-3 border border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-md sm:rounded-lg flex items-center justify-center">
                  <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm sm:text-base">
                    {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''} seleccionado{selectedUsers.length !== 1 ? 's' : ''}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-600">
                    {activeTab === 'assign' ? 'Listos para asignar' : 'Listos para desasignar'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUsers([])}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:gap-3">
          {activeTab === 'assign' ? (
            <Button
              onClick={handleAssign}
              disabled={selectedUsers.length === 0 || isProcessing}
              className="w-full h-12 sm:h-14 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-semibold rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              {isProcessing ? (
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span className="text-sm sm:text-base">Asignando rutina...</span>
                </div>
              ) : (
                <>
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" />
                  <span className="text-sm sm:text-base">
                    Asignar a {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                  </span>
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={handleUnassign}
              disabled={selectedUsers.length === 0 || isProcessing}
              className="w-full h-12 sm:h-14 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-semibold rounded-lg sm:rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
            >
              {isProcessing ? (
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span className="text-sm sm:text-base">Desasignando rutina...</span>
                </div>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 mr-2 sm:mr-3" />
                  <span className="text-sm sm:text-base">
                    Desasignar de {selectedUsers.length} usuario{selectedUsers.length !== 1 ? 's' : ''}
                  </span>
                </>
              )}
            </Button>
          )}
          
          <Button
            variant="outline"
            className="w-full h-10 sm:h-12 border-2 border-gray-300 hover:border-gray-400 text-gray-700 font-medium rounded-lg sm:rounded-xl transition-colors duration-200"
            onClick={onClose}
          >
            <span className="text-sm sm:text-base">Cancelar</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function TrainerRoutines() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Estados para los formularios
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [showViewExerciseDialog, setShowViewExerciseDialog] = useState(false);
  
  // Estados para rutinas y ejercicios
  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);
  const [selectedRoutineForDelete, setSelectedRoutineForDelete] = useState<Routine | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [selectedTrainingDays, setSelectedTrainingDays] = useState<number[]>([]);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [currentStep, setCurrentStep] = useState(1);
  const [currentTab, setCurrentTab] = useState<"exercises" | "routines">("exercises");
  
  // Estados para ejercicios del día
  const [dayExercises, setDayExercises] = useState<RoutineExercise[]>([]);
  
  // Estados para búsqueda y filtros
  const [exerciseSearchTerm, setExerciseSearchTerm] = useState("");
  const [routineSearchTerm, setRoutineSearchTerm] = useState("");
  const [exerciseFilterBy, setExerciseFilterBy] = useState<'all' | 'strength' | 'cardio' | 'flexibility'>('all');
  const [routineFilterBy, setRoutineFilterBy] = useState<'all' | 'fuerza' | 'cardio' | 'hipertrofia'>('all');

  // Queries para datos
  const { data: ejercicios = [], isLoading: isLoadingEjercicios } = useQuery({
    queryKey: ['/api/ejercicios'],
    queryFn: () => fetch('/api/ejercicios').then(res => res.json())
  });

  const { data: rutinas = [], isLoading: isLoadingRutinas } = useQuery({
    queryKey: ['/api/rutinas'],
    queryFn: () => fetch('/api/rutinas').then(res => res.json())
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ['/api/usuarios'],
    queryFn: () => fetch('/api/usuarios').then(res => res.json())
  });

  const { data: asignaciones = [] } = useQuery({
    queryKey: ['/api/rutinas/asignaciones'],
    queryFn: () => fetch('/api/rutinas/asignaciones').then(res => res.json())
  });

  // Mutations
  const createEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm) => {
      const formData = new FormData();
      
      // Agregar datos del ejercicio
      formData.append('nombre', data.nombre);
      formData.append('descripcion', data.descripcion || '');
      formData.append('categoria', data.categoria);
      formData.append('tipoEjercicio', data.tipoEjercicio);
      formData.append('instrucciones', data.instrucciones || '');
      formData.append('nivelDificultad', data.nivelDificultad);
      
      // Agregar archivo multimedia si existe
      if (data.mediaFile) {
        formData.append('mediaFile', data.mediaFile);
        if (data.mediaType) {
          formData.append('mediaType', data.mediaType);
        }
        if (data.videoDuration) {
          formData.append('videoDuration', data.videoDuration.toString());
        }
      }
      
      const response = await fetch('/api/ejercicios', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al crear ejercicio');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ejercicios'] });
      setShowExerciseDialog(false);
      toast({
        title: "Ejercicio creado",
        description: "El ejercicio ha sido creado exitosamente"
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm & { id: number }) => {
      const formData = new FormData();
      
      formData.append('nombre', data.nombre);
      formData.append('descripcion', data.descripcion || '');
      formData.append('categoria', data.categoria);
      formData.append('tipoEjercicio', data.tipoEjercicio);
      formData.append('instrucciones', data.instrucciones || '');
      formData.append('nivelDificultad', data.nivelDificultad);
      
      if (data.mediaFile) {
        formData.append('mediaFile', data.mediaFile);
        if (data.mediaType) {
          formData.append('mediaType', data.mediaType);
        }
        if (data.videoDuration) {
          formData.append('videoDuration', data.videoDuration.toString());
        }
      }
      
      const response = await fetch(`/api/ejercicios/${data.id}`, {
        method: 'PUT',
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Error al actualizar ejercicio');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ejercicios'] });
      setShowExerciseDialog(false);
      setSelectedExercise(null);
      toast({
        title: "Ejercicio actualizado",
        description: "El ejercicio ha sido actualizado exitosamente"
      });
    }
  });

  const deleteEjercicioMutation = useMutation({
    mutationFn: (id: number) => fetch(`/api/ejercicios/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ejercicios'] });
      toast({
        title: "Ejercicio eliminado",
        description: "El ejercicio ha sido eliminado correctamente"
      });
    }
  });

  const createRutinaMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch('/api/rutinas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Error al crear rutina');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      setShowCreateDialog(false);
      toast({
        title: "Rutina creada",
        description: "La rutina ha sido creada exitosamente"
      });
    }
  });

  const updateRutinaMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/rutinas/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Error al actualizar rutina');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      setShowEditDialog(false);
      setSelectedRoutine(null);
      toast({
        title: "Rutina actualizada",
        description: "La rutina ha sido actualizada exitosamente"
      });
    }
  });

  const deleteRutinaMutation = useMutation({
    mutationFn: (id: number) => fetch(`/api/rutinas/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rutinas'] });
      toast({
        title: "Rutina eliminada",
        description: "La rutina ha sido eliminada correctamente"
      });
    }
  });

  // Funciones de utilidad
  const handleEditExercise = (ejercicio: Exercise) => {
    setSelectedExercise(ejercicio);
    setShowExerciseDialog(true);
  };

  const handleViewExercise = (ejercicio: Exercise) => {
    setSelectedExercise(ejercicio);
    setShowViewExerciseDialog(true);
  };

  const handleViewRoutine = (rutina: Routine) => {
    setSelectedRoutine(rutina);
    setShowDetailsDialog(true);
  };

  // Filtrar datos
  const filteredRutinas = (rutinas as Routine[]).filter((rutina: Routine) => {
    const matchesSearch = rutina.nombre.toLowerCase().includes(routineSearchTerm.toLowerCase()) ||
                         rutina.descripcion?.toLowerCase().includes(routineSearchTerm.toLowerCase());
    
    const matchesFilter = routineFilterBy === 'all' || rutina.objetivo === routineFilterBy;
    
    return matchesSearch && matchesFilter;
  });

  const filteredEjercicios = (ejercicios as Exercise[]).filter((ejercicio: Exercise) => {
    const matchesSearch = ejercicio.nombre.toLowerCase().includes(exerciseSearchTerm.toLowerCase()) ||
                         ejercicio.descripcion?.toLowerCase().includes(exerciseSearchTerm.toLowerCase());
    
    const matchesFilter = exerciseFilterBy === 'all' || 
                         (exerciseFilterBy === 'strength' && ejercicio.tipoEjercicio === 'fuerza') ||
                         (exerciseFilterBy === 'cardio' && ejercicio.tipoEjercicio === 'cardio') ||
                         (exerciseFilterBy === 'flexibility' && ejercicio.tipoEjercicio === 'flexibilidad');
    
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="flex flex-col h-full w-full bg-gradient-to-br from-gray-50 to-blue-50 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-br from-green-600 via-blue-700 to-teal-800 p-2 text-white relative overflow-hidden flex-shrink-0">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-16 h-16 sm:w-32 sm:h-32 bg-gradient-to-br from-white/15 to-transparent rounded-full blur-2xl sm:blur-3xl transform translate-x-4 sm:translate-x-8 -translate-y-4 sm:-translate-y-8"></div>
          <div className="absolute bottom-0 left-0 w-12 h-12 sm:w-24 sm:h-24 bg-gradient-to-tr from-cyan-400/20 to-transparent rounded-full blur-xl sm:blur-2xl transform -translate-x-2 sm:-translate-x-4 translate-y-2 sm:translate-y-4"></div>
        </div>

        <div className="relative z-10">
          <div className="flex items-start justify-between mb-2 sm:mb-4">
            <div className="flex items-start gap-2 sm:gap-4 flex-1 min-w-0">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm rounded-lg sm:rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg border border-white/20">
                <Dumbbell className="h-4 w-4 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-base sm:text-xl font-bold mb-1 sm:mb-2 leading-tight text-white">
                  Gestión de Rutinas
                </h1>
                <p className="text-white/80 text-xs sm:text-sm leading-tight">
                  Crear, editar y asignar rutinas de entrenamiento personalizadas
                </p>
              </div>
            </div>
          </div>

          {/* Navegación por pestañas */}
          <div className="flex bg-white/10 rounded-lg p-1 backdrop-blur-sm border border-white/20">
            <button
              onClick={() => setCurrentTab("exercises")}
              className={`flex-1 px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 ${
                currentTab === "exercises"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }`}
            >
              💪 Ejercicios
            </button>
            <button
              onClick={() => setCurrentTab("routines")}
              className={`flex-1 px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-all duration-200 ${
                currentTab === "routines"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }`}
            >
              📋 Rutinas
            </button>
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <main className="flex-1 overflow-hidden">
        {currentTab === "exercises" && (
          <div className="h-full p-4 space-y-4">
            {/* Header de ejercicios con búsqueda */}
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Buscar ejercicios..."
                  value={exerciseSearchTerm}
                  onChange={(e) => setExerciseSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={exerciseFilterBy}
                  onChange={(e) => setExerciseFilterBy(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="all">Todos los tipos</option>
                  <option value="strength">Fuerza</option>
                  <option value="cardio">Cardio</option>
                  <option value="flexibility">Flexibilidad</option>
                </select>
                <Button
                  onClick={() => setShowExerciseDialog(true)}
                  className="bg-gradient-to-r from-purple-600 to-teal-600 hover:from-purple-700 hover:to-teal-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Ejercicio
                </Button>
              </div>
            </div>

            {/* Lista de ejercicios */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              {isLoadingEjercicios ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                  </div>
                ))
              ) : (
                filteredEjercicios.map((ejercicio: Exercise, index: number) => (
                  <div
                    key={ejercicio.id}
                    className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 truncate">{ejercicio.nombre}</h3>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleViewExercise(ejercicio)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditExercise(ejercicio)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                      {ejercicio.descripcion}
                    </p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                        {ejercicio.categoria}
                      </span>
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full">
                        {ejercicio.nivelDificultad}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {currentTab === "routines" && (
          <div className="h-full p-4 space-y-4">
            {/* Header de rutinas con búsqueda */}
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Buscar rutinas..."
                  value={routineSearchTerm}
                  onChange={(e) => setRoutineSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={routineFilterBy}
                  onChange={(e) => setRoutineFilterBy(e.target.value as any)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="all">Todos los objetivos</option>
                  <option value="fuerza">Fuerza</option>
                  <option value="cardio">Cardio</option>
                  <option value="hipertrofia">Hipertrofia</option>
                </select>
                <Button
                  onClick={() => setShowCreateDialog(true)}
                  className="bg-gradient-to-r from-purple-600 to-teal-600 hover:from-purple-700 hover:to-teal-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Rutina
                </Button>
              </div>
            </div>

            {/* Lista de rutinas */}
            <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
              {isLoadingRutinas ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-lg border border-gray-200 p-6 animate-pulse">
                    <div className="h-6 bg-gray-200 rounded mb-4"></div>
                    <div className="grid grid-cols-4 gap-4 mb-4">
                      <div className="h-12 bg-gray-200 rounded"></div>
                      <div className="h-12 bg-gray-200 rounded"></div>
                      <div className="h-12 bg-gray-200 rounded"></div>
                      <div className="h-12 bg-gray-200 rounded"></div>
                    </div>
                    <div className="h-10 bg-gray-200 rounded"></div>
                  </div>
                ))
              ) : (
                filteredRutinas.map((rutina: Routine) => (
                  <div
                    key={rutina.id}
                    className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                  >
                    {/* Header de la rutina */}
                    <div className="bg-gradient-to-r from-purple-600 to-teal-600 text-white p-4 rounded-lg mb-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold mb-1">{rutina.nombre}</h3>
                          <p className="text-purple-100 text-sm line-clamp-2">
                            {rutina.descripcion}
                          </p>
                        </div>
                        <Badge className="bg-white/20 text-white border-white/30">
                          {rutina.objetivo}
                        </Badge>
                      </div>
                    </div>

                    {/* Estadísticas en grid */}
                    <div className="grid grid-cols-4 gap-4 mb-4">
                      <div className="text-center p-3 bg-purple-50 rounded-lg border border-purple-200">
                        <div className="text-xl font-bold text-purple-600">{rutina.duracionDias}</div>
                        <div className="text-purple-500 text-xs font-medium">días total</div>
                      </div>
                      <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
                        <div className="text-xl font-bold text-green-600">{rutina.ejercicios?.length || 0}</div>
                        <div className="text-green-500 text-xs font-medium">ejercicios</div>
                      </div>
                      <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="text-xl font-bold text-blue-600">{rutina.diasPorSemana}</div>
                        <div className="text-blue-500 text-xs font-medium">días base</div>
                      </div>
                      <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <div className="text-xl font-bold text-orange-600">{rutina.tiempoEstimado}</div>
                        <div className="text-orange-500 text-xs font-medium">min estimados</div>
                      </div>
                    </div>

                    {/* Botones de acción */}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewRoutine(rutina)}
                        className="flex-1"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Ver Detalles
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRoutine(rutina);
                          setShowEditDialog(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRoutine(rutina);
                          setShowAssignDialog(true);
                        }}
                        className="bg-purple-50 text-purple-600 border-purple-200"
                      >
                        <Users className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedRoutineForDelete(rutina);
                          setShowDeleteDialog(true);
                        }}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Dialog para ver detalles de rutina - Mismo diseño que el modal de dietas */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="w-full h-full max-w-none max-h-none p-0 gap-0 overflow-hidden border-0 rounded-none sm:max-w-7xl sm:max-h-[95vh] sm:border sm:rounded-lg" hideCloseButton={true}>
          {selectedRoutine && (
            <div className="flex flex-col h-full bg-white">
              {/* Header móvil optimizado */}
              <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 text-white relative overflow-hidden flex-shrink-0">
                {/* Patrón de fondo decorativo */}
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-2 left-2 w-20 h-20 sm:w-32 sm:h-32 bg-white rounded-full blur-3xl"></div>
                  <div className="absolute bottom-4 right-4 w-16 h-16 sm:w-24 sm:h-24 bg-teal-200 rounded-full blur-2xl"></div>
                  <div className="absolute top-1/2 left-1/3 w-12 h-12 sm:w-16 sm:h-16 bg-purple-200 rounded-full blur-xl"></div>
                </div>

                <div className="relative z-10 p-3 pt-10 sm:p-4 sm:pt-6">
                  {/* Header con botón de cerrar prominente en móvil */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0 pr-4">
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center flex-shrink-0">
                        <Dumbbell className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-base sm:text-xl font-bold mb-1 leading-tight truncate">
                          {selectedRoutine.nombre}
                        </h2>
                        <p className="text-white/90 text-xs sm:text-sm leading-tight break-words pr-2 line-clamp-2">
                          {selectedRoutine.descripcion && selectedRoutine.descripcion.length > 80 
                            ? selectedRoutine.descripcion.substring(0, 80) + "..." 
                            : selectedRoutine.descripcion
                          }
                        </p>
                      </div>
                    </div>
                    {/* Botón de cerrar más grande y visible en móvil */}
                    <button
                      onClick={() => setShowDetailsDialog(false)}
                      className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 shadow-lg"
                    >
                      <X className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                    </button>
                  </div>

                  {/* Badges informativos móvil */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                      📅 {selectedRoutine.duracionDias || 7}d
                    </div>
                    <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                      {selectedRoutine.objetivo}
                    </div>
                    <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                      🏋️ {selectedRoutine.ejercicios?.length || 0} ejercicios
                    </div>
                  </div>

                  {/* Métricas principales compactas */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                      <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                        <Target className="h-3 w-3 text-white" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {selectedRoutine.duracionDias}
                      </div>
                      <div className="text-white/80 text-xs">Días</div>
                    </div>

                    <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                      <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                        <Activity className="h-3 w-3 text-white" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {selectedRoutine.diasPorSemana}
                      </div>
                      <div className="text-white/80 text-xs">D/semana</div>
                    </div>

                    <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                      <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                        <Clock className="h-3 w-3 text-white" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {selectedRoutine.tiempoEstimado}
                      </div>
                      <div className="text-white/80 text-xs">min</div>
                    </div>

                    {/* Métricas adicionales solo en desktop */}
                    <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                      <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                        <Dumbbell className="h-3 w-3 text-white" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {selectedRoutine.ejercicios?.length || 0}
                      </div>
                      <div className="text-white/80 text-xs">Ejercicios</div>
                    </div>

                    <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                      <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                        <TrendingUp className="h-3 w-3 text-white" />
                      </div>
                      <div className="text-sm font-bold text-white">
                        {selectedRoutine.nivelDificultad}
                      </div>
                      <div className="text-white/80 text-xs">Nivel</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contenido principal adaptado para móvil */}
              <div className="flex-1 overflow-hidden bg-gray-50">
                <Tabs defaultValue="weekly" className="h-full flex flex-col">
                  {/* Navegación de pestañas optimizada para móvil */}
                  <div className="border-b bg-white px-4 py-3 flex-shrink-0">
                    <TabsList className="grid w-full grid-cols-3 h-12">
                      <TabsTrigger value="weekly" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                        <Activity className="h-4 w-4" />
                        <span>Semanal</span>
                      </TabsTrigger>
                      <TabsTrigger value="calendar" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                        <Calendar className="h-4 w-4" />
                        <span>Calendario</span>
                      </TabsTrigger>
                      <TabsTrigger value="detailed" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                        <Eye className="h-4 w-4" />
                        <span>Detallado</span>
                      </TabsTrigger>
                    </TabsList>
                  </div>

                  {/* Contenido de pestañas con scroll optimizado para móvil */}
                  <div className="flex-1 overflow-y-auto" style={{
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain'
                  }}>
                    {/* Vista Semanal - Vista principal para móvil */}
                    <TabsContent value="weekly" className="p-4 pb-6 mt-0 h-full">
                      <RoutineWeeklyView selectedRoutine={selectedRoutine} />
                    </TabsContent>

                    {/* Vista Calendario */}
                    <TabsContent value="calendar" className="p-4 pb-6 mt-0 h-full">
                      <RoutineCalendarView selectedRoutine={selectedRoutine} />
                    </TabsContent>

                    {/* Vista Detallada */}
                    <TabsContent value="detailed" className="p-4 pb-6 mt-0 h-full">
                      <RoutineDetailedView selectedRoutine={selectedRoutine} />
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}
                  </div>
                ))}
              </div>
              
              {/* Grid del calendario */}
              <div className="grid grid-cols-7 gap-2 bg-white rounded-lg p-1 shadow-sm border border-gray-100">
                {calendarDays.map((day, index) => {
                  const isSelected = selectedDay === day.dayNumber;
                  const hasExercises = day.ejercicios.length > 0;
                  const isWeekend = day.date.getDay() === 0 || day.date.getDay() === 6;
                  
                  return (
                    <button
                      key={`${day.dayNumber || 'empty'}-${index}`}
                      onClick={() => day.isWithinPlan ? setSelectedDay(isSelected ? null : day.dayNumber) : null}
                      disabled={!day.isWithinPlan}
                      className={`relative w-full aspect-square p-1.5 sm:p-2 rounded-lg border-2 transition-all duration-300 text-left hover:shadow-md flex flex-col overflow-hidden ${
                        !day.isWithinPlan 
                          ? 'border-gray-100 bg-gray-50/50 cursor-not-allowed opacity-40'
                          : isSelected 
                            ? 'border-purple-500 bg-gradient-to-br from-purple-100 via-purple-50 to-white shadow-lg transform scale-105 ring-2 ring-purple-200' 
                            : hasExercises 
                              ? 'border-green-400 bg-gradient-to-br from-green-50 via-white to-green-50 hover:border-green-500 hover:shadow-md hover:scale-102' 
                              : isWeekend
                                ? 'border-orange-200 bg-gradient-to-br from-orange-50 to-white hover:border-orange-300'
                                : 'border-gray-200 bg-gradient-to-br from-white to-gray-50 hover:border-gray-300 hover:shadow-sm'
                      }`}
                    >
                      {/* Contenido del día */}
                      {day.isWithinPlan ? (
                        <>
                          {/* Header con número de día y fecha */}
                          <div className="flex items-center justify-between mb-1">
                            <div className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                              isSelected 
                                ? 'bg-purple-600 text-white' 
                                : hasExercises 
                                  ? 'bg-green-500 text-white' 
                                  : 'bg-gray-400 text-white'
                            }`}>
                              {day.dayNumber}
                            </div>
                            <div className="text-xs text-gray-500 font-medium leading-tight">
                              {day.date.getDate()}
                            </div>
                          </div>
                          
                          {/* Contenido principal */}
                          <div className="flex-1 flex flex-col justify-center min-h-0">
                            {hasExercises ? (
                              <div className="text-center space-y-0.5">
                                <div className="text-xs font-bold text-gray-700 leading-tight">
                                  {day.totalEjercicios} ejerc{day.totalEjercicios !== 1 ? 's' : ''}
                                </div>
                                <div className="text-xs text-gray-500 leading-tight">
                                  {Math.round(day.tiempoEstimado)} min
                                </div>
                                {/* Indicador visual de intensidad */}
                                <div className="flex justify-center mt-1">
                                  <div className={`w-full h-1 rounded-full ${
                                    day.tiempoEstimado > 60 ? 'bg-red-400' :
                                    day.tiempoEstimado > 30 ? 'bg-yellow-400' : 'bg-green-400'
                                  }`} />
                                </div>
                              </div>
                            ) : (
                              <div className="text-center">
                                <div className="text-xs text-gray-400 leading-tight">
                                  Descanso
                                </div>
                                <div className="w-full h-1 bg-gray-200 rounded-full mt-1" />
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        /* Día fuera del plan */
                        <div className="flex items-center justify-center h-full">
                          <div className="text-center text-xs text-gray-300 font-medium">
                            {day.date.getDate()}
                          </div>
                        </div>
                      )}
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
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const [showCreateRoutineDialog, setShowCreateRoutineDialog] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<Routine | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterObjective, setFilterObjective] = useState<string>("all");

  // Estados para ejercicios
  const [showExerciseDialog, setShowExerciseDialog] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedRoutineForDelete, setSelectedRoutineForDelete] = useState<Routine | null>(null);
  const [showExerciseActionsModal, setShowExerciseActionsModal] = useState(false);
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

  // Función para obtener el nombre del día
  const getDayName = (dayNumber: number) => {
    const dayNames = [
      'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'
    ];
    // Calcular el día de la semana basado en el número del día
    const dayOfWeek = (dayNumber - 1) % 7;
    return dayNames[dayOfWeek];
  };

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

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = () => {
      setOpenDropdownId(null);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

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
      console.log("=== CREATING EXERCISE ===");
      console.log("Form data:", data);
      console.log("Media file present:", !!data.mediaFile);
      
      let finalData = { ...data };

      // Upload media file if exists
      if (data.mediaFile) {
        console.log("Uploading media file:", data.mediaFile.name, data.mediaFile.size);
        
        const formData = new FormData();
        formData.append('media', data.mediaFile);

        const uploadResponse = await fetch('/api/ejercicios/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        console.log("Upload response status:", uploadResponse.status);

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          console.error("Upload error:", errorData);
          throw new Error(errorData.message || 'Error uploading file');
        }
        
        const uploadResult = await uploadResponse.json();
        console.log("Upload result:", uploadResult);

        if (!uploadResult.success) {
          throw new Error(uploadResult.message || 'Upload failed');
        }

        // Set the appropriate URL based on file type
        if (data.mediaType === 'video' || uploadResult.type === 'video') {
          finalData.videoUrl = uploadResult.url;
          finalData.imagenUrl = ""; // Clear image URL
        } else {
          finalData.imagenUrl = uploadResult.url;
          finalData.videoUrl = ""; // Clear video URL
        }
        
        console.log("Media URLs set:", {
          videoUrl: finalData.videoUrl,
          imagenUrl: finalData.imagenUrl
        });
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;
      
      console.log("Final exercise data to send:", exerciseData);

      const response = await fetch("/api/ejercicios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Exercise creation error:", errorData);
        throw new Error("Error al crear ejercicio");
      }
      
      const result = await response.json();
      console.log("Exercise created successfully:", result);
      return result;
    },
    onSuccess: () => {
      console.log("Ejercicio creado exitosamente, reseteando estados...");
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ 
        title: "✅ Ejercicio creado exitosamente",
        description: "El ejercicio se ha guardado en tu biblioteca"
      });
      
      // Reset completo del formulario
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
      
      // Limpiar errores del formulario
      ejercicioForm.clearErrors();
      setEditingExercise(null);
      
      // Clear file inputs
      const videoInput = document.getElementById('video-upload') as HTMLInputElement;
      const imageInput = document.getElementById('image-upload') as HTMLInputElement;
      if (videoInput) videoInput.value = "";
      if (imageInput) imageInput.value = "";
      
      // Redirigir a la pestaña de ejercicios
      setActiveTab('exercises');
    },
    onError: (error) => {
      console.error("Error al crear ejercicio:", error);
      toast({ 
        title: "❌ Error al crear ejercicio",
        description: "No se pudo guardar el ejercicio. Inténtalo de nuevo.",
        variant: "destructive" 
      });
    }
  });

  const updateEjercicioMutation = useMutation({
    mutationFn: async (data: EjercicioForm & { id: number }) => {
      console.log("=== UPDATING EXERCISE ===");
      console.log("Form data:", data);
      console.log("Media file present:", !!data.mediaFile);
      
      let finalData = { ...data };

      // Upload media file if exists (new file)
      if (data.mediaFile) {
        console.log("Uploading new media file:", data.mediaFile.name, data.mediaFile.size);
        
        const formData = new FormData();
        formData.append('media', data.mediaFile);

        const uploadResponse = await fetch('/api/ejercicios/upload', {
          method: 'POST',
          body: formData,
          credentials: 'include'
        });

        console.log("Upload response status:", uploadResponse.status);

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          console.error("Upload error:", errorData);
          throw new Error(errorData.message || 'Error uploading file');
        }
        
        const uploadResult = await uploadResponse.json();
        console.log("Upload result:", uploadResult);

        if (!uploadResult.success) {
          throw new Error(uploadResult.message || 'Upload failed');
        }

        // Set the appropriate URL based on file type, replacing existing media
        if (data.mediaType === 'video' || uploadResult.type === 'video') {
          finalData.videoUrl = uploadResult.url;
          finalData.imagenUrl = ""; // Clear image URL when setting video
        } else {
          finalData.imagenUrl = uploadResult.url;
          finalData.videoUrl = ""; // Clear video URL when setting image
        }
        
        console.log("New media URLs set:", {
          videoUrl: finalData.videoUrl,
          imagenUrl: finalData.imagenUrl
        });
      }

      // Remove media-related fields from final data
      const { mediaFile, mediaType, videoDuration, ...exerciseData } = finalData;
      
      console.log("Final exercise data to update:", exerciseData);

      const response = await fetch(`/api/ejercicios/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exerciseData),
        credentials: "include"
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Exercise update error:", errorData);
        throw new Error("Error al actualizar ejercicio");
      }
      
      const result = await response.json();
      console.log("Exercise updated successfully:", result);
      return result;
    },
    onSuccess: () => {
      console.log("Ejercicio actualizado exitosamente, reseteando estados...");
      queryClient.invalidateQueries({ queryKey: ["/api/ejercicios"] });
      toast({ 
        title: "✅ Ejercicio actualizado exitosamente",
        description: "Los cambios se han guardado correctamente"
      });
      
      // Reset completo del formulario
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
      
      // Limpiar errores del formulario
      ejercicioForm.clearErrors();
      setEditingExercise(null);
      
      // Clear file inputs
      const videoInput = document.getElementById('video-upload') as HTMLInputElement;
      const imageInput = document.getElementById('image-upload') as HTMLInputElement;
      if (videoInput) videoInput.value = "";
      if (imageInput) imageInput.value = "";
      
      // Redirigir a la pestaña de ejercicios
      setActiveTab('exercises');
    },
    onError: (error) => {
      console.error("Error al actualizar ejercicio:", error);
      toast({ 
        title: "❌ Error al actualizar ejercicio",
        description: "No se pudieron guardar los cambios. Inténtalo de nuevo.",
        variant: "destructive" 
      });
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
      console.log("=== ENVIANDO DATOS AL SERVIDOR ===");
      console.log("Datos completos a enviar:", data);
      
      const response = await fetch("/api/rutinas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      
      console.log("Respuesta del servidor:", response.status, response.statusText);
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Error del servidor:", errorData);
        throw new Error("Error al crear rutina");
      }
      
      const result = await response.json();
      console.log("Rutina creada exitosamente:", result);
      return result;
    },
    onSuccess: () => {
      console.log("=== RUTINA CREADA CON ÉXITO ===");
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ 
        title: "¡Rutina creada exitosamente!", 
        description: "La rutina se ha guardado correctamente y está disponible para asignar.",
        duration: 5000
      });
      
      // Limpiar formulario y estados
      rutinaForm.reset({
        nombre: "",
        descripcion: "",
        objetivo: "general",
        nivelDificultad: "principiante",
        duracionDias: 15,
        diasPorSemana: 0,
        tiempoEstimado: 45,
        equipoNecesario: [],
        notasAdicionales: ""
      });
      setDayExercises([]);
      setSelectedTrainingDays([]);
      setSelectedDay(1);
      setEditingRoutine(null);
      
      // Redirigir automáticamente a la pestaña de rutinas
      setActiveTab('routines');
    },
    onError: (error) => {
      console.error("=== ERROR AL CREAR RUTINA ===", error);
      toast({ 
        title: "Error al crear rutina", 
        description: "Hubo un problema al guardar la rutina. Por favor, inténtalo de nuevo.",
        variant: "destructive",
        duration: 5000
      });
    }
  });

  const assignRutinaMutation = useMutation({
    mutationFn: async (data: { rutinaId: number; usuarioIds: number[]; fechaInicio?: string }) => {
      // Send all users in one request for automatic date calculation
      const response = await fetch("/api/rutinas/asignar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuarioIds: data.usuarioIds,
          rutinaId: data.rutinaId,
          fechaInicio: data.fechaInicio || new Date().toISOString().split('T')[0]
        }),
        credentials: "include"
      });
      
      if (!response.ok) throw new Error("Error al asignar rutina");
      return response.json();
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
      
      console.log("=== ACTUALIZANDO RUTINA ===");
      console.log("ID de rutina:", editingRoutine.id);
      console.log("Datos a actualizar:", data);
      
      const response = await fetch(`/api/rutinas/${editingRoutine.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include"
      });
      
      console.log("Respuesta del servidor:", response.status, response.statusText);
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Error del servidor:", errorData);
        throw new Error("Error al actualizar rutina");
      }
      
      const result = await response.json();
      console.log("Rutina actualizada exitosamente:", result);
      return result;
    },
    onSuccess: () => {
      console.log("=== RUTINA ACTUALIZADA CON ÉXITO ===");
      queryClient.invalidateQueries({ queryKey: ["/api/rutinas"] });
      toast({ 
        title: "¡Rutina actualizada exitosamente!", 
        description: "Los cambios se han guardado correctamente.",
        duration: 5000
      });
      
      // Limpiar formulario y estados
      rutinaForm.reset({
        nombre: "",
        descripcion: "",
        objetivo: "general",
        nivelDificultad: "principiante",
        duracionDias: 15,
        diasPorSemana: 0,
        tiempoEstimado: 45,
        equipoNecesario: [],
        notasAdicionales: ""
      });
      setDayExercises([]);
      setEditingRoutine(null);
      setSelectedTrainingDays([]);
      setSelectedDay(1);
      
      // Redirect to routines tab after successful edit
      setActiveTab('routines');
    },
    onError: (error) => {
      console.error("=== ERROR AL ACTUALIZAR RUTINA ===", error);
      toast({ 
        title: "Error al actualizar rutina", 
        description: "Hubo un problema al guardar los cambios. Por favor, inténtalo de nuevo.",
        variant: "destructive",
        duration: 5000
      });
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
    setActiveTab('create-exercise');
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
    
    if (editingExercise) {
      updateEjercicioMutation.mutate({ ...data, id: editingExercise.id });
    } else {
      createEjercicioMutation.mutate(data);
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
    console.log("=== INICIO SUBMIT RUTINA ===");
    console.log("Datos del formulario:", data);
    console.log("Días seleccionados:", selectedTrainingDays);
    console.log("Ejercicios del día:", dayExercises);
    console.log("Editando rutina:", !!editingRoutine);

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
      console.log("Días inválidos encontrados:", invalidDays);
      toast({ 
        title: "Error", 
        description: "Hay ejercicios asignados a días no seleccionados para entrenamiento",
        variant: "destructive" 
      });
      return;
    }

    // Generar plan completo según duración seleccionada
    const ejerciciosCompletos = generarPlanCompletoEjercicios(dayExercises, data.duracionDias);

    console.log("Ejercicios completos generados:", ejerciciosCompletos.length);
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
      console.log("Actualizando rutina existente:", editingRoutine.id);
      updateRutinaMutation.mutate({
        ...data,
        ejercicios: ejerciciosCompletos
      });
    } else {
      console.log("Creando nueva rutina");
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
      
      <main className="container mx-auto px-4 pt-20 pb-24 max-w-6xl">
        {/* Header dinámico según la pestaña activa */}
        <div className="mb-1 sm:mb-3 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 rounded-xl p-4 text-white shadow-lg relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 right-0 w-32 h-32 sm:w-48 sm:h-48 bg-gradient-to-br from-white/15 via-cyan-400/10 to-transparent rounded-full blur-3xl transform translate-x-8 sm:translate-x-12 -translate-y-8 sm:-translate-y-12"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 sm:w-36 sm:h-36 bg-gradient-to-tr from-cyan-400/20 via-blue-400/15 to-transparent rounded-full blur-2xl transform -translate-x-6 sm:-translate-x-8 translate-y-6 sm:translate-y-8"></div>
            <div className="absolute top-1/2 left-1/3 w-20 h-20 sm:w-28 sm:h-28 bg-gradient-to-r from-purple-400/10 via-indigo-400/15 to-blue-400/10 rounded-full blur-xl transform -translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-1/4 right-1/4 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-bl from-white/8 via-cyan-300/12 to-transparent rounded-full blur-lg"></div>
          </div>

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-white/20 to-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-md border border-white/20">
                  {activeTab === 'create' ? (
                    <Plus className="h-5 w-5 text-white drop-shadow" />
                  ) : activeTab === 'create-exercise' ? (
                    <Activity className="h-5 w-5 text-white drop-shadow" />
                  ) : (
                    <Dumbbell className="h-5 w-5 text-white drop-shadow" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold leading-tight">
                    {activeTab === 'create' ? 'Crear Nueva Rutina' : 
                     activeTab === 'create-exercise' ? 'Crear Nuevo Ejercicio' : 
                     'Biblioteca de Ejercicios'}
                  </h2>
                  <p className="text-white/80 text-sm">
                    {activeTab === 'create' ? 'Diseña rutinas personalizadas' : 
                     activeTab === 'create-exercise' ? 'Agrega ejercicios a tu biblioteca' : 
                     'Gestiona ejercicios y rutinas'}
                  </p>
                </div>
              </div>
              
              {/* Botón Crear en el header - Solo mostrar en tabs que no sean de creación */}
              {activeTab !== 'create' && activeTab !== 'create-exercise' && (
                <Button
                  onClick={() => {
                    // Limpiar estados según la pestaña activa
                    if (activeTab === 'exercises') {
                      // Si estamos en ejercicios, crear ejercicio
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
                      setActiveTab('create-exercise');
                    } else {
                      // Para rutinas y otras pestañas, crear rutina
                      setEditingRoutine(null);
                      rutinaForm.reset({
                        nombre: "",
                        descripcion: "",
                        objetivo: "general",
                        nivelDificultad: "principiante",
                        duracionDias: 15,
                        diasPorSemana: 0,
                        tiempoEstimado: 45,
                        equipoNecesario: [],
                        notasAdicionales: ""
                      });
                      setDayExercises([]);
                      setSelectedTrainingDays([]);
                      setSelectedDay(1);
                      setActiveTab('create');
                    }
                  }}
                  className="h-10 px-4 bg-gradient-to-r from-white/20 to-white/10 hover:from-white/30 hover:to-white/20 backdrop-blur-sm rounded-xl border border-white/20 font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95"
                >
                  <Plus className="w-4 h-4 mr-2 drop-shadow-sm" />
                  <span className="hidden sm:inline">
                    {activeTab === 'exercises' ? 'Ejercicio' : 'Rutina'}
                  </span>
                  <span className="sm:hidden">+</span>
                </Button>
              )}
            </div>

            {/* Estadísticas con diseño moderno estilo glassmorphism */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-gradient-to-br from-emerald-500/20 via-green-500/15 to-emerald-600/20 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-center border border-emerald-300/30 shadow-2xl hover:shadow-emerald-500/20 transition-all duration-300 hover:scale-105 hover:border-emerald-400/40">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-emerald-400 to-green-500 rounded-full sm:rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-emerald-300/50">
                  <Activity className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg mb-1">
                  {ejerciciosLoading ? "..." : ejercicios.length}
                </div>
                <div className="text-emerald-100 text-sm sm:text-base font-semibold tracking-wide drop-shadow">Ejercicios</div>
              </div>
              
              <div className="bg-gradient-to-br from-blue-500/20 via-cyan-500/15 to-blue-600/20 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-center border border-blue-300/30 shadow-2xl hover:shadow-blue-500/20 transition-all duration-300 hover:scale-105 hover:border-blue-400/40">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-full sm:rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-blue-300/50">
                  <Target className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg mb-1">
                  {ejerciciosLoading ? "..." : new Set(ejercicios.map((e: any) => e.categoria)).size}
                </div>
                <div className="text-blue-100 text-sm sm:text-base font-semibold tracking-wide drop-shadow">Categorías</div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-500/20 via-pink-500/15 to-purple-600/20 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-center border border-purple-300/30 shadow-2xl hover:shadow-purple-500/20 transition-all duration-300 hover:scale-105 hover:border-purple-400/40">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full sm:rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-purple-300/50">
                  <BarChart className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg mb-1">
                  {rutinasLoading ? "..." : rutinas.length}
                </div>
                <div className="text-purple-100 text-sm sm:text-base font-semibold tracking-wide drop-shadow">Rutinas</div>
              </div>
              
              <div className="bg-gradient-to-br from-orange-500/20 via-yellow-500/15 to-orange-600/20 backdrop-blur-xl rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-center border border-orange-300/30 shadow-2xl hover:shadow-orange-500/20 transition-all duration-300 hover:scale-105 hover:border-orange-400/40">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-orange-400 to-yellow-500 rounded-full sm:rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-orange-300/50">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold text-white drop-shadow-lg mb-1">
                  {asignacionesLoading ? "..." : new Set(asignaciones.filter((a: any) => a.activa).map((a: any) => a.usuarioId)).size}
                </div>
                <div className="text-orange-100 text-sm sm:text-base font-semibold tracking-wide drop-shadow">Usuarios</div>
              </div>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="w-full trainer-tabs">
          <TabsList className="grid w-full grid-cols-4 bg-white shadow-sm border border-gray-200 rounded-xl p-1 h-14">
            <TabsTrigger 
              value="exercises" 
              className="flex items-center justify-center gap-2 h-12 rounded-lg data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 font-medium"
            >
              <Activity className="w-4 h-4" />
              <span className="hidden sm:inline">Ejercicios</span>
              <span className="sm:hidden">Ejercicios</span>
            </TabsTrigger>
            <TabsTrigger 
              value="routines" 
              className="flex items-center justify-center gap-2 h-12 rounded-lg data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 font-medium"
            >
              <Dumbbell className="w-4 h-4" />
              <span className="hidden sm:inline">Rutinas</span>
              <span className="sm:hidden">Rutinas</span>
            </TabsTrigger>
            <TabsTrigger 
              value="create-exercise" 
              className="flex items-center justify-center gap-2 h-12 rounded-lg data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 font-medium"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Crear Ej.</span>
              <span className="sm:hidden">+Ej.</span>
            </TabsTrigger>
            <TabsTrigger 
              value="create" 
              className="flex items-center justify-center gap-2 h-12 rounded-lg data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 font-medium"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Crear Rut.</span>
              <span className="sm:hidden">+Rut.</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab de Ejercicios */}
          <TabsContent value="exercises" className="space-y-6">
            {/* Panel de control moderno y profesional */}
            <div className="bg-gradient-to-br from-white via-slate-50/90 to-blue-50/80 backdrop-blur-lg border border-slate-200/50 rounded-xl border-2 relative overflow-hidden">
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

                {/* Filtros de categorías con scroll horizontal optimizado */}
                <div className="mb-4">
                  <div className="relative">
                    {/* Indicador de scroll izquierdo */}
                    <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-white/90 to-transparent z-10 pointer-events-none"></div>
                    
                    {/* Indicador de scroll derecho */}
                    <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-white/90 to-transparent z-10 pointer-events-none"></div>
                    
                    {/* Contenedor de scroll horizontal */}
                    <div className="overflow-x-auto scrollbar-hide pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                      <div className="flex gap-2 min-w-max px-4">
                        {[
                          { id: "all", label: "TODO", initial: "T", gradient: "from-slate-400 to-slate-600" },
                          { id: "pecho", label: "PECHO", initial: "P", gradient: "from-red-400 to-red-600" },
                          { id: "espalda", label: "ESPALDA", initial: "E", gradient: "from-green-400 to-green-600" },
                          { id: "hombros", label: "HOMBROS", initial: "H", gradient: "from-yellow-400 to-yellow-600" },
                          { id: "biceps", label: "BÍCEPS", initial: "B", gradient: "from-blue-400 to-blue-600" },
                          { id: "triceps", label: "TRÍCEPS", initial: "T", gradient: "from-purple-400 to-purple-600" },
                          { id: "cuadriceps", label: "CUÁDRI", initial: "C", gradient: "from-orange-400 to-orange-600" },
                          { id: "isquiotibiales", label: "ISQUIO", initial: "I", gradient: "from-pink-400 to-pink-600" },
                          { id: "gluteos", label: "GLÚTEOS", initial: "G", gradient: "from-teal-400 to-teal-600" },
                          { id: "pantorrillas", label: "PANTORR", initial: "P", gradient: "from-indigo-400 to-indigo-600" },
                          { id: "abdomen", label: "ABDOMEN", initial: "A", gradient: "from-emerald-400 to-emerald-600" },
                          { id: "core", label: "CORE", initial: "C", gradient: "from-cyan-400 to-cyan-600" },
                          { id: "cardio", label: "CARDIO", initial: "C", gradient: "from-rose-400 to-rose-600" }
                        ].map((categoria) => {
                          const isSelected = categoryFilter === categoria.id;
                          return (
                            <button
                              key={categoria.id}
                              onClick={() => setCategoryFilter(categoria.id)}
                              className={`flex items-center gap-2 py-2 px-3 rounded-xl border-2 transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 min-w-fit ${
                                isSelected
                                  ? `bg-gradient-to-br ${categoria.gradient} border-white/30 text-white shadow-lg transform scale-105`
                                  : "bg-white/80 border-slate-200/60 text-slate-700 hover:bg-white hover:border-slate-300/80 shadow-sm hover:shadow-md"
                              }`}
                            >
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 flex-shrink-0 ${
                                  isSelected
                                    ? "bg-white/25 text-white shadow-md"
                                    : `bg-gradient-to-br ${categoria.gradient} text-white shadow-sm`
                                }`}
                              >
                                {categoria.initial}
                              </div>
                              <span className={`text-xs font-bold leading-tight whitespace-nowrap ${
                                isSelected ? "text-white" : "text-slate-700"
                              }`}>
                                {categoria.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Indicador visual de scroll */}
                  <div className="text-center mt-2">
                    <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
                      <ChevronLeft className="w-3 h-3" />
                      <span>Desliza para ver más categorías</span>
                      <ChevronRight className="w-3 h-3" />
                    </p>
                  </div>
                </div>

                {/* Barra de búsqueda principal */}
                <div className="space-y-4">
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
                </div>
              </div>
            </div>

            {/* Lista de ejercicios con nuevo diseño profesional */}
            <div className="space-y-4 max-h-[calc(100vh-400px)] overflow-y-auto">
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
                        setActiveTab('create-exercise');
                      }} 
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-8 py-3 rounded-xl"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Crear Primer Ejercicio
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredEjercicios.map((ejercicio: Exercise, index: number) => {
                    // Función para obtener colores dinámicos basados en categoría
                    const getCategoryColor = (categoria: string) => {
                      const categoryColors: { [key: string]: { bg: string, border: string } } = {
                        'pecho': { bg: 'bg-gradient-to-br from-pink-500 to-rose-600', border: 'border-pink-300' },
                        'espalda': { bg: 'bg-gradient-to-br from-green-500 to-emerald-600', border: 'border-green-300' },
                        'hombros': { bg: 'bg-gradient-to-br from-amber-500 to-orange-600', border: 'border-amber-300' },
                        'biceps': { bg: 'bg-gradient-to-br from-blue-500 to-indigo-600', border: 'border-blue-300' },
                        'triceps': { bg: 'bg-gradient-to-br from-purple-500 to-violet-600', border: 'border-purple-300' },
                        'cuadriceps': { bg: 'bg-gradient-to-br from-cyan-500 to-blue-600', border: 'border-cyan-300' },
                        'isquiotibiales': { bg: 'bg-gradient-to-br from-teal-500 to-green-600', border: 'border-teal-300' },
                        'gluteos': { bg: 'bg-gradient-to-br from-pink-500 to-rose-600', border: 'border-pink-300' },
                        'pantorrillas': { bg: 'bg-gradient-to-br from-indigo-500 to-blue-600', border: 'border-indigo-300' },
                        'abdomen': { bg: 'bg-gradient-to-br from-emerald-500 to-teal-600', border: 'border-emerald-300' },
                        'core': { bg: 'bg-gradient-to-br from-yellow-500 to-orange-600', border: 'border-yellow-300' },
                        'cardio': { bg: 'bg-gradient-to-br from-rose-500 to-pink-600', border: 'border-rose-300' },
                        'antebrazos': { bg: 'bg-gradient-to-br from-slate-500 to-gray-600', border: 'border-slate-300' },
                        'oblicuos': { bg: 'bg-gradient-to-br from-lime-500 to-green-600', border: 'border-lime-300' },
                        'zona_lumbar': { bg: 'bg-gradient-to-br from-amber-500 to-orange-600', border: 'border-amber-300' }
                      };
                      return categoryColors[categoria] || { bg: 'bg-gradient-to-br from-gray-500 to-slate-600', border: 'border-gray-300' };
                    };

                    const categoryStyle = getCategoryColor(ejercicio.categoria);

                    return (
                      <div
                        key={ejercicio.id}
                        className="group bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 hover:scale-[1.01] cursor-pointer"
                        style={{
                          animationDelay: `${index * 50}ms`,
                          animation: 'fadeInUp 0.4s ease-out forwards'
                        }}
                        onClick={() => {
                          setSelectedExercise(ejercicio);
                          setShowExerciseActionsModal(true);
                        }}
                      >
                        <div className="p-4">
                          <div className="flex items-center gap-4">
                            {/* Avatar circular de pesa con color por categoría */}
                            <div className={`w-16 h-16 ${categoryStyle.bg} rounded-full flex items-center justify-center shadow-lg ${categoryStyle.border} border-2 flex-shrink-0`}>
                              <Dumbbell className="w-8 h-8 text-white drop-shadow-sm" />
                            </div>
                            
                            {/* Información del ejercicio */}
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight">
                                {ejercicio.nombre}
                              </h3>
                              
                              {/* Badges de categoría y dificultad */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
                                  {ejercicio.categoria.replace('_', ' ').toUpperCase()}
                                </span>
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                                  ejercicio.nivelDificultad === 'principiante' 
                                    ? 'bg-green-50 text-green-700 border-green-200' :
                                  ejercicio.nivelDificultad === 'intermedio' 
                                    ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 
                                    'bg-red-50 text-red-700 border-red-200'
                                }`}>
                                  {ejercicio.nivelDificultad.toUpperCase()}
                                </span>
                              </div>
                            </div>

                            {/* Indicadores de multimedia y botón de acciones */}
                            <div className="flex flex-col items-end gap-2">
                              {/* Indicadores de multimedia */}
                              {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                                <div className="flex items-center gap-1">
                                  {ejercicio.videoUrl && (
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                      <Video className="w-4 h-4 text-blue-600" />
                                    </div>
                                  )}
                                  {ejercicio.imagenUrl && (
                                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                                      <ImageIcon className="w-4 h-4 text-purple-600" />
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {/* Botón de opciones */}
                              <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center group-hover:bg-gray-200 transition-colors">
                                <MoreVertical className="w-4 h-4 text-gray-600" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                <div className="flex gap-3 min-w-max">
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
                        className={`flex items-center gap-2 px-3 py-2 rounded-full border-2 transition-all duration-200 hover:scale-105 flex-shrink-0 ${
                          isSelected
                            ? `${objetivo.color} border-gray-300 text-white shadow-lg`
                            : "bg-gray-100 border-gray-200 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : `${objetivo.color} text-white`
                          }`}
                        >
                          {objetivo.initial}
                        </div>
                        <span className="text-xs font-bold tracking-wide">
                          {objetivo.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Lista de rutinas con diseño profesional */}
            <div className="space-y-4">
              {rutinasLoading ? (
                <div className="flex flex-col items-center justify-center py-16 bg-gradient-to-br from-white to-blue-50/30 rounded-2xl border border-blue-100/50">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200"></div>
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent absolute top-0 left-0 animate-pulse"></div>
                  </div>
                  <p className="text-gray-600 mt-4 font-medium">Cargando rutinas...</p>
                  <p className="text-gray-400 text-sm mt-1">Preparando tus entrenamientos</p>
                </div>
              ) : filteredRutinas.length === 0 ? (
                <div className="bg-gradient-to-br from-white via-gray-50 to-blue-50/30 rounded-2xl border border-gray-200/50 shadow-lg">
                  <div className="text-center py-16 px-8">
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                      <Dumbbell className="h-10 w-10 text-blue-500" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">
                      {searchTerm || filterObjective !== "all" 
                        ? "No se encontraron rutinas" 
                        : "Tu biblioteca de rutinas está vacía"
                      }
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto leading-relaxed">
                      {searchTerm || filterObjective !== "all" 
                        ? "Prueba ajustando los filtros de búsqueda para encontrar lo que necesitas"
                        : "Comienza creando tu primera rutina personalizada para tus clientes"
                      }
                    </p>
                    <Button 
                      onClick={() => setActiveTab('create')} 
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-8 py-3 rounded-xl"
                    >
                      <Plus className="w-5 h-5 mr-2" />
                      Crear Primera Rutina
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Header with count and filter button - matching diet style */}
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {filteredRutinas.length} rutina{filteredRutinas.length !== 1 ? 's' : ''} encontrada{filteredRutinas.length !== 1 ? 's' : ''}
                    </h2>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-gray-600 border-gray-300"
                    >
                      <Filter className="w-4 h-4 mr-2" />
                      Filtrar
                    </Button>
                  </div>

                  {/* Contenedor con scroll para la lista de rutinas */}
                  <div className="max-h-[calc(100vh-320px)] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400"
                       style={{
                         scrollbarWidth: 'thin',
                         scrollbarColor: '#CBD5E0 #F7FAFC'
                       }}>
                    {/* Lista de rutinas */}

                  {filteredRutinas.map((rutina: Routine, index: number) => {
                    // Calcular usuarios asignados
                    const usuariosAsignados = (asignaciones as any[])
                      .filter((a: any) => a.rutinaId === rutina.id && a.activa)
                      .map((a: any) => {
                        const usuario = (usuarios as any[]).find((u: any) => u.id === a.usuarioId);
                        return usuario;
                      })
                      .filter(Boolean);

                    const totalEjercicios = rutina.ejercicios?.length || 0;
                    const diasEntrenamiento = rutina.ejercicios ? 
                      [...new Set(rutina.ejercicios.map((ej: any) => ej.dia))].length : 0;
                    const completudPorcentaje = Math.round((diasEntrenamiento / (rutina.duracionDias || 1)) * 100);

                    return (
                      <div
                        key={rutina.id}
                        className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300"
                      >
                        {/* Header compacto con gradiente */}
                        <div className="bg-gradient-to-r from-purple-500 via-purple-600 to-indigo-600 p-4 text-white relative overflow-hidden">
                          <div className="absolute inset-0 bg-black/10"></div>
                          <div className="relative">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div className="bg-white/20 backdrop-blur rounded-lg p-1.5">
                                  <Dumbbell className="w-4 h-4" />
                                </div>
                                <div className="bg-white/20 backdrop-blur rounded-full px-2 py-1">
                                  <span className="text-xs font-bold">
                                    {rutina.objetivo === 'tonificacion' ? 'Plan Quincenal Intensivo' : 
                                     rutina.objetivo === 'perdida_peso' ? 'Plan de Pérdida' :
                                     rutina.objetivo === 'fuerza' ? 'Plan de Fuerza' :
                                     'Plan de Entrenamiento'}
                                  </span>
                                </div>
                              </div>
                              
                              <div className="text-center bg-white/20 backdrop-blur rounded-lg px-2 py-1">
                                <div className="text-lg font-bold">{usuariosAsignados.length}</div>
                                <div className="text-xs opacity-90">usuario{usuariosAsignados.length !== 1 ? 's' : ''}</div>
                              </div>
                            </div>
                            
                            <h3 className="font-bold text-lg mb-1 line-clamp-1">{rutina.nombre}</h3>
                            <p className="text-white/90 text-sm line-clamp-1">{rutina.descripcion || 'Rutina personalizada de entrenamiento'}</p>
                          </div>
                        </div>

                        {/* Estadísticas en cuadro compacto */}
                        <div className="p-4">
                          <div className="bg-gray-50 rounded-xl p-3 mb-4 border border-gray-200">
                            <div className="grid grid-cols-4 gap-3 divide-x divide-gray-300">
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600">{rutina.duracionDias || 15}</div>
                                <div className="text-xs text-gray-600">días total</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-green-600">{totalEjercicios}</div>
                                <div className="text-xs text-gray-600">ejercicios</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-orange-600">{diasEntrenamiento}/3</div>
                                <div className="text-xs text-gray-600">días base</div>
                              </div>
                              <div className="text-center">
                                <div className="text-lg font-bold text-purple-600">{completudPorcentaje}%</div>
                                <div className="text-xs text-gray-600">completud</div>
                              </div>
                            </div>
                          </div>

                          {/* Descripción compacta */}
                          <p className="text-gray-700 text-sm mb-3 leading-relaxed">
                            Rutina de {rutina.nivelDificultad} diseñada para {
                              rutina.objetivo === 'tonificacion' ? 'tonificación muscular' : 
                              rutina.objetivo === 'perdida_peso' ? 'pérdida de peso' :
                              rutina.objetivo === 'fuerza' ? 'desarrollo de fuerza' :
                              rutina.objetivo.replace('_', ' ')
                            } con {rutina.tiempoEstimado} minutos por sesión
                          </p>

                          {/* Indicadores de progreso semanal compactos */}
                          <div className="flex justify-between items-center mb-4">
                            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day, index) => {
                              const hasWorkout = rutina.ejercicios?.some((ej: any) => (ej.dia - 1) % 7 === index);
                              return (
                                <div
                                  key={day}
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                    hasWorkout 
                                      ? 'bg-purple-500 text-white' 
                                      : 'bg-gray-200 text-gray-500'
                                  }`}
                                >
                                  {day}
                                </div>
                              );
                            })}
                          </div>

                          {/* Miembros asignados compactos */}
                          {usuariosAsignados.length > 0 && (
                            <div className="mb-3">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-gray-700">Miembros asignados:</span>
                                <span className="text-sm text-gray-500">{usuariosAsignados.length} usuario{usuariosAsignados.length !== 1 ? 's' : ''}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {usuariosAsignados.slice(0, 3).map((usuario: any) => (
                                  <div
                                    key={usuario.id}
                                    className="w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold"
                                  >
                                    {usuario.nombre.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                                  </div>
                                ))}
                                {usuariosAsignados.length > 3 && (
                                  <div className="w-7 h-7 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 text-xs font-bold">
                                    +{usuariosAsignados.length - 3}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Badges compactos */}
                          <div className="flex gap-1 mb-3">
                            <div className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs font-medium">
                              {rutina.duracionDias === 30 ? 'Plan Mensual' : 
                               rutina.duracionDias === 15 ? 'Plan Quincenal' : 
                               `Plan ${rutina.duracionDias} días`}
                            </div>
                            <div className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-medium">
                              {rutina.nivelDificultad.charAt(0).toUpperCase() + rutina.nivelDificultad.slice(1)}
                            </div>
                            <div className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">
                              {rutina.tiempoEstimado} min/sesión
                            </div>
                          </div>

                          {/* Botones de acción compactos */}
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 text-xs h-8"
                              onClick={() => {
                                setSelectedRoutine(rutina);
                                setShowCalendarDialog(true);
                              }}
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              Ver
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 text-xs h-8"
                              onClick={() => {
                                setEditingRoutine(rutina);
                                const formData = {
                                  nombre: rutina.nombre || "",
                                  descripcion: rutina.descripcion || "",
                                  objetivo: rutina.objetivo || "general",
                                  nivelDificultad: rutina.nivelDificultad || "principiante",
                                  duracionDias: rutina.duracionDias || 15,
                                  diasPorSemana: rutina.diasPorSemana || 3,
                                  tiempoEstimado: rutina.tiempoEstimado || 45,
                                  equipoNecesario: rutina.equipoNecesario || [],
                                  notasAdicionales: rutina.notasAdicionales || ""
                                };
                                rutinaForm.reset(formData);
                                setTimeout(() => {
                                  rutinaForm.setValue("duracionDias", rutina.duracionDias || 15, {
                                    shouldValidate: true,
                                    shouldDirty: false,
                                    shouldTouch: false
                                  });
                                }, 100);
                                if (rutina.ejercicios) {
                                  const ejerciciosSemanales = rutina.ejercicios
                                    .filter((e: any) => e.dia <= 7)
                                    .map((e: any) => ({
                                      ...e,
                                      dia: e.dia <= 7 ? e.dia : ((e.dia - 1) % 7) + 1
                                    }));
                                  setDayExercises(ejerciciosSemanales);
                                  const uniqueDays = Array.from(new Set(ejerciciosSemanales.map((e: any) => e.dia)));
                                  setSelectedTrainingDays(uniqueDays.sort((a, b) => a - b));
                                  if (uniqueDays.length > 0) {
                                    setSelectedDay(Math.min(...uniqueDays));
                                  }
                                }
                                setActiveTab('create');
                              }}
                            >
                              <Edit className="w-3 h-3 mr-1" />
                              Editar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 text-xs h-8 text-red-600 hover:bg-red-50"
                              onClick={() => {
                                setSelectedRoutineForDelete(rutina);
                                setShowDeleteDialog(true);
                              }}
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Borrar
                            </Button>
                          </div>

                          {/* Botón de asignar compacto */}
                          <Button
                            className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold py-2 rounded-xl mt-3 h-9"
                            onClick={() => {
                              setSelectedRoutine(rutina);
                              setShowAssignDialog(true);
                            }}
                          >
                            <Users className="w-4 h-4 mr-2" />
                            Asignar a Usuarios
                          </Button>

                          {/* Información de fecha compacta */}
                          <div className="flex justify-between items-center mt-2 text-xs text-gray-400">
                            <span>{new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
                            <span>ID: {rutina.id}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab de Crear Ejercicio */}
          <TabsContent value="create-exercise" className="space-y-0">
            {/* Formulario de creación de ejercicio */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200/50 overflow-hidden">
              <div className="p-4 sm:p-6">
                <Form {...ejercicioForm}>
                  <form onSubmit={ejercicioForm.handleSubmit(onSubmitEjercicio)} className="space-y-6 sm:space-y-8">
                    {/* Información básica del ejercicio */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Información Básica</h4>
                        <p className="text-sm text-gray-600">Define los detalles principales del ejercicio</p>
                      </div>

                      <div className="space-y-4">
                        <FormField
                          control={ejercicioForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nombre del ejercicio</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Ej: Press de banca con barra" 
                                  {...field} 
                                  className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={ejercicioForm.control}
                            name="categoria"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-700 font-medium">Categoría</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400">
                                      <SelectValue placeholder="Selecciona categoría" />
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

                          <FormField
                            control={ejercicioForm.control}
                            name="tipoEjercicio"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-700 font-medium">Tipo de ejercicio</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400">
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
                        </div>

                        <FormField
                          control={ejercicioForm.control}
                          name="nivelDificultad"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nivel de dificultad</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400">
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
                          control={ejercicioForm.control}
                          name="descripcion"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Descripción</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Breve descripción del ejercicio..." 
                                  {...field} 
                                  className="min-h-24 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Instrucciones detalladas */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Instrucciones de Ejecución</h4>
                        <p className="text-sm text-gray-600">Describe paso a paso cómo realizar el ejercicio</p>
                      </div>

                      <FormField
                        control={ejercicioForm.control}
                        name="instrucciones"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700 font-medium">Instrucciones paso a paso</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="1. Posición inicial...&#10;2. Ejecución del movimiento...&#10;3. Consejos importantes..." 
                                {...field} 
                                className="min-h-32 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Multimedia unificada */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Contenido Multimedia</h4>
                        <p className="text-sm text-gray-600">Agrega imágenes o videos demostrativos (opcional)</p>
                        
                        {/* Alerta sobre duración de videos */}
                        <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-xs font-bold">!</span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-amber-800">
                                ⚠️ Los videos deben durar máximo 40 segundos
                              </p>
                              <p className="text-xs text-amber-700 mt-1">
                                Videos más largos pueden afectar el rendimiento de la aplicación
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Mostrar multimedia existente al editar */}
                        {editingExercise && (editingExercise.imagenUrl || editingExercise.videoUrl) && !ejercicioForm.watch('mediaFile') && (
                          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                                {editingExercise.videoUrl ? <Video className="w-4 h-4 text-white" /> : <ImageIcon className="w-4 h-4 text-white" />}
                              </div>
                              <h5 className="font-semibold text-blue-900">
                                {editingExercise.videoUrl ? 'Video actual' : 'Imagen actual'}
                              </h5>
                            </div>
                            
                            <div className="relative bg-white rounded-lg overflow-hidden">
                              {editingExercise.videoUrl ? (
                                <video 
                                  src={editingExercise.videoUrl} 
                                  controls 
                                  className="w-full h-48 object-cover"
                                />
                              ) : (
                                <img 
                                  src={editingExercise.imagenUrl} 
                                  alt="Imagen actual" 
                                  className="w-full h-48 object-cover"
                                />
                              )}
                            </div>
                            
                            <p className="text-xs text-blue-700 mt-2">
                              Subir un nuevo archivo reemplazará el contenido actual
                            </p>
                          </div>
                        )}

                        {/* Área de subida unificada */}
                        <div className="space-y-3">
                          <Label className="text-gray-700 font-medium">Archivo multimedia</Label>
                          
                          {!ejercicioForm.watch('mediaFile') && !(editingExercise && (editingExercise.imagenUrl || editingExercise.videoUrl)) ? (
                            <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 bg-gradient-to-br from-gray-50 to-blue-50/30">
                              {/* Inputs ocultos */}
                              <input
                                id="image-upload"
                                type="file"
                                accept="image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  const isImage = file.type.startsWith('image/');

                                  if (!isImage) {
                                    toast({
                                      title: "Archivo no válido",
                                      description: "Solo se permiten imágenes",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  // Validar tamaño
                                  const maxSize = 10 * 1024 * 1024;
                                  if (file.size > maxSize) {
                                    toast({
                                      title: "Archivo muy grande",
                                      description: "La imagen no puede superar 10MB",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }
                                  
                                  ejercicioForm.setValue('mediaFile', file);
                                  ejercicioForm.setValue('mediaType', 'image');
                                  
                                  const reader = new FileReader();
                                  reader.onload = (e) => {
                                    const preview = e.target?.result as string;
                                    ejercicioForm.setValue('imagenUrl', preview);
                                    ejercicioForm.setValue('videoUrl', '');
                                  };
                                  reader.readAsDataURL(file);
                                }}
                                className="hidden"
                              />
                              
                              <input
                                id="video-upload"
                                type="file"
                                accept="video/*,video/mp4,video/mov,video/avi,video/quicktime"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  const isVideo = file.type.startsWith('video/');

                                  if (!isVideo) {
                                    toast({
                                      title: "Archivo no válido",
                                      description: "Solo se permiten videos",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  // Validar tamaño
                                  const maxSize = 50 * 1024 * 1024;
                                  if (file.size > maxSize) {
                                    toast({
                                      title: "Archivo muy grande",
                                      description: "El video no puede superar 50MB",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  // Validar duración del video
                                  const videoElement = document.createElement('video');
                                  videoElement.preload = 'metadata';
                                  
                                  videoElement.onloadedmetadata = () => {
                                    URL.revokeObjectURL(videoElement.src);
                                    
                                    if (videoElement.duration > 40) {
                                      toast({
                                        title: "Video muy largo",
                                        description: "El video no puede durar más de 40 segundos",
                                        variant: "destructive"
                                      });
                                      e.target.value = "";
                                      return;
                                    }
                                    
                                    // Si pasa la validación, procesar el archivo
                                    ejercicioForm.setValue('mediaFile', file);
                                    ejercicioForm.setValue('mediaType', 'video');
                                    ejercicioForm.setValue('videoDuration', videoElement.duration);
                                    
                                    const reader = new FileReader();
                                    reader.onload = (e) => {
                                      const preview = e.target?.result as string;
                                      ejercicioForm.setValue('videoUrl', preview);
                                      ejercicioForm.setValue('imagenUrl', '');
                                    };
                                    reader.readAsDataURL(file);
                                  };
                                  
                                  videoElement.onerror = () => {
                                    URL.revokeObjectURL(videoElement.src);
                                    toast({
                                      title: "Error al cargar video",
                                      description: "No se pudo procesar el archivo de video",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                  };
                                  
                                  videoElement.src = URL.createObjectURL(file);
                                }}
                                className="hidden"
                              />

                              <div className="text-center mb-6">
                                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                                  <Camera className="w-8 h-8 text-white" />
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">Agregar contenido multimedia</h3>
                                <p className="text-gray-600 text-sm">Selecciona el tipo de archivo que deseas agregar</p>
                              </div>
                              
                              {/* Botones separados para imagen y video */}
                              <div className="grid grid-cols-2 gap-4">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const input = document.getElementById("image-upload") as HTMLInputElement;
                                    if (input) input.click();
                                  }}
                                  className="flex flex-col items-center gap-2 p-4 rounded-xl bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-300 transition-all duration-200 group"
                                >
                                  <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                                    <ImageIcon className="w-6 h-6 text-white" />
                                  </div>
                                  <div className="text-center">
                                    <div className="font-semibold text-blue-900 text-sm">Imagen</div>
                                    <div className="text-blue-700 text-xs">JPG, PNG, WEBP</div>
                                    <div className="text-blue-600 text-xs">Hasta 10MB</div>
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const input = document.getElementById("video-upload") as HTMLInputElement;
                                    if (input) input.click();
                                  }}
                                  className="flex flex-col items-center gap-2 p-4 rounded-xl bg-purple-50 hover:bg-purple-100 border-2 border-purple-200 hover:border-purple-300 transition-all duration-200 group"
                                >
                                  <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                                    <Video className="w-6 h-6 text-white" />
                                  </div>
                                  <div className="text-center">
                                    <div className="font-semibold text-purple-900 text-sm">Video</div>
                                    <div className="text-purple-700 text-xs">MP4, MOV, AVI</div>
                                    <div className="text-purple-600 text-xs">Hasta 50MB</div>
                                    <div className="text-purple-600 text-xs font-medium">⚠️ Máximo 40 segundos</div>
                                  </div>
                                </button>
                              </div>
                              
                              <div className="text-center mt-4">
                                <p className="text-xs text-gray-500">
                                  Galería, cámara o archivos del dispositivo
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 bg-gray-50">
                              {/* Inputs ocultos para cambio */}
                              <input
                                id="image-upload-change"
                                type="file"
                                accept="image/*,image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  const isImage = file.type.startsWith('image/');

                                  if (!isImage) {
                                    toast({
                                      title: "Archivo no válido",
                                      description: "Solo se permiten imágenes",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  const maxSize = 10 * 1024 * 1024;
                                  if (file.size > maxSize) {
                                    toast({
                                      title: "Archivo muy grande",
                                      description: "La imagen no puede superar 10MB",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }
                                  
                                  ejercicioForm.setValue('mediaFile', file);
                                  ejercicioForm.setValue('mediaType', 'image');
                                  
                                  const reader = new FileReader();
                                  reader.onload = (e) => {
                                    const preview = e.target?.result as string;
                                    ejercicioForm.setValue('imagenUrl', preview);
                                    ejercicioForm.setValue('videoUrl', '');
                                  };
                                  reader.readAsDataURL(file);
                                }}
                                className="hidden"
                              />
                              
                              <input
                                id="video-upload-change"
                                type="file"
                                accept="video/*,video/mp4,video/mov,video/avi,video/quicktime"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  const isVideo = file.type.startsWith('video/');

                                  if (!isVideo) {
                                    toast({
                                      title: "Archivo no válido",
                                      description: "Solo se permiten videos",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  const maxSize = 50 * 1024 * 1024;
                                  if (file.size > maxSize) {
                                    toast({
                                      title: "Archivo muy grande",
                                      description: "El video no puede superar 50MB",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  // Validar duración del video
                                  const videoElement = document.createElement('video');
                                  videoElement.preload = 'metadata';
                                  
                                  videoElement.onloadedmetadata = () => {
                                    URL.revokeObjectURL(videoElement.src);
                                    
                                    if (videoElement.duration > 40) {
                                      toast({
                                        title: "Video muy largo",
                                        description: "El video no puede durar más de 40 segundos",
                                        variant: "destructive"
                                      });
                                      e.target.value = "";
                                      return;
                                    }
                                    
                                    // Si pasa la validación, procesar el archivo
                                    ejercicioForm.setValue('mediaFile', file);
                                    ejercicioForm.setValue('mediaType', 'video');
                                    ejercicioForm.setValue('videoDuration', videoElement.duration);
                                    
                                    const reader = new FileReader();
                                    reader.onload = (e) => {
                                      const preview = e.target?.result as string;
                                      ejercicioForm.setValue('videoUrl', preview);
                                      ejercicioForm.setValue('imagenUrl', '');
                                    };
                                    reader.readAsDataURL(file);
                                  };
                                  
                                  videoElement.onerror = () => {
                                    URL.revokeObjectURL(videoElement.src);
                                    toast({
                                      title: "Error al cargar video",
                                      description: "No se pudo procesar el archivo de video",
                                      variant: "destructive"
                                    });
                                    e.target.value = "";
                                  };
                                  
                                  videoElement.src = URL.createObjectURL(file);
                                }}
                                className="hidden"
                              />

                              <div className="text-center mb-4">
                                <div className="flex items-center justify-center gap-2 text-gray-700 mb-2">
                                  <Camera className="w-5 h-5" />
                                  <span className="font-medium">Cambiar archivo multimedia</span>
                                </div>
                                <p className="text-gray-600 text-sm">Selecciona un nuevo tipo de archivo</p>
                              </div>
                              
                              {/* Botones separados para cambiar imagen y video */}
                              <div className="grid grid-cols-2 gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const input = document.getElementById("image-upload-change") as HTMLInputElement;
                                    if (input) input.click();
                                  }}
                                  className="flex flex-col items-center gap-2 p-3 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 transition-all duration-200 group"
                                >
                                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                                    <ImageIcon className="w-4 h-4 text-white" />
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium text-blue-900 text-xs">Imagen</div>
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const input = document.getElementById("video-upload-change") as HTMLInputElement;
                                    if (input) input.click();
                                  }}
                                  className="flex flex-col items-center gap-2 p-3 rounded-lg bg-purple-50 hover:bg-purple-100 border border-purple-200 hover:border-purple-300 transition-all duration-200 group"
                                >
                                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                                    <Video className="w-4 h-4 text-white" />
                                  </div>
                                  <div className="text-center">
                                    <div className="font-medium text-purple-900 text-xs">Video</div>
                                    <div className="text-purple-600 text-xs font-medium">⚠️ Máx. 40 seg</div>
                                  </div>
                                </button>
                              </div>
                              

                            </div>
                          )}

                          {/* Vista previa del archivo nuevo */}
                          {ejercicioForm.watch('mediaFile') && (
                            <div className="relative bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                              <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-4 py-3 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                                      {ejercicioForm.watch('mediaType') === 'video' ? 
                                        <Video className="w-4 h-4 text-white" /> : 
                                        <ImageIcon className="w-4 h-4 text-white" />
                                      }
                                    </div>
                                    <div>
                                      <h5 className="font-semibold text-green-900">
                                        {ejercicioForm.watch('mediaType') === 'video' ? 'Video seleccionado' : 'Imagen seleccionada'}
                                      </h5>
                                      <p className="text-xs text-green-700">
                                        {ejercicioForm.watch('mediaFile')?.name} ({(ejercicioForm.watch('mediaFile')?.size / 1024 / 1024).toFixed(1)} MB)
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      ejercicioForm.setValue('mediaFile', null);
                                      ejercicioForm.setValue('mediaType', null);
                                      ejercicioForm.setValue('videoUrl', editingExercise?.videoUrl || '');
                                      ejercicioForm.setValue('imagenUrl', editingExercise?.imagenUrl || '');
                                      const input1 = document.getElementById('media-upload') as HTMLInputElement;
                                      const input2 = document.getElementById('media-upload-change') as HTMLInputElement;
                                      if (input1) input1.value = "";
                                      if (input2) input2.value = "";
                                    }}
                                    className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              
                              <div className="p-4">
                                {ejercicioForm.watch('mediaType') === 'video' ? (
                                  <video 
                                    src={ejercicioForm.watch('videoUrl')} 
                                    controls 
                                    className="w-full h-48 object-cover rounded-lg"
                                  />
                                ) : (
                                  <img 
                                    src={ejercicioForm.watch('imagenUrl')} 
                                    alt="Vista previa" 
                                    className="w-full h-48 object-cover rounded-lg"
                                  />
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                        

                      </div>
                    </div>

                    {/* Botones de acción profesionales */}
                    <div className="pt-6 border-t border-gray-100">
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                          onClick={() => {
                            console.log("Cancelando/Limpiando formulario de ejercicio...");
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
                            const mediaInput = document.getElementById('media-upload') as HTMLInputElement;
                            const mediaInputChange = document.getElementById('media-upload-change') as HTMLInputElement;
                            if (mediaInput) mediaInput.value = "";
                            if (mediaInputChange) mediaInputChange.value = "";
                            
                            // Si estamos editando, cancelar y volver a la lista
                            // Si estamos creando, solo limpiar pero quedarse en crear
                            if (editingExercise) {
                              setActiveTab('exercises');
                            }
                          }}
                          className="flex flex-col items-center gap-3 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 border-2 border-gray-200 hover:border-gray-300 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="w-12 h-12 bg-gray-500 rounded-lg flex items-center justify-center group-hover:bg-gray-600 transition-colors">
                            <X className="w-6 h-6 text-white" />
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-gray-900 text-sm">{editingExercise ? "Cancelar" : "Limpiar"}</div>
                            <div className="text-gray-600 text-xs">{editingExercise ? "Volver a la lista" : "Borrar campos"}</div>
                          </div>
                        </button>

                        <button
                          type="submit"
                          disabled={createEjercicioMutation.isPending || updateEjercicioMutation.isPending}
                          className="flex flex-col items-center gap-3 p-4 rounded-xl bg-green-50 hover:bg-green-100 border-2 border-green-200 hover:border-green-300 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center group-hover:bg-green-600 transition-colors">
                            {(createEjercicioMutation.isPending || updateEjercicioMutation.isPending) ? (
                              <div className="animate-spin rounded-full h-6 w-6 border-2 border-white/30 border-t-white"></div>
                            ) : editingExercise ? (
                              <Edit className="w-6 h-6 text-white" />
                            ) : (
                              <Plus className="w-6 h-6 text-white" />
                            )}
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-green-900 text-sm">
                              {(createEjercicioMutation.isPending || updateEjercicioMutation.isPending) 
                                ? (editingExercise ? "Actualizando..." : "Creando...")
                                : (editingExercise ? "Actualizar" : "Crear")
                              }
                            </div>
                            <div className="text-green-700 text-xs">
                              {editingExercise ? "Guardar cambios" : "Nuevo ejercicio"}
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  </form>
                </Form>
              </div>
            </div>
          </TabsContent>

          {/* Tab de Crear Rutina */}
          <TabsContent value="create" className="space-y-0">

            {/* Formulario principal */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200/50 overflow-hidden">
              <div className="p-4 sm:p-6">
                <Form {...rutinaForm}>
                  <form onSubmit={rutinaForm.handleSubmit(onSubmitRutina)} className="space-y-6 sm:space-y-8">
                    {/* Información básica */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Información Básica</h4>
                        <p className="text-sm text-gray-600">Define los detalles principales de tu rutina</p>
                      </div>

                      <div className="space-y-4">
                        <FormField
                          control={rutinaForm.control}
                          name="nombre"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nombre de la rutina</FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder="Ej: Rutina de Fuerza Principiante" 
                                  {...field} 
                                  className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={rutinaForm.control}
                            name="objetivo"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-gray-700 font-medium">Objetivo</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400">
                                      <SelectValue placeholder="Selecciona un objetivo" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="fuerza">Fuerza</SelectItem>
                                    <SelectItem value="hipertrofia">Hipertrofia</SelectItem>
                                    <SelectItem value="tonificacion">Tonificación</SelectItem>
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
                                <FormLabel className="text-gray-700 font-medium">Nivel de dificultad</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400">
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
                          control={rutinaForm.control}
                          name="tiempoEstimado"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Tiempo estimado por sesión (minutos)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="15" 
                                  max="120" 
                                  placeholder="45" 
                                  {...field}
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                  className="h-12 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Configuración del plan */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Configuración del Plan</h4>
                        <p className="text-sm text-gray-600">Establece la duración y días de entrenamiento</p>
                      </div>

                      <FormField
                        control={rutinaForm.control}
                        name="duracionDias"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-3">
                              <Calendar className="h-5 w-5 text-blue-500" />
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
                                  className={`p-3 sm:p-4 rounded-xl border-2 transition-all duration-300 ${
                                    field.value === 15
                                      ? "border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-700 shadow-lg scale-105"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:shadow-md"
                                  }`}
                                  onMouseEnter={() => {
                                    console.log("Duration field value:", field.value);
                                    console.log("Current form values:", rutinaForm.getValues());
                                  }}
                                >
                                  <div className="text-center">
                                    <div className="text-2xl sm:text-3xl font-bold mb-1">15</div>
                                    <div className="text-sm sm:text-base font-semibold mb-1">días</div>
                                    <div className="text-xs sm:text-sm opacity-75">2 semanas + 1</div>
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
                                  className={`p-3 sm:p-4 rounded-xl border-2 transition-all duration-300 ${
                                    field.value === 30
                                      ? "border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-700 shadow-lg scale-105"
                                      : "border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:shadow-md"
                                  }`}
                                >
                                  <div className="text-center">
                                    <div className="text-2xl sm:text-3xl font-bold mb-1">30</div>
                                    <div className="text-sm sm:text-base font-semibold mb-1">días</div>
                                    <div className="text-xs sm:text-sm opacity-75">4 semanas</div>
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
                            <FormLabel className="flex items-center gap-2 text-gray-700 font-medium mb-4">
                              <Calendar className="h-5 w-5 text-green-500" />
                              Días de Entrenamiento
                            </FormLabel>
                            <FormControl>
                              <div className="space-y-4">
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
                                        className={`p-3 sm:p-4 rounded-xl border-2 transition-all duration-300 text-center ${
                                          isSelected
                                            ? "border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 text-green-700 shadow-lg scale-105"
                                            : "border-gray-200 bg-white text-gray-700 hover:border-green-300 hover:shadow-md"
                                        }`}
                                      >
                                        <div className="text-sm font-bold">{dia.nombre}</div>
                                        <div className="text-xs mt-1 opacity-75 hidden sm:block">{dia.full}</div>
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="text-center p-3 bg-gray-50 rounded-xl">
                                  {selectedTrainingDays.length > 0 ? (
                                    <span className="font-medium text-green-700">
                                      ✓ {selectedTrainingDays.length} días seleccionados para entrenamiento
                                    </span>
                                  ) : (
                                    <span className="text-gray-600">Selecciona los días de entrenamiento</span>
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
                        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 sm:p-6">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
                              <Calendar className="w-5 h-5 text-white" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-bold text-blue-900 mb-2">
                                Cómo funciona tu plan de {rutinaForm.watch("duracionDias")} días
                              </h4>
                              <div className="text-sm text-blue-800 space-y-2">
                                <p>
                                  • Crea ejercicios para cada día seleccionado ({selectedTrainingDays.map(d => getDayName(d)).join(", ")})
                                </p>
                                <p>
                                  • Tu plan semanal se duplicará automáticamente para completar los {rutinaForm.watch("duracionDias")} días
                                </p>
                                {rutinaForm.watch("duracionDias") === 15 && (
                                  <p className="font-semibold bg-blue-100 rounded-lg p-2">
                                    → Plan de 15 días: 2 semanas completas + 1 día adicional
                                  </p>
                                )}
                                {rutinaForm.watch("duracionDias") === 30 && (
                                  <p className="font-semibold bg-blue-100 rounded-lg p-2">
                                    → Plan de 30 días: 4 semanas completas con repetición del patrón semanal
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Descripción y notas */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1">Descripción y Notas</h4>
                        <p className="text-sm text-gray-600">Agrega información adicional sobre la rutina</p>
                      </div>

                      <FormField
                        control={rutinaForm.control}
                        name="descripcion"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-gray-700 font-medium">Descripción</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Describe los objetivos y características de esta rutina..." 
                                {...field} 
                                className="min-h-24 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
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
                            <FormLabel className="text-gray-700 font-medium">Notas adicionales</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Notas sobre calentamiento, enfriamiento, consejos..." 
                                {...field}
                                className="min-h-24 rounded-xl border-2 border-gray-200 focus:border-blue-400 transition-colors"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Calendario de ejercicios */}
                    <div className="space-y-6">
                      <div className="border-b border-gray-100 pb-4">
                        <h4 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
                          <Dumbbell className="w-5 h-5 text-purple-500" />
                          Ejercicios por día
                        </h4>
                        <p className="text-sm text-gray-600">Configura los ejercicios para cada día de entrenamiento</p>
                      </div>
                      
                      {selectedTrainingDays.length === 0 ? (
                        <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-blue-50/30 rounded-2xl border border-gray-200">
                          <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                          <h4 className="text-lg font-semibold text-gray-900 mb-2">Selecciona días de entrenamiento</h4>
                          <p className="text-gray-600">Primero selecciona los días de entrenamiento arriba para poder agregar ejercicios</p>
                        </div>
                      ) : (
                        <>
                          {/* Vista de calendario optimizada para móviles */}
                          <div className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-sm">
                            {/* Encabezados de días */}
                            <div className="grid grid-cols-7 bg-gradient-to-r from-gray-50 to-blue-50 border-b-2">
                              {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day, index) => (
                                <div key={day} className="p-1.5 sm:p-3 text-center text-xs sm:text-sm font-bold text-gray-700 border-r last:border-r-0 min-h-8">
                                  {day}
                                </div>
                              ))}
                            </div>
                            
                            {/* Días del calendario - Optimizado para móviles */}
                            <div className="grid grid-cols-7 gap-0.5 sm:gap-2 p-1 sm:p-2">
                              {[1, 2, 3, 4, 5, 6, 7].map((dayId) => {
                                const dayName = getDayName(dayId);
                                const isTrainingDay = selectedTrainingDays.includes(dayId);
                                const isSelectedDay = selectedDay === dayId;
                                const dayExerciseCount = dayExercises.filter(e => e.dia === dayId).length;
                                
                                return (
                                  <button
                                    key={dayId}
                                    className={`h-16 sm:h-24 p-1 sm:p-2 rounded-md sm:rounded-lg border transition-all duration-200 text-center hover:shadow-md flex flex-col justify-between relative overflow-hidden ${
                                      !isTrainingDay 
                                        ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-50'
                                        : isSelectedDay 
                                          ? 'border-blue-500 bg-blue-100 shadow-lg ring-1 ring-blue-200' 
                                          : 'border-green-400 bg-green-50 hover:border-green-500 hover:bg-green-100'
                                    }`}
                                    onClick={() => {
                                      if (isTrainingDay) {
                                        setSelectedDay(dayId);
                                      }
                                    }}
                                    disabled={!isTrainingDay}
                                  >
                                    {/* Número del día y nombre */}
                                    <div className="flex flex-col items-center">
                                      <span className={`text-xs sm:text-sm font-bold leading-none ${
                                        isSelectedDay 
                                          ? 'text-blue-700' 
                                          : isTrainingDay 
                                            ? 'text-green-700' 
                                            : 'text-gray-500'
                                      }`}>
                                        {dayId}
                                      </span>
                                      <span className="text-xs text-gray-500 font-medium hidden sm:block">
                                        {dayName.slice(0, 3)}
                                      </span>
                                    </div>
                                    
                                    {/* Estado del entrenamiento - Compacto para móvil */}
                                    <div className="flex-1 flex flex-col justify-center min-h-0">
                                      {isTrainingDay ? (
                                        dayExerciseCount > 0 ? (
                                          <div className="text-center">
                                            <div className="text-xs font-bold text-gray-800 leading-tight">
                                              {dayExerciseCount}
                                            </div>
                                            <div className="text-xs text-gray-600 leading-tight hidden sm:block">
                                              ejercicio{dayExerciseCount !== 1 ? 's' : ''}
                                            </div>
                                            {/* Indicador visual simple */}
                                            <div className="w-2 h-2 sm:w-full sm:h-1 bg-green-500 rounded-full sm:rounded mx-auto mt-1" />
                                          </div>
                                        ) : (
                                          <div className="text-center">
                                            <div className="text-xs text-gray-600 leading-tight">
                                              <span className="hidden sm:inline">Sin</span>
                                            </div>
                                            <div className="text-xs text-gray-500 leading-tight hidden sm:block">
                                              ejercicios
                                            </div>
                                            {/* Indicador simple para móvil */}
                                            <div className="w-2 h-2 sm:w-full sm:h-1 bg-gray-300 rounded-full sm:rounded mx-auto mt-1" />
                                          </div>
                                        )
                                      ) : (
                                        <div className="text-center">
                                          <div className="text-xs text-gray-400 leading-tight">
                                            <span className="hidden sm:inline">Descanso</span>
                                          </div>
                                          <div className="w-2 h-2 sm:w-full sm:h-1 bg-gray-200 rounded-full sm:rounded mx-auto mt-1" />
                                        </div>
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          
                          {/* Leyenda del calendario mejorada */}
                          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-xl border border-gray-200">
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-gradient-to-br from-green-100 to-emerald-100 border-2 border-green-300 rounded"></div>
                              <span className="text-gray-700 font-medium">Días de entrenamiento</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-gradient-to-br from-blue-100 to-indigo-100 border-2 border-blue-300 rounded"></div>
                              <span className="text-gray-700 font-medium">Día seleccionado</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 bg-gray-50 border-2 border-gray-200 rounded"></div>
                              <span className="text-gray-700 font-medium">Días de descanso</span>
                            </div>
                          </div>

                          {/* Botón para agregar ejercicios al día seleccionado */}
                          {selectedTrainingDays.includes(selectedDay) && (
                            <div className="flex justify-center">
                              <Button
                                type="button"
                                onClick={() => setShowExerciseSelector(true)}
                                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 px-6 py-3 rounded-xl"
                              >
                                <Plus className="w-5 h-5 mr-2" />
                                Agregar Ejercicio a {getDayName(selectedDay)}
                              </Button>
                            </div>
                          )}
                        </>
                      )}

                      {/* Lista de ejercicios del día mejorada */}
                      {selectedTrainingDays.length > 0 && (
                        <div className="space-y-4">
                          {!selectedTrainingDays.includes(selectedDay) ? (
                            <div className="text-center py-8 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl border border-yellow-200">
                              <Calendar className="mx-auto h-8 w-8 text-yellow-500 mb-3" />
                              <h4 className="font-semibold text-yellow-800 mb-1">Selecciona un día de entrenamiento</h4>
                              <p className="text-yellow-700 text-sm">Haz clic en uno de los días marcados en verde arriba</p>
                            </div>
                          ) : dayExercises.filter(e => e.dia === selectedDay).length === 0 ? (
                            <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200">
                              <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                              <h4 className="text-lg font-semibold text-gray-900 mb-2">No hay ejercicios para {getDayName(selectedDay)}</h4>
                              <p className="text-gray-600 mb-4">Comienza agregando ejercicios para este día</p>
                              <Button
                                type="button"
                                onClick={() => setShowExerciseSelector(true)}
                                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                              >
                                <Plus className="w-4 h-4 mr-2" />
                                Agregar Primer Ejercicio
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                                <h5 className="font-bold text-blue-900">Ejercicios para {getDayName(selectedDay)}</h5>
                                <Badge className="bg-blue-600 text-white">
                                  {dayExercises.filter(e => e.dia === selectedDay).length} ejercicios
                                </Badge>
                              </div>
                              
                              {dayExercises
                                .filter(e => e.dia === selectedDay)
                                .map((exercise, index) => {
                                  const dayExercisesForDay = dayExercises.filter(e => e.dia === selectedDay);
                                  const isFirst = index === 0;
                                  const isLast = index === dayExercisesForDay.length - 1;
                                  
                                  return (
                                    <Card key={index} className="border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-shadow duration-300">
                                      <CardContent className="p-4">
                                        <div className="flex items-center gap-4">
                                          {/* Drag handle y número de orden */}
                                          <div className="flex flex-col items-center gap-2">
                                            <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full text-white text-sm font-bold shadow-md">
                                              {index + 1}
                                            </div>
                                            <GripVertical className="w-4 h-4 text-gray-400" />
                                          </div>

                                          {/* Información del ejercicio */}
                                          <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                              <h4 className="font-bold text-gray-900">{exercise.ejercicio?.nombre}</h4>
                                              <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300">
                                                {getDayName(selectedDay)}
                                              </Badge>
                                            </div>
                                            <div className="text-sm text-gray-600 space-y-1">
                                              <div className="font-medium">
                                                📊 {exercise.series} series × {exercise.repeticiones} repeticiones
                                                {exercise.peso && ` • 🏋️ ${exercise.peso} kg`}
                                                {exercise.descanso && ` • ⏱️ ${exercise.descanso}s descanso`}
                                              </div>
                                              {exercise.notas && (
                                                <div className="text-xs text-gray-500 italic bg-gray-50 p-2 rounded-lg">
                                                  💡 {exercise.notas}
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          {/* Botones de reordenamiento */}
                                          <div className="flex flex-col gap-1">
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="sm"
                                              onClick={() => moveExerciseUp(index)}
                                              disabled={isFirst}
                                              className="h-8 w-8 p-0 border-gray-300 hover:border-blue-400"
                                            >
                                              <ChevronUp className="w-4 h-4" />
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="sm"
                                              onClick={() => moveExerciseDown(index)}
                                              disabled={isLast}
                                              className="h-8 w-8 p-0 border-gray-300 hover:border-blue-400"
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
                                            className="text-red-600 hover:text-red-700 hover:border-red-300 hover:bg-red-50 h-8 w-8 p-0"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </Button>
                                        </div>
                                      </CardContent>
                                    </Card>
                                  );
                                })
                              }
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Botones de acción profesionales estilo cuadrado */}
                    <div className="pt-6 border-t border-gray-100">
                      <div className="grid grid-cols-2 gap-4">
                        <button
                          type="button"
                          disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                          onClick={() => {
                            console.log("Limpiando formulario...");
                            rutinaForm.reset({
                              nombre: "",
                              descripcion: "",
                              objetivo: "general",
                              nivelDificultad: "principiante",
                              duracionDias: 15,
                              diasPorSemana: 0,
                              tiempoEstimado: 45,
                              equipoNecesario: [],
                              notasAdicionales: ""
                            });
                            setDayExercises([]);
                            setSelectedTrainingDays([]);
                            setSelectedDay(1);
                            setEditingRoutine(null);
                          }}
                          className="flex flex-col items-center gap-3 p-4 rounded-xl bg-gray-50 hover:bg-gray-100 border-2 border-gray-200 hover:border-gray-300 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="w-12 h-12 bg-gray-500 rounded-lg flex items-center justify-center group-hover:bg-gray-600 transition-colors">
                            <X className="w-6 h-6 text-white" />
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-gray-900 text-sm">{editingRoutine ? "Cancelar" : "Limpiar"}</div>
                            <div className="text-gray-600 text-xs">{editingRoutine ? "Volver a rutinas" : "Borrar campos"}</div>
                          </div>
                        </button>

                        <button
                          type="submit"
                          disabled={createRutinaMutation.isPending || updateRutinaMutation.isPending}
                          className="flex flex-col items-center gap-3 p-4 rounded-xl bg-blue-50 hover:bg-blue-100 border-2 border-blue-200 hover:border-blue-300 transition-all duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                            {(createRutinaMutation.isPending || updateRutinaMutation.isPending) ? (
                              <div className="animate-spin rounded-full h-6 w-6 border-2 border-white/30 border-t-white"></div>
                            ) : editingRoutine ? (
                              <Edit className="w-6 h-6 text-white" />
                            ) : (
                              <Plus className="w-6 h-6 text-white" />
                            )}
                          </div>
                          <div className="text-center">
                            <div className="font-semibold text-blue-900 text-sm">
                              {(createRutinaMutation.isPending || updateRutinaMutation.isPending) 
                                ? (editingRoutine ? "Actualizando..." : "Creando...")
                                : (editingRoutine ? "Actualizar" : "Crear")
                              }
                            </div>
                            <div className="text-blue-700 text-xs">
                              {editingRoutine ? "Guardar cambios" : "Nueva rutina"}
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  </form>
                </Form>
              </div>
            </div>
          </TabsContent>


        </Tabs>

        

        {/* Dialog profesional para vista detallada del ejercicio - Optimizado para móviles */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="w-full h-full max-w-none max-h-none sm:max-w-4xl sm:max-h-[90vh] sm:w-auto sm:h-auto overflow-hidden p-0 gap-0 border-0 shadow-2xl rounded-none sm:rounded-2xl m-0 sm:m-auto" hideCloseButton={true}>
            <div className="flex flex-col h-full sm:h-auto sm:max-h-[90vh]">
              {/* Header profesional con gradiente - Optimizado para móviles */}
              <div className="bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800 text-white relative overflow-hidden flex-shrink-0">
                {/* Safe area para dispositivos con notch */}
                <div className="pt-safe sm:pt-0">
                  <div className="absolute inset-0">
                    <div className="absolute top-0 right-0 w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-2xl sm:blur-3xl transform translate-x-6 sm:translate-x-8 -translate-y-6 sm:-translate-y-8"></div>
                    <div className="absolute bottom-0 left-0 w-16 h-16 sm:w-24 sm:h-24 bg-gradient-to-tr from-cyan-400/15 to-transparent rounded-full blur-xl sm:blur-2xl transform -translate-x-3 sm:-translate-x-4 translate-y-3 sm:translate-y-4"></div>
                  </div>

                  <div className="relative z-10 p-4 sm:p-6">
                    {/* Botón cerrar - Mejor posicionado para móvil */}
                    <div className="flex justify-between items-center mb-4 sm:mb-4">
                      <div className="w-10 h-10 sm:hidden"></div> {/* Spacer para centrar en móvil */}
                      <h1 className="text-lg sm:text-xl font-bold text-white text-center sm:hidden">Vista Previa</h1>
                      <button
                        onClick={() => setShowDetailModal(false)}
                        className="w-10 h-10 sm:w-12 sm:h-12 bg-white/15 hover:bg-white/25 rounded-xl sm:rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 backdrop-blur-sm border border-white/20 touch-manipulation"
                      >
                        <X className="w-5 h-5 sm:w-6 sm:h-6 text-white drop-shadow-sm" />
                      </button>
                    </div>

                    {/* Header del ejercicio - Responsivo */}
                    <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                      <div className="w-14 h-14 sm:w-20 sm:h-20 bg-gradient-to-br from-white/25 to-white/10 backdrop-blur-sm rounded-2xl sm:rounded-3xl flex items-center justify-center text-white font-bold text-lg sm:text-2xl shadow-2xl border border-white/20 flex-shrink-0">
                        {selectedExercise ? getInitial(selectedExercise.nombre) : "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-lg sm:text-2xl font-bold text-white mb-2 sm:mb-3 leading-tight">
                          {selectedExercise?.nombre}
                        </h2>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                          <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-white/20 backdrop-blur-sm text-white rounded-full text-xs font-semibold border border-white/30">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-white/80"></div>
                            <span className="truncate">{selectedExercise?.categoria}</span>
                          </div>
                          <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-white/20 backdrop-blur-sm text-white rounded-full text-xs font-semibold border border-white/30">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-white/80"></div>
                            <span className="truncate">{selectedExercise?.nivelDificultad}</span>
                          </div>
                          <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-white/20 backdrop-blur-sm text-white rounded-full text-xs font-semibold border border-white/30">
                            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-white/80"></div>
                            <span className="truncate">{selectedExercise?.tipoEjercicio}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Indicadores de multimedia - Compactos para móvil */}
                    {(selectedExercise?.videoUrl || selectedExercise?.imagenUrl) && (
                      <div className="flex items-center gap-3 sm:gap-4 text-white/90">
                        {selectedExercise?.videoUrl && (
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-lg flex items-center justify-center">
                              <Video className="w-3 h-3 sm:w-4 sm:h-4" />
                            </div>
                            <span className="text-xs sm:text-sm font-medium">Video</span>
                          </div>
                        )}
                        {selectedExercise?.imagenUrl && (
                          <div className="flex items-center gap-1.5 sm:gap-2">
                            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-white/20 rounded-lg flex items-center justify-center">
                              <ImageIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                            </div>
                            <span className="text-xs sm:text-sm font-medium">Imagen</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Contenido principal con scroll - Optimizado para móviles */}
              <div className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-50 to-white pb-safe">
                <div className="grid lg:grid-cols-4 gap-4 sm:gap-6 p-3 sm:p-6">
                  {/* Contenido principal - Multimedia e información */}
                  <div className="lg:col-span-3 space-y-4 sm:space-y-6">
                    {/* Multimedia Section - Optimizada para móviles */}
                    {(selectedExercise?.videoUrl || selectedExercise?.imagenUrl) && (
                      <div className="space-y-3 sm:space-y-4">
                        {selectedExercise?.videoUrl && (
                          <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
                            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200/50">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg sm:rounded-xl flex items-center justify-center">
                                  <Video className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                                </div>
                                <h3 className="font-bold text-gray-900 text-sm sm:text-base">Video demostrativo</h3>
                              </div>
                            </div>
                            <div className="p-3 sm:p-4">
                              <div className="relative bg-black rounded-lg sm:rounded-xl overflow-hidden shadow-lg">
                                <video 
                                  className="w-full h-auto max-h-48 sm:max-h-80 object-cover"
                                  src={selectedExercise.videoUrl}
                                  controls
                                  preload="metadata"
                                  poster=""
                                  playsInline
                                >
                                  Tu navegador no soporta video.
                                </video>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {selectedExercise?.imagenUrl && (
                          <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
                            <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200/50">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg sm:rounded-xl flex items-center justify-center">
                                  <ImageIcon className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                                </div>
                                <h3 className="font-bold text-gray-900 text-sm sm:text-base">Imagen de referencia</h3>
                              </div>
                            </div>
                            <div className="p-3 sm:p-4">
                              <div className="relative rounded-lg sm:rounded-xl overflow-hidden shadow-lg">
                                <img 
                                  src={selectedExercise.imagenUrl} 
                                  alt={selectedExercise.nombre}
                                  className="w-full h-auto max-h-48 sm:max-h-80 object-cover"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Descripción - Optimizada para móviles */}
                    {selectedExercise?.descripcion && (
                      <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200/50">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-lg sm:rounded-xl flex items-center justify-center">
                              <Info className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm sm:text-base">Descripción</h3>
                          </div>
                        </div>
                        <div className="p-3 sm:p-4">
                          <p className="text-gray-700 leading-relaxed text-sm sm:text-base">{selectedExercise.descripcion}</p>
                        </div>
                      </div>
                    )}

                    {/* Detalles del ejercicio - Optimizados para móviles */}
                    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
                      <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200/50">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-gray-500 to-slate-600 rounded-lg sm:rounded-xl flex items-center justify-center">
                            <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                          </div>
                          <h3 className="font-bold text-gray-900 text-sm sm:text-base">Información adicional</h3>
                        </div>
                      </div>
                      <div className="p-3 sm:p-4">
                        <div className="grid grid-cols-1 gap-3 sm:gap-4">
                          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-blue-200/50">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2">
                              <div className="w-5 h-5 sm:w-6 sm:h-6 bg-blue-500 rounded-lg flex items-center justify-center">
                                <Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                              </div>
                              <span className="text-xs sm:text-sm font-semibold text-blue-800">Fecha de creación</span>
                            </div>
                            <p className="text-blue-700 font-medium text-sm sm:text-base">
                              {selectedExercise?.createdAt 
                                ? new Date(selectedExercise.createdAt).toLocaleDateString('es-ES', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                  })
                                : "No disponible"
                              }
                            </p>
                          </div>
                          
                          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-green-200/50">
                            <div className="flex items-center gap-2 sm:gap-3 mb-2">
                              <div className="w-5 h-5 sm:w-6 sm:h-6 bg-green-500 rounded-lg flex items-center justify-center">
                                <CheckCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                              </div>
                              <span className="text-xs sm:text-sm font-semibold text-green-800">Estado</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${selectedExercise?.activo ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                              <span className={`font-medium text-sm sm:text-base ${selectedExercise?.activo ? 'text-green-700' : 'text-gray-600'}`}>
                                {selectedExercise?.activo ? "Activo" : "Inactivo"}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Panel lateral con botones de acción - Ordenados y compactos */}
                  <div className="lg:col-span-1">
                    <div className="bg-white rounded-xl sm:rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden sticky top-6">
                      <div className="bg-gradient-to-r from-orange-50 to-amber-50 px-3 sm:px-4 py-2 sm:py-3 border-b border-gray-200/50">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg sm:rounded-xl flex items-center justify-center">
                            <FileText className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                          </div>
                          <h3 className="font-bold text-gray-900 text-sm sm:text-base">Acciones</h3>
                        </div>
                      </div>
                      <div className="p-3 sm:p-4 space-y-3">
                        {/* Botones de acción compactos */}
                        <Button
                          onClick={() => handleEditExercise(selectedExercise)}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-amber-50 border-2 border-amber-200 hover:border-amber-400 text-amber-700 hover:text-amber-800 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105"
                        >
                          <Edit className="w-4 h-4" />
                          <span className="font-medium text-sm">Editar Ejercicio</span>
                        </Button>
                        
                        <Button
                          onClick={() => {
                            if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
                              deleteEjercicioMutation.mutate(selectedExercise.id);
                              setShowDetailModal(false);
                            }
                          }}
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-red-50 border-2 border-red-200 hover:border-red-400 text-red-700 hover:text-red-800 rounded-lg shadow-sm hover:shadow-md transition-all duration-300 transform hover:scale-105"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="font-medium text-sm">Eliminar</span>
                        </Button>

                        {/* Instrucciones en el panel lateral */}
                        {selectedExercise?.instrucciones && (
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <h4 className="font-semibold text-gray-900 text-sm mb-2 flex items-center gap-2">
                              <FileText className="w-4 h-4 text-orange-600" />
                              Instrucciones
                            </h4>
                            <div className="bg-gradient-to-br from-orange-50/50 to-amber-50/50 rounded-lg p-3 border border-orange-200/30 max-h-64 overflow-y-auto">
                              <p className="text-gray-700 leading-relaxed whitespace-pre-line text-xs">
                                {selectedExercise.instrucciones}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal profesional de selección de ejercicios */}
        <Dialog open={showExerciseSelector} onOpenChange={setShowExerciseSelector}>
          <DialogContent className="w-full h-full max-w-none max-h-none sm:max-w-6xl sm:h-auto sm:max-h-[95vh] p-0 gap-0 bg-white border-0 shadow-2xl sm:rounded-2xl overflow-hidden fixed inset-0 sm:relative sm:inset-auto">
            {/* Header profesional */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Dumbbell className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-white">
                      Seleccionar Ejercicio
                    </DialogTitle>
                    <p className="text-blue-100 text-sm">
                      Elige un ejercicio para {getDayName(selectedDay)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contenido principal */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Barra de búsqueda y filtros */}
              <div className="p-6 bg-gray-50 border-b space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar ejercicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 h-12 bg-white border-gray-200 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Filtros de categorías con scroll horizontal optimizado */}
                <div className="relative">
                  {/* Indicador de scroll izquierdo */}
                  <div className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-gray-50 to-transparent z-10 pointer-events-none"></div>
                  
                  {/* Indicador de scroll derecho */}
                  <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-gray-50 to-transparent z-10 pointer-events-none"></div>
                  
                  {/* Contenedor de scroll horizontal */}
                  <div className="overflow-x-auto scrollbar-hide pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <div className="flex gap-2 min-w-max px-4">
                      <button
                        onClick={() => setCategoryFilter("all")}
                        className={`flex items-center gap-2 py-2 px-3 rounded-xl border-2 transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 min-w-fit ${
                          categoryFilter === "all"
                            ? "bg-gradient-to-br from-blue-500 to-indigo-600 border-white/30 text-white shadow-lg transform scale-105"
                            : "bg-white/80 border-gray-200/60 text-gray-700 hover:bg-white hover:border-gray-300/80 shadow-sm hover:shadow-md"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 flex-shrink-0 ${
                            categoryFilter === "all"
                              ? "bg-white/25 text-white shadow-md"
                              : "bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm"
                          }`}
                        >
                          T
                        </div>
                        <span className={`text-xs font-bold leading-tight whitespace-nowrap ${
                          categoryFilter === "all" ? "text-white" : "text-gray-700"
                        }`}>
                          TODOS
                        </span>
                      </button>
                      {[
                        { id: "pecho", label: "PECHO", initial: "P", gradient: "from-red-400 to-red-600" },
                        { id: "espalda", label: "ESPALDA", initial: "E", gradient: "from-green-400 to-green-600" },
                        { id: "hombros", label: "HOMBROS", initial: "H", gradient: "from-yellow-400 to-yellow-600" },
                        { id: "biceps", label: "BÍCEPS", initial: "B", gradient: "from-blue-400 to-blue-600" },
                        { id: "triceps", label: "TRÍCEPS", initial: "T", gradient: "from-purple-400 to-purple-600" },
                        { id: "cuadriceps", label: "CUÁDRI", initial: "C", gradient: "from-orange-400 to-orange-600" },
                        { id: "gluteos", label: "GLÚTEOS", initial: "G", gradient: "from-teal-400 to-teal-600" },
                        { id: "cardio", label: "CARDIO", initial: "C", gradient: "from-rose-400 to-rose-600" }
                      ].map((categoria) => {
                        const isSelected = categoryFilter === categoria.id;
                        return (
                          <button
                            key={categoria.id}
                            onClick={() => setCategoryFilter(categoria.id)}
                            className={`flex items-center gap-2 py-2 px-3 rounded-xl border-2 transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 min-w-fit ${
                              isSelected
                                ? `bg-gradient-to-br ${categoria.gradient} border-white/30 text-white shadow-lg transform scale-105`
                                : "bg-white/80 border-gray-200/60 text-gray-700 hover:bg-white hover:border-gray-300/80 shadow-sm hover:shadow-md"
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 flex-shrink-0 ${
                                isSelected
                                  ? "bg-white/25 text-white shadow-md"
                                  : `bg-gradient-to-br ${categoria.gradient} text-white shadow-sm`
                              }`}
                            >
                              {categoria.initial}
                            </div>
                            <span className={`text-xs font-bold leading-tight whitespace-nowrap ${
                              isSelected ? "text-white" : "text-gray-700"
                            }`}>
                              {categoria.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                
                {/* Indicador visual de scroll */}
                <div className="text-center mt-2">
                  <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                    <ChevronLeft className="w-3 h-3" />
                    <span>Desliza para ver más categorías</span>
                    <ChevronRight className="w-3 h-3" />
                  </p>
                </div>
              </div>

              {/* Lista de ejercicios */}
              <div className="flex-1 overflow-y-auto p-6">
                {ejerciciosLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                      <p className="text-gray-600">Cargando ejercicios...</p>
                    </div>
                  </div>
                ) : filteredEjercicios.length === 0 ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                      <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No hay ejercicios</h3>
                      <p className="text-gray-500">
                        {searchTerm ? "No se encontraron ejercicios con ese término" : "Crea tu primer ejercicio para comenzar"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {filteredEjercicios.map((ejercicio: Exercise) => (
                      <Card
                        key={ejercicio.id}
                        className="p-4 hover:shadow-md transition-shadow cursor-pointer border border-gray-200 rounded-xl"
                        onClick={() => addExerciseToDay(ejercicio)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                            {ejercicio.nombre.charAt(0).toUpperCase()}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {ejercicio.nombre}
                              </h3>
                              {(ejercicio.videoUrl || ejercicio.imagenUrl) && (
                                <div className="flex items-center gap-1">
                                  {ejercicio.videoUrl && <Video className="w-4 h-4 text-blue-600" />}
                                  {ejercicio.imagenUrl && <ImageIcon className="w-4 h-4 text-green-600" />}
                                </div>
                              )}
                            </div>
                            
                            {ejercicio.descripcion && (
                              <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                                {ejercicio.descripcion}
                              </p>
                            )}
                            
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="secondary" className="capitalize">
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
                    ))}
                  </div>
                )}
              </div>

              {/* Footer con botones de acción */}
              <div className="p-6 bg-gray-50 border-t">
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowExerciseSelector(false)}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                </div>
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
                        usuarioIds: selectedUsers,
                        fechaInicio: new Date().toISOString().split('T')[0]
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

        {/* Modal profesional de configuración de ejercicio */}
        <Dialog open={showExerciseConfigDialog} onOpenChange={setShowExerciseConfigDialog}>
          <DialogContent className="w-full h-full max-w-none max-h-none sm:max-w-3xl sm:h-auto sm:max-h-[95vh] p-0 gap-0 bg-white border-0 shadow-2xl sm:rounded-2xl overflow-hidden fixed inset-0 sm:relative sm:inset-auto">
            {/* Header profesional */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-5 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-bold text-white">
                      Configurar Ejercicio
                    </DialogTitle>
                    <div className="flex items-center gap-2">
                      <p className="text-green-100 font-medium">
                        {selectedExerciseForConfig?.nombre}
                      </p>
                      <span className="text-green-200">•</span>
                      <p className="text-green-200 text-sm">
                        {getDayName(selectedDay)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contenido principal */}
            <div className="flex-1 flex flex-col overflow-hidden">
              <Form {...exerciseConfigForm}>
                <form onSubmit={exerciseConfigForm.handleSubmit(confirmExerciseConfig)} className="flex-1 flex flex-col">
                  {/* Contenido del formulario */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {/* Información del ejercicio */}
                    {selectedExerciseForConfig && (
                      <div className="bg-gray-50 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
                            {selectedExerciseForConfig.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{selectedExerciseForConfig.nombre}</h3>
                            <p className="text-sm text-gray-600 capitalize">
                              {selectedExerciseForConfig.categoria} • {selectedExerciseForConfig.tipoEjercicio}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Configuración principal */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-gray-900">Configuración del Ejercicio</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={exerciseConfigForm.control}
                          name="series"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium text-gray-700">Series</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="1"
                                  max="10"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  className="h-12 bg-white border-gray-200 rounded-xl"
                                  placeholder="3"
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
                              <FormLabel className="text-sm font-medium text-gray-700">Repeticiones</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  className="h-12 bg-white border-gray-200 rounded-xl"
                                  placeholder="12, 10-15, MAX"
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
                              <FormLabel className="text-sm font-medium text-gray-700">Peso/Resistencia</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  className="h-12 bg-white border-gray-200 rounded-xl"
                                  placeholder="60kg, corporal"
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
                              <FormLabel className="text-sm font-medium text-gray-700">Descanso (segundos)</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="15"
                                  max="300"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  className="h-12 bg-white border-gray-200 rounded-xl"
                                  placeholder="60"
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
                            <FormLabel className="text-sm font-medium text-gray-700">Notas e Instrucciones</FormLabel>
                            <FormControl>
                              <Textarea
                                {...field}
                                className="bg-white border-gray-200 rounded-xl resize-none"
                                rows={4}
                                placeholder="Instrucciones especiales, técnica, progresiones..."
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Footer con botones de acción */}
                  <div className="p-6 bg-gray-50 border-t">
                    <div className="flex gap-3">
                      <Button
                        type="submit"
                        className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-2" />
                        Confirmar Configuración
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setShowExerciseConfigDialog(false);
                          setSelectedExerciseForConfig(null);
                        }}
                        className="flex-1"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                </form>
              </Form>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de opciones de ejercicio - Pantalla completa para móvil */}
        <Dialog open={showExerciseActionsModal} onOpenChange={setShowExerciseActionsModal}>
          <DialogContent className="w-full h-full max-w-none max-h-none sm:w-[95vw] sm:max-w-sm sm:h-auto sm:max-h-[95vh] p-0 gap-0 bg-black/95 backdrop-blur-md sm:rounded-2xl shadow-2xl border-0 sm:border border-gray-800 fixed inset-0 sm:relative sm:inset-auto overflow-hidden">
            {/* Header optimizado para móvil con espacio superior */}
            <div className="pt-safe-area-inset-top px-4 py-6 sm:py-3 border-b border-gray-800">
              <div className="flex items-center justify-between">
                <h3 className="text-white font-semibold text-lg sm:text-base">
                  Opciones
                </h3>
                <button
                  onClick={() => setShowExerciseActionsModal(false)}
                  className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center text-gray-400 hover:text-white transition-colors rounded-full hover:bg-gray-800"
                >
                  <X className="w-5 h-5 sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>

            {/* Contenido centrado verticalmente en móvil */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-4">
              <div className="w-full max-w-md">
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-3">
                  {/* Editar - Botón optimizado para pantalla completa */}
                  <button
                    onClick={() => {
                      setShowExerciseActionsModal(false);
                      handleEditExercise(selectedExercise);
                    }}
                    className="flex flex-col items-center gap-4 sm:gap-2 p-8 sm:p-3 rounded-2xl sm:rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-600/50 hover:border-blue-500 transition-all duration-200 group active:scale-95 touch-manipulation"
                  >
                    <div className="w-16 h-16 sm:w-10 sm:h-10 bg-blue-600 rounded-2xl sm:rounded-lg flex items-center justify-center group-hover:bg-blue-500 transition-colors shadow-lg">
                      <Edit className="w-8 h-8 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-white text-lg sm:text-sm">Editar</div>
                      <div className="text-gray-400 text-sm sm:text-xs mt-1">Modificar ejercicio</div>
                    </div>
                  </button>

                  {/* Eliminar - Botón optimizado para pantalla completa */}
                  <button
                    onClick={() => {
                      setShowExerciseActionsModal(false);
                      if (confirm("¿Estás seguro de que quieres eliminar este ejercicio?")) {
                        deleteEjercicioMutation.mutate(selectedExercise.id);
                      }
                    }}
                    className="flex flex-col items-center gap-4 sm:gap-2 p-8 sm:p-3 rounded-2xl sm:rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-600/50 hover:border-red-500 transition-all duration-200 group active:scale-95 touch-manipulation"
                  >
                    <div className="w-16 h-16 sm:w-10 sm:h-10 bg-red-600 rounded-2xl sm:rounded-lg flex items-center justify-center group-hover:bg-red-500 transition-colors shadow-lg">
                      <Trash2 className="w-8 h-8 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-white text-lg sm:text-sm">Eliminar</div>
                      <div className="text-gray-400 text-sm sm:text-xs mt-1">Eliminar permanentemente</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Área inferior para gestos de cierre en móvil */}
            <div className="sm:hidden h-16 flex items-center justify-center">
              <div className="w-12 h-1 bg-gray-600 rounded-full"></div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal profesional de confirmación de eliminación de rutina */}
        <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <DialogContent className="w-full max-w-[100vw] h-full max-h-[100vh] sm:w-[95vw] sm:max-w-lg sm:h-auto sm:max-h-[90vh] p-0 gap-0 overflow-hidden border-0 shadow-2xl rounded-none sm:rounded-2xl m-0" hideCloseButton={true}>
            <div className="flex flex-col h-full w-full bg-white">
              {/* Header profesional con gradiente sutil */}
              <div className="bg-gradient-to-r from-red-500 to-red-600 p-4 pt-8 sm:p-6 sm:pt-6 text-white relative overflow-hidden flex-shrink-0">
                {/* Efectos decorativos minimalistas */}
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute top-4 right-4 w-20 h-20 bg-white rounded-full blur-2xl"></div>
                  <div className="absolute bottom-0 left-0 w-16 h-16 bg-red-200 rounded-full blur-xl"></div>
                </div>

                {/* Header limpio y profesional */}
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-12 h-12 bg-white/15 backdrop-blur rounded-xl flex items-center justify-center">
                        <Trash2 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold">Eliminar Rutina</h3>
                        <p className="text-red-100 text-sm opacity-90">Confirmar eliminación permanente</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowDeleteDialog(false);
                        setSelectedRoutineForDelete(null);
                      }}
                      className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                    >
                      <X className="w-5 h-5 text-white" />
                    </button>
                  </div>
                </div>
              </div>

              {selectedRoutineForDelete && (
                <div className="flex-1 overflow-y-auto bg-white" style={{
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain'
                }}>
                  <div className="p-6">
                    {/* Alerta de advertencia sobre las consecuencias */}
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
                          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-amber-800 text-sm mb-1">Atención: Eliminación permanente</h4>
                          <p className="text-amber-700 text-xs leading-relaxed">
                            Al eliminar esta rutina se realizarán las siguientes acciones <strong>irreversibles</strong>:
                          </p>
                          <ul className="text-amber-700 text-xs mt-2 space-y-1 ml-2">
                            <li>• Se eliminarán <strong>todas las asignaciones</strong> a usuarios</li>
                            <li>• Se perderán <strong>todos los registros de progreso</strong> relacionados</li>
                            <li>• Los usuarios <strong>no podrán acceder</strong> a esta rutina</li>
                            <li>• La información <strong>no se puede recuperar</strong></li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Información principal de la rutina */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                      {/* Header de la rutina con icono */}
                      <div className="bg-gradient-to-r from-red-50 to-red-100 p-4 border-b border-red-200">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center">
                            <Dumbbell className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 text-lg">{selectedRoutineForDelete.nombre}</h4>
                            <p className="text-red-600 text-sm">Rutina seleccionada para eliminación</p>
                          </div>
                        </div>
                      </div>

                      {/* Descripción */}
                      <div className="p-4 border-b border-gray-100">
                        <p className="text-gray-600 text-sm leading-relaxed">{selectedRoutineForDelete.descripcion}</p>
                      </div>

                      {/* Métricas principales */}
                      <div className="p-4">
                        <div className="grid grid-cols-3 gap-4 mb-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-red-600">{selectedRoutineForDelete.duracionDias}</div>
                            <div className="text-red-500 text-xs font-medium">días duración</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-orange-600">
                              {selectedRoutineForDelete.ejercicios?.length || 0}
                            </div>
                            <div className="text-orange-500 text-xs font-medium">ejercicios totales</div>
                          </div>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">
                              {selectedRoutineForDelete.tiempoEstimado}
                            </div>
                            <div className="text-purple-500 text-xs font-medium">min estimados</div>
                          </div>
                        </div>

                        {/* Información del sistema */}
                        <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600 space-y-1">
                          <div className="flex justify-between">
                            <span>ID de la rutina:</span>
                            <span className="font-medium">#{selectedRoutineForDelete.id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Fecha de creación:</span>
                            <span className="font-medium">
                              {new Date(selectedRoutineForDelete.createdAt).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer con botones de acción profesionales */}
              <div className="bg-gray-50 border-t border-gray-200 p-6 flex-shrink-0">
                <div className="flex gap-3">
                  {/* Botón Cancelar */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteDialog(false);
                      setSelectedRoutineForDelete(null);
                    }}
                    className="flex-1 py-3 px-4 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-colors flex items-center justify-center gap-2"
                  >
                    <X className="h-4 w-4" />
                    <span>Cancelar Operación</span>
                  </button>

                  {/* Botón Eliminar */}
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedRoutineForDelete) {
                        deleteRutinaMutation.mutate(selectedRoutineForDelete.id);
                        setShowDeleteDialog(false);
                        setSelectedRoutineForDelete(null);
                      }
                    }}
                    disabled={deleteRutinaMutation.isPending}
                    className="flex-1 py-3 px-4 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {deleteRutinaMutation.isPending ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                        <span>Eliminando...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4" />
                        <span>Eliminar Definitivamente</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para ver detalles de rutina - Mismo diseño que el modal de dietas */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="w-full h-full max-w-none max-h-none p-0 gap-0 overflow-hidden border-0 rounded-none sm:max-w-7xl sm:max-h-[95vh] sm:border sm:rounded-lg" hideCloseButton={true}>
            {selectedRoutine && (
              <div className="flex flex-col h-full bg-white">
                {/* Header móvil optimizado */}
                <div className="bg-gradient-to-br from-purple-600 via-purple-500 to-teal-400 text-white relative overflow-hidden flex-shrink-0">
                  {/* Patrón de fondo decorativo */}
                  <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-2 left-2 w-20 h-20 sm:w-32 sm:h-32 bg-white rounded-full blur-3xl"></div>
                    <div className="absolute bottom-4 right-4 w-16 h-16 sm:w-24 sm:h-24 bg-teal-200 rounded-full blur-2xl"></div>
                    <div className="absolute top-1/2 left-1/3 w-12 h-12 sm:w-16 sm:h-16 bg-purple-200 rounded-full blur-xl"></div>
                  </div>

                  <div className="relative z-10 p-3 pt-10 sm:p-4 sm:pt-6">
                    {/* Header con botón de cerrar prominente en móvil */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0 pr-4">
                        <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center flex-shrink-0">
                          <Dumbbell className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h2 className="text-base sm:text-xl font-bold mb-1 leading-tight truncate">
                            {selectedRoutine.nombre}
                          </h2>
                          <p className="text-white/90 text-xs sm:text-sm leading-tight break-words pr-2 line-clamp-2">
                            {selectedRoutine.descripcion && selectedRoutine.descripcion.length > 80 
                              ? selectedRoutine.descripcion.substring(0, 80) + "..." 
                              : selectedRoutine.descripcion
                            }
                          </p>
                        </div>
                      </div>
                      {/* Botón de cerrar más grande y visible en móvil */}
                      <button
                        onClick={() => setShowDetailsDialog(false)}
                        className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 backdrop-blur hover:bg-white/30 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 shadow-lg"
                      >
                        <X className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                      </button>
                    </div>

                    {/* Badges informativos móvil */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        📅 {selectedRoutine.duracionDias || 7}d
                      </div>
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        {selectedRoutine.objetivo}
                      </div>
                      <div className="bg-white/20 backdrop-blur px-2 py-1 rounded-full text-xs font-medium border border-white/20">
                        🏋️ {selectedRoutine.ejercicios?.length || 0} ejercicios
                      </div>
                    </div>

                    {/* Métricas principales compactas */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Target className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedRoutine.duracionDias}
                        </div>
                        <div className="text-white/80 text-xs">Días</div>
                      </div>

                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Activity className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedRoutine.diasPorSemana}
                        </div>
                        <div className="text-white/80 text-xs">D/semana</div>
                      </div>

                      <div className="bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Clock className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedRoutine.tiempoEstimado}
                        </div>
                        <div className="text-white/80 text-xs">min</div>
                      </div>

                      {/* Métricas adicionales solo en desktop */}
                      <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <Dumbbell className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedRoutine.ejercicios?.length || 0}
                        </div>
                        <div className="text-white/80 text-xs">Ejercicios</div>
                      </div>

                      <div className="hidden sm:block bg-white/15 backdrop-blur rounded-lg p-2 text-center border border-white/20">
                        <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1">
                          <TrendingUp className="h-3 w-3 text-white" />
                        </div>
                        <div className="text-sm font-bold text-white">
                          {selectedRoutine.nivelDificultad}
                        </div>
                        <div className="text-white/80 text-xs">Nivel</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contenido principal adaptado para móvil */}
                <div className="flex-1 overflow-hidden bg-gray-50">
                  <Tabs defaultValue="weekly" className="h-full flex flex-col">
                    {/* Navegación de pestañas optimizada para móvil */}
                    <div className="border-b bg-white px-4 py-3 flex-shrink-0">
                      <TabsList className="grid w-full grid-cols-3 h-12">
                        <TabsTrigger value="weekly" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Activity className="h-4 w-4" />
                          <span>Semanal</span>
                        </TabsTrigger>
                        <TabsTrigger value="calendar" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Calendar className="h-4 w-4" />
                          <span>Calendario</span>
                        </TabsTrigger>
                        <TabsTrigger value="detailed" className="flex flex-col items-center gap-1 text-xs font-medium px-2">
                          <Eye className="h-4 w-4" />
                          <span>Detallado</span>
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    {/* Contenido de pestañas con scroll optimizado para móvil */}
                    <div className="flex-1 overflow-y-auto" style={{
                      WebkitOverflowScrolling: 'touch',
                      overscrollBehavior: 'contain'
                    }}>
                      {/* Vista Semanal - Vista principal para móvil */}
                      <TabsContent value="weekly" className="p-4 pb-6 mt-0 h-full">
                        <RoutineWeeklyView selectedRoutine={selectedRoutine} />
                      </TabsContent>

                      {/* Vista Calendario */}
                      <TabsContent value="calendar" className="p-4 pb-6 mt-0 h-full">
                        <RoutineCalendarView selectedRoutine={selectedRoutine} />
                      </TabsContent>

                      {/* Vista Detallada */}
                      <TabsContent value="detailed" className="p-4 pb-6 mt-0 h-full">
                        <RoutineDetailedView selectedRoutine={selectedRoutine} />
                      </TabsContent>
                    </div>
                  </Tabs>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/routines" />
    </div>
  );
}