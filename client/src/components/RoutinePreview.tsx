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
  const [currentTab, setCurrentTab] = useState<"overview" | "calendar" | "assignments">("overview");
  const [currentWeek, setCurrentWeek] = useState(0);
  
  // Calcular estadísticas con datos reales
  const activeAssignments = assignments.filter(a => a.rutinaId === routine.id && a.activa);
  const totalUsers = activeAssignments.length;
  const totalExercises = routine.ejercicios?.length || 0;
  const activeDays = new Set(routine.ejercicios?.map((e: any) => e.dia) || []).size;
  
  // Calcular progreso real basado en fechas de asignación
  const now = new Date();
  const averageProgress = activeAssignments.length > 0 
    ? Math.round(activeAssignments.reduce((acc, assignment) => {
        const startDate = new Date(assignment.fechaInicioAsignacion);
        const endDate = new Date(assignment.fechaFinAsignacion);
        const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const daysPassed = Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const progress = Math.max(0, Math.min(100, (daysPassed / totalDays) * 100));
        return acc + progress;
      }, 0) / activeAssignments.length)
    : 0;

  // Generar calendario semanal con datos reales
  const generateWeekCalendar = (weekOffset: number = 0) => {
    const startDate = addDays(new Date(), weekOffset * 7);
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = addDays(startDate, i);
      const dayNumber = (i + 1); // Lunes = 1, Domingo = 7
      
      const exercisesForDay = routine.ejercicios?.filter((e: any) => {
        const exerciseDayInWeek = ((e.dia - 1) % 7) + 1;
        return exerciseDayInWeek === dayNumber;
      }) || [];

      days.push({
        date,
        dayNumber,
        hasExercise: exercisesForDay.length > 0,
        exercisesCount: exercisesForDay.length,
        exercises: exercisesForDay,
        dayName: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][date.getDay()],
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
        
        {/* Header fijo con gradiente */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold truncate pr-2">{routine.nombre}</h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white/20 h-10 w-10 p-0 flex-shrink-0"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          
          {routine.descripcion && (
            <p className="text-purple-100 text-sm leading-relaxed mb-3">
              {routine.descripcion}
            </p>
          )}

          {/* Estadísticas principales */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold">{totalUsers}</div>
              <div className="text-xs text-purple-200">Usuarios</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{totalExercises}</div>
              <div className="text-xs text-purple-200">Ejercicios</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">{routine.duracionDias}</div>
              <div className="text-xs text-purple-200">Días</div>
            </div>
          </div>

          {/* Navegación de tabs */}
          <div className="flex bg-white/20 rounded-lg p-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentTab("overview")}
              className={`flex-1 text-xs h-8 ${currentTab === "overview" 
                ? "bg-white text-purple-600 shadow-sm" 
                : "text-white hover:bg-white/10"}`}
            >
              Vista General
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentTab("calendar")}
              className={`flex-1 text-xs h-8 ${currentTab === "calendar" 
                ? "bg-white text-purple-600 shadow-sm" 
                : "text-white hover:bg-white/10"}`}
            >
              Calendario
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCurrentTab("assignments")}
              className={`flex-1 text-xs h-8 ${currentTab === "assignments" 
                ? "bg-white text-purple-600 shadow-sm" 
                : "text-white hover:bg-white/10"}`}
            >
              Asignaciones
            </Button>
          </div>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto">
          
          {/* Tab: Vista General */}
          {currentTab === "overview" && (
            <div className="p-4 space-y-4">
              
              {/* Progreso general */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      Progreso General
                    </h3>
                    <span className="text-lg font-bold text-gray-900">{averageProgress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-green-500 to-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${averageProgress}%` }}
                    ></div>
                  </div>
                  <div className="mt-2 text-xs text-gray-500 text-center">
                    Progreso promedio de {totalUsers} usuario{totalUsers !== 1 ? 's' : ''}
                  </div>
                </CardContent>
              </Card>

              {/* Información detallada */}
              <Card>
                <CardContent className="p-4 space-y-3">
                  <h3 className="font-semibold">Detalles de la Rutina</h3>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        Objetivo
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {routine.objetivo}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Días por semana
                      </span>
                      <span className="text-sm font-medium">{routine.diasPorSemana} días</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Tiempo estimado
                      </span>
                      <span className="text-sm font-medium">{routine.tiempoEstimado} min</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Nivel de dificultad</span>
                      <Badge variant={routine.nivelDificultad === 'principiante' ? 'default' : 
                                   routine.nivelDificultad === 'intermedio' ? 'secondary' : 'destructive'}>
                        {routine.nivelDificultad}
                      </Badge>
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
            <div className="p-4 space-y-4">
              
              {/* Navegación semanal */}
              <div className="flex items-center justify-between mb-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentWeek(currentWeek - 1)}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <span className="text-sm font-medium">
                  {format(weekDays[0].date, 'dd MMM', { locale: es })} - {format(weekDays[6].date, 'dd MMM yyyy', { locale: es })}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentWeek(currentWeek + 1)}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {/* Calendario semanal */}
              <div className="grid grid-cols-7 gap-2 mb-4">
                {weekDays.map((day, index) => (
                  <div
                    key={index}
                    className={`
                      aspect-square rounded-lg border-2 p-2 flex flex-col items-center justify-center text-center
                      ${day.hasExercise 
                        ? 'border-purple-500 bg-purple-50' 
                        : 'border-gray-200 bg-gray-50'}
                      ${day.isToday ? 'ring-2 ring-blue-500' : ''}
                    `}
                  >
                    <div className="text-xs font-medium text-gray-600 mb-1">
                      {day.dayName}
                    </div>
                    <div className={`text-sm font-bold ${day.isToday ? 'text-blue-600' : 'text-gray-900'}`}>
                      {format(day.date, 'd')}
                    </div>
                    {day.hasExercise && (
                      <div className="text-xs text-purple-600 mt-1">
                        {day.exercisesCount} ej.
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Lista de ejercicios para días activos */}
              <div className="space-y-3">
                {weekDays.filter(day => day.hasExercise).map((day, dayIndex) => (
                  <Card key={dayIndex}>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">
                          {day.dayName} {format(day.date, 'd')}
                        </h4>
                        <Badge variant="outline" className="text-xs">
                          {day.exercisesCount} ejercicio{day.exercisesCount !== 1 ? 's' : ''}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2">
                        {day.exercises.map((exercise: any, exerciseIndex: number) => (
                          <div key={exerciseIndex} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                                <Dumbbell className="h-4 w-4 text-purple-600" />
                              </div>
                              <div>
                                <div className="text-sm font-medium">{exercise.ejercicio?.nombre || 'Ejercicio'}</div>
                                <div className="text-xs text-gray-500">
                                  {exercise.series} series × {exercise.repeticiones} reps
                                </div>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <Play className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Tab: Asignaciones */}
          {currentTab === "assignments" && (
            <div className="p-4 space-y-4">
              
              {activeAssignments.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">
                    No hay usuarios asignados a esta rutina
                  </p>
                </div>
              ) : (
                activeAssignments.map((assignment: any, index: number) => {
                  const startDate = new Date(assignment.fechaInicioAsignacion);
                  const endDate = new Date(assignment.fechaFinAsignacion);
                  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                  const daysPassed = Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                  const progress = Math.max(0, Math.min(100, (daysPassed / totalDays) * 100));
                  const daysRemaining = Math.max(0, totalDays - daysPassed);

                  return (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                            {assignment.usuario?.nombre?.[0] || 'U'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">
                              {assignment.usuario?.nombre || 'Usuario'}
                            </div>
                            <div className="text-xs text-gray-500">
                              {format(startDate, 'dd/MM/yyyy')} - {format(endDate, 'dd/MM/yyyy')}
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {Math.round(progress)}%
                          </Badge>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-green-500 to-blue-500 rounded-full transition-all duration-300"
                              style={{ width: `${progress}%` }}
                            ></div>
                          </div>
                          
                          <div className="flex justify-between text-xs text-gray-500">
                            <span>Días transcurridos: {Math.max(0, daysPassed)}</span>
                            <span>Faltan: {daysRemaining} días</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}