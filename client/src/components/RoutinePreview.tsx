import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Dumbbell, 
  Clock, 
  Users, 
  Target, 
  TrendingUp,
  X,
  ChevronLeft,
  ChevronRight,
  Play
} from "lucide-react";
import { format, addDays } from "date-fns";
import { es } from "date-fns/locale";

interface RoutinePreviewProps {
  routine: any;
  assignments: any[];
  onClose?: () => void;
}

export function RoutinePreview({ routine, assignments, onClose }: RoutinePreviewProps) {
  const [currentTab, setCurrentTab] = useState<"overview" | "calendar">("overview");
  const [currentWeek, setCurrentWeek] = useState(0);
  
  // Calcular estadísticas con datos reales
  const activeAssignments = assignments.filter(a => a.rutinaId === routine.id && a.activa);
  const totalUsers = activeAssignments.length;
  const totalExercises = routine.ejercicios?.length || 0;
  const activeDays = new Set(routine.ejercicios?.map((e: any) => e.dia) || []).size;

  // Generar calendario semanal con datos reales
  const generateWeekCalendar = (weekOffset: number = 0) => {
    const today = new Date();
    const currentDay = today.getDay(); // 0=domingo, 1=lunes, ..., 6=sábado
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay; // Calcular offset al lunes
    const startDate = addDays(today, mondayOffset + (weekOffset * 7)); // Lunes de la semana
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = addDays(startDate, i);
      const dayOfWeek = date.getDay(); // 0=domingo, 1=lunes, ..., 6=sábado
      const dayNumber = dayOfWeek === 0 ? 7 : dayOfWeek; // Convertir a formato 1=lunes, 7=domingo
      
      // Buscar ejercicios que correspondan a este día de la semana
      const exercisesForDay = routine.ejercicios?.filter((e: any) => {
        // Convertir el día del ejercicio (día del plan) al día de la semana
        // e.dia representa días del plan (1, 8, 15, etc.), necesitamos el día de la semana
        const exerciseDayOfWeek = ((e.dia - 1) % 7) + 1; // Convertir a día de semana (1=lunes, 7=domingo)
        return exerciseDayOfWeek === dayNumber;
      }) || [];

      days.push({
        date,
        dayNumber,
        hasExercise: exercisesForDay.length > 0,
        exercisesCount: exercisesForDay.length,
        exercises: exercisesForDay,
        dayName: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][dayOfWeek],
        isToday: format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')
      });
    }
    
    return days;
  };

  const weekDays = generateWeekCalendar(currentWeek);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex flex-col">
      {/* Contenedor principal full-screen */}
      <div className="bg-white h-full flex flex-col overflow-hidden">
        
        {/* Header profesional con gradiente elegante */}
        <div className="relative bg-gradient-to-br from-purple-700 via-purple-600 to-blue-600 text-white overflow-hidden">
          {/* Efectos de fondo */}
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-16 translate-x-16"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-12 -translate-x-12"></div>
          
          <div className="relative p-6">
            {/* Header superior */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <Dumbbell className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight">{routine.nombre}</h1>
                  <p className="text-purple-100 text-sm opacity-90">Vista Previa de Rutina</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-white hover:bg-white/20 h-10 w-10 p-0 flex-shrink-0 rounded-xl backdrop-blur-sm border border-white/20"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            
            {routine.descripcion && (
              <div className="mb-4 p-3 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
                <p className="text-white/90 text-sm leading-relaxed">
                  {routine.descripcion}
                </p>
              </div>
            )}

            {/* Estadísticas principales en tarjetas elegantes */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-white">{totalExercises}</div>
                <div className="text-xs text-purple-100 font-medium">Ejercicios</div>
              </div>
              <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-white">{activeDays}</div>
                <div className="text-xs text-purple-100 font-medium">Días Activos</div>
              </div>
              <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-white">{routine.duracionDias}</div>
                <div className="text-xs text-purple-100 font-medium">Duración</div>
              </div>
            </div>

            {/* Navegación de tabs simplificada */}
            <div className="flex bg-white/20 rounded-xl p-1 backdrop-blur-sm border border-white/20">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentTab("overview")}
                className={`flex-1 text-sm h-10 rounded-lg font-medium transition-all ${currentTab === "overview" 
                  ? "bg-white text-purple-700 shadow-lg" 
                  : "text-white hover:bg-white/10"}`}
              >
                Vista General
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentTab("calendar")}
                className={`flex-1 text-sm h-10 rounded-lg font-medium transition-all ${currentTab === "calendar" 
                  ? "bg-white text-purple-700 shadow-lg" 
                  : "text-white hover:bg-white/10"}`}
              >
                Calendario
              </Button>
            </div>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto">
          
          {/* Tab: Vista General */}
          {currentTab === "overview" && (
            <div className="p-4 space-y-4">

              {/* Información detallada con datos reales */}
              <Card>
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-bold text-lg text-gray-900 mb-4">Detalles de la Rutina</h3>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Target className="h-4 w-4 text-purple-600" />
                        Objetivo Principal
                      </span>
                      <Badge variant="outline" className="text-xs font-medium capitalize bg-purple-50 text-purple-700 border-purple-200">
                        {routine.objetivo || 'Tonificación'}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-blue-600" />
                        Frecuencia Semanal
                      </span>
                      <span className="text-sm font-bold text-gray-900">{routine.diasPorSemana || 3} días/semana</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Clock className="h-4 w-4 text-green-600" />
                        Duración por Sesión
                      </span>
                      <span className="text-sm font-bold text-gray-900">{routine.tiempoEstimado || 45} minutos</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-orange-600" />
                        Nivel de Dificultad
                      </span>
                      <Badge variant={routine.nivelDificultad === 'principiante' ? 'default' : 
                                   routine.nivelDificultad === 'intermedio' ? 'secondary' : 'destructive'}
                             className="font-medium capitalize">
                        {routine.nivelDificultad || 'Intermedio'}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                        <Dumbbell className="h-4 w-4 text-red-600" />
                        Total de Ejercicios
                      </span>
                      <span className="text-sm font-bold text-gray-900">{totalExercises} ejercicios</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Equipo necesario */}
              {routine.equipoNecesario && routine.equipoNecesario.length > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-3">Equipo Necesario</h3>
                    <div className="flex flex-wrap gap-2">
                      {routine.equipoNecesario.map((equipo: string, index: number) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {equipo}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Notas adicionales */}
              {routine.notasAdicionales && (
                <Card>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2">Notas Adicionales</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {routine.notasAdicionales}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Tab: Calendario */}
          {currentTab === "calendar" && (
            <div className="p-4 space-y-6">
              
              {/* Navegación semanal mejorada */}
              <div className="flex items-center justify-between bg-gray-50 rounded-xl p-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentWeek(currentWeek - 1)}
                  className="h-10 w-10 p-0 rounded-lg"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <div className="text-center">
                  <div className="text-sm font-bold text-gray-900">
                    {format(weekDays[0].date, 'dd MMM', { locale: es })} - {format(weekDays[6].date, 'dd MMM yyyy', { locale: es })}
                  </div>
                  <div className="text-xs text-gray-500">Semana de entrenamiento</div>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentWeek(currentWeek + 1)}
                  className="h-10 w-10 p-0 rounded-lg"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Calendario semanal optimizado */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="font-bold text-gray-900 mb-4 text-center">Calendario de Entrenamientos</h3>
                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {weekDays.map((day, index) => (
                    <div
                      key={index}
                      className={`
                        w-full h-16 sm:h-20 rounded-lg border-2 p-1 sm:p-2 flex flex-col items-center justify-center text-center transition-all
                        ${day.hasExercise 
                          ? 'border-purple-400 bg-gradient-to-br from-purple-50 to-purple-100 shadow-md' 
                          : 'border-gray-300 bg-gray-50'}
                        ${day.isToday ? 'ring-2 ring-blue-400' : ''}
                      `}
                    >
                      <div className="text-xs font-semibold text-gray-600 mb-1 leading-none">
                        {day.dayName}
                      </div>
                      <div className={`text-sm sm:text-base font-bold leading-none ${day.isToday ? 'text-blue-600' : day.hasExercise ? 'text-purple-700' : 'text-gray-900'}`}>
                        {format(day.date, 'd')}
                      </div>
                      {day.hasExercise && (
                        <div className="text-xs text-purple-600 mt-1 font-medium bg-purple-200 px-1 py-0.5 rounded-full leading-none">
                          {day.exercisesCount} ej.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista de ejercicios organizada por días */}
              <div className="space-y-4">
                <h3 className="font-bold text-gray-900 text-lg">Ejercicios por Día</h3>
                {weekDays.filter(day => day.hasExercise).map((day, dayIndex) => (
                  <Card key={dayIndex} className="border-l-4 border-l-purple-500">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900">
                            {day.dayName} {format(day.date, 'd')}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {day.exercisesCount} ejercicio{day.exercisesCount !== 1 ? 's' : ''} programado{day.exercisesCount !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        {day.exercises.map((exercise: any, exerciseIndex: number) => (
                          <div key={exerciseIndex} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                              <Dumbbell className="h-5 w-5 text-purple-600" />
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{exercise.ejercicio?.nombre || 'Ejercicio sin nombre'}</div>
                              <div className="text-sm text-gray-500 mt-1">
                                <span className="inline-flex items-center gap-1">
                                  <span className="font-medium">{exercise.series || 3} series</span>
                                  <span>×</span>
                                  <span className="font-medium">{exercise.repeticiones || 12} repeticiones</span>
                                </span>
                                {exercise.peso && (
                                  <span className="ml-3 text-purple-600 font-medium">
                                    {exercise.peso}kg
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                
                {weekDays.filter(day => day.hasExercise).length === 0 && (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">
                      No hay ejercicios programados para esta semana
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}