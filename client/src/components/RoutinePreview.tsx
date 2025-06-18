import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Dumbbell, 
  Clock, 
  Target,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { format, addDays } from "date-fns";
import { es } from "date-fns/locale";

interface RoutinePreviewProps {
  routine: any;
  assignments: any[];
  onClose?: () => void;
}

export function RoutinePreview({ routine, assignments, onClose }: RoutinePreviewProps) {
  const [currentWeek, setCurrentWeek] = useState(0);
  
  // Calcular estadísticas en tiempo real
  const totalDays = routine.duracionDias || 15;
  const totalExercises = routine.ejercicios?.length || 0;
  const activeDays = new Set(routine.ejercicios?.map((e: any) => e.dia) || []).size;
  const avgMinutesPerDay = Math.round((routine.tiempoEstimado || 45) * activeDays / 7);

  // Calcular progreso de asignaciones activas
  const activeAssignments = assignments.filter(a => a.rutinaId === routine.id && a.activa);
  const totalProgress = activeAssignments.reduce((sum, assignment) => {
    const startDate = new Date(assignment.fechaInicioAsignacion);
    const endDate = new Date(assignment.fechaFinAsignacion);
    const today = new Date();
    
    if (today < startDate) return sum; // No ha comenzado
    if (today > endDate) return sum + 100; // Completado
    
    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsed = today.getTime() - startDate.getTime();
    const progress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
    
    return sum + progress;
  }, 0);
  
  const averageProgress = activeAssignments.length > 0 ? Math.round(totalProgress / activeAssignments.length) : 0;

  // Generar calendario semanal
  const generateWeekCalendar = (weekOffset: number = 0) => {
    const startDate = addDays(new Date(), weekOffset * 7);
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = addDays(startDate, i);
      const dayNumber = (i + 1); // Lunes = 1, Domingo = 7
      const hasExercise = routine.ejercicios?.some((e: any) => {
        const exerciseDayInWeek = ((e.dia - 1) % 7) + 1;
        return exerciseDayInWeek === dayNumber;
      });
      
      const exercisesForDay = routine.ejercicios?.filter((e: any) => {
        const exerciseDayInWeek = ((e.dia - 1) % 7) + 1;
        return exerciseDayInWeek === dayNumber;
      }) || [];

      days.push({
        date,
        dayNumber,
        hasExercise,
        exercisesCount: exercisesForDay.length,
        exercises: exercisesForDay,
        dayName: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][date.getDay()],
        isToday: format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
      });
    }
    
    return days;
  };

  const currentWeekDays = generateWeekCalendar(currentWeek);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-4 px-4">
      <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
        {/* Header con gradiente */}
        <div className="bg-gradient-to-br from-blue-500 via-purple-500 to-purple-600 p-6 rounded-t-3xl text-white relative overflow-hidden">
          {/* Elementos decorativos */}
          <div className="absolute -top-6 -right-6 w-20 h-20 bg-white/10 rounded-full blur-xl"></div>
          <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-white/5 rounded-full blur-lg"></div>
          
          {/* Botón cerrar */}
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full w-8 h-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          )}

          {/* Encabezado */}
          <div className="relative z-10">
            <Badge variant="secondary" className="bg-white/20 text-white border-0 mb-3">
              📋 Rutina Quincenal
            </Badge>
            <h1 className="text-xl font-bold mb-2 leading-tight">
              {routine.nombre}
            </h1>
            <p className="text-white/90 text-sm">
              Rutina planificada para {totalDays} días iniciando el {format(new Date(), 'dd \'de\' MMMM', { locale: es })}
            </p>
          </div>
        </div>

        {/* Estadísticas principales */}
        <div className="p-6 space-y-6">
          {/* Grid de estadísticas */}
          <div className="grid grid-cols-2 gap-4">
            {/* Días totales */}
            <div className="bg-purple-50 rounded-2xl p-4 text-center">
              <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-purple-900 mb-1">{totalDays}</div>
              <div className="text-purple-700 text-sm font-medium">Días totales</div>
            </div>

            {/* Días activos */}
            <div className="bg-green-50 rounded-2xl p-4 text-center">
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-green-900 mb-1">{activeDays}</div>
              <div className="text-green-700 text-sm font-medium">Días activos</div>
            </div>

            {/* Ejercicios totales */}
            <div className="bg-blue-50 rounded-2xl p-4 text-center">
              <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Dumbbell className="w-6 h-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-blue-900 mb-1">{totalExercises}</div>
              <div className="text-blue-700 text-sm font-medium">Ejercicios totales</div>
            </div>

            {/* Minutos promedio */}
            <div className="bg-orange-50 rounded-2xl p-4 text-center">
              <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <div className="text-2xl font-bold text-orange-900 mb-1">{avgMinutesPerDay}</div>
              <div className="text-orange-700 text-sm font-medium">Min promedio/día</div>
            </div>
          </div>

          {/* Cronograma semanal */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-500" />
                Cronograma de Entrenamiento
              </h3>
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-500">Con ejercicios</span>
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-xs text-gray-500 ml-2">Descanso</span>
                <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
              </div>
            </div>

            {/* Navegación semanal */}
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentWeek(Math.max(-2, currentWeek - 1))}
                disabled={currentWeek <= -2}
                className="h-8 w-8 p-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium text-gray-700">
                Semana {currentWeek + 3}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentWeek(Math.min(2, currentWeek + 1))}
                disabled={currentWeek >= 2}
                className="h-8 w-8 p-0"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            {/* Calendario semanal */}
            <div className="grid grid-cols-7 gap-2">
              {currentWeekDays.map((day, index) => (
                <div key={index} className="text-center">
                  <div className="text-xs text-gray-500 mb-2">{day.dayName}</div>
                  <div 
                    className={`
                      relative w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all
                      ${day.hasExercise 
                        ? 'bg-green-500 text-white shadow-lg' 
                        : 'bg-gray-200 text-gray-500'
                      }
                      ${day.isToday ? 'ring-2 ring-blue-400 ring-offset-2' : ''}
                    `}
                  >
                    {format(day.date, 'd')}
                    {day.hasExercise && day.exercisesCount > 0 && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-orange-500 text-white text-xs rounded-full flex items-center justify-center">
                        {day.exercisesCount}
                      </div>
                    )}
                  </div>
                  {day.hasExercise && (
                    <div className="text-xs text-green-600 mt-1 font-medium">
                      {routine.tiempoEstimado}min
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Progreso de asignaciones activas */}
          {activeAssignments.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Progreso Actual</h4>
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">
                    {activeAssignments.length} usuario{activeAssignments.length !== 1 ? 's' : ''} asignado{activeAssignments.length !== 1 ? 's' : ''}
                  </span>
                  <span className="text-lg font-bold text-gray-900">{averageProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-300"
                    style={{ width: `${averageProgress}%` }}
                  ></div>
                </div>
                <div className="mt-2 text-xs text-gray-500 text-center">
                  Progreso promedio de completitud
                </div>
              </div>
            </div>
          )}

          {/* Información adicional */}
          <div className="bg-blue-50 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-blue-700 font-medium">Objetivo:</span>
              <span className="text-blue-900 capitalize">
                {routine.objetivo === 'tonificacion' ? 'Tonificación' : 
                 routine.objetivo === 'perdida_peso' ? 'Pérdida de peso' :
                 routine.objetivo === 'fuerza' ? 'Fuerza' :
                 routine.objetivo.replace('_', ' ')}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-blue-700 font-medium">Nivel:</span>
              <span className="text-blue-900 capitalize">{routine.nivelDificultad}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-blue-700 font-medium">Duración por sesión:</span>
              <span className="text-blue-900">{routine.tiempoEstimado} minutos</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}