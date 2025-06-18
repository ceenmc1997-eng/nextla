
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, format, addDays, startOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, addWeeks, addMonths, subWeeks, subMonths, isSameDay, isSameMonth, isToday } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose
} from "@/components/ui/dialog";
import { 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Apple,
  Clock,
  Target,
  CheckCircle2,
  PlayCircle,
  Users,
  Activity,
  X,
  CalendarDays,
  Timer,
  Flame,
  Grid3X3,
  List,
  CalendarIcon
} from "lucide-react";

interface DayAssignment {
  date: Date;
  hasRoutine: boolean;
  hasDiet: boolean;
  routineData?: any;
  dietData?: any;
}

type ViewMode = 'day' | 'week' | 'month';

export default function UserAssignments() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<DayAssignment | null>(null);
  const [showModal, setShowModal] = useState(false);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/complete-registration");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  // Queries para obtener datos del usuario
  const { data: rutinas = [], isLoading: loadingRutinas, error: errorRutinas } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  const { data: dietas = [], isLoading: loadingDietas, error: errorDietas } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  // Mostrar loading state
  if (loadingRutinas || loadingDietas) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <MobileHeader user={user} />
        <main className="pb-20">
          <div className="flex items-center justify-center min-h-[50vh]">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <CalendarDays className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Cargando asignaciones...</h3>
              <p className="text-sm text-slate-500">Por favor espera un momento</p>
            </div>
          </div>
        </main>
        <BottomNavigation currentPath="/user/assignments" />
      </div>
    );
  }

  // Mostrar error state
  if (errorRutinas || errorDietas) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <MobileHeader user={user} />
        <main className="pb-20">
          <div className="flex items-center justify-center min-h-[50vh]">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Error al cargar datos</h3>
              <p className="text-sm text-slate-500 mb-4">No se pudieron cargar las asignaciones</p>
              <Button onClick={() => window.location.reload()} variant="outline" size="sm">
                Intentar de nuevo
              </Button>
            </div>
          </div>
        </main>
        <BottomNavigation currentPath="/user/assignments" />
      </div>
    );
  }

  // Función para verificar asignaciones de un día específico
  const getDayAssignment = (date: Date): DayAssignment => {
    const dayAssignment: DayAssignment = {
      date,
      hasRoutine: false,
      hasDiet: false,
      routineData: null,
      dietData: null
    };

    // Verificar rutinas
    rutinas.forEach((rutina: any) => {
      if (rutina.rutina_asignada && rutina.rutina_asignada.activa) {
        const fechaInicio = new Date(rutina.rutina_asignada.fechaInicio);
        const fechaFin = new Date(rutina.rutina_asignada.fechaFin);

        if (date >= fechaInicio && date <= fechaFin) {
          dayAssignment.hasRoutine = true;
          dayAssignment.routineData = rutina;
        }
      }
    });

    // Verificar dietas
    dietas.forEach((dieta: any) => {
      if (dieta.activa) {
        const fechaInicio = new Date(dieta.fechaInicio);
        const fechaFin = new Date(dieta.fechaFin);

        if (date >= fechaInicio && date <= fechaFin) {
          dayAssignment.hasDiet = true;
          dayAssignment.dietData = dieta;
        }
      }
    });

    return dayAssignment;
  };

  // Generar días según la vista - SOLO días con asignaciones
  const generateCalendarDays = (): DayAssignment[] => {
    const days: DayAssignment[] = [];
    const { minDate, maxDate } = getNavigationLimits();

    if (viewMode === 'day') {
      const dayAssignment = getDayAssignment(currentDate);
      days.push(dayAssignment); // Siempre incluir el día actual para mostrar información
    } else if (viewMode === 'week') {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      for (let i = 0; i < 7; i++) {
        const date = addDays(weekStart, i);
        const dayAssignment = getDayAssignment(date);
        if (dayAssignment.hasRoutine || dayAssignment.hasDiet) {
          days.push(dayAssignment);
        }
      }
    } else if (viewMode === 'month') {
      // Para vista mensual, generar días en un rango más limitado
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const rangeStart = monthStart > minDate ? monthStart : minDate;
      const rangeEnd = monthEnd < maxDate ? monthEnd : maxDate;
      
      let scanDate = rangeStart;
      while (scanDate <= rangeEnd) {
        const dayAssignment = getDayAssignment(scanDate);
        if (dayAssignment.hasRoutine || dayAssignment.hasDiet) {
          days.push(dayAssignment);
        }
        scanDate = addDays(scanDate, 1);
      }
    }

    return days;
  };

  const calendarDays = generateCalendarDays();

  const handleDayClick = (day: DayAssignment) => {
    if (day.hasRoutine || day.hasDiet) {
      setSelectedDay(day);
      setShowModal(true);
    }
  };

  // Calcular límites de navegación basados en asignaciones
  const getNavigationLimits = () => {
    const today = new Date();
    const minDate = today; // No permitir ir hacia atrás desde hoy
    
    // Calcular fecha máxima basada en asignaciones activas
    let maxAssignmentDate = today;
    
    // Revisar rutinas activas
    rutinas.forEach((rutina: any) => {
      if (rutina.rutina_asignada && rutina.rutina_asignada.activa) {
        const fechaFin = new Date(rutina.rutina_asignada.fechaFin);
        if (fechaFin > maxAssignmentDate) {
          maxAssignmentDate = fechaFin;
        }
      }
    });

    // Revisar dietas activas
    dietas.forEach((dieta: any) => {
      if (dieta.activa) {
        const fechaFin = new Date(dieta.fechaFin);
        if (fechaFin > maxAssignmentDate) {
          maxAssignmentDate = fechaFin;
        }
      }
    });

    // Si no hay asignaciones activas, limitar a 1.5 meses desde hoy
    if (maxAssignmentDate.getTime() === today.getTime()) {
      maxAssignmentDate = addDays(today, 45); // 1.5 meses aproximadamente
    } else {
      // Agregar 15 días adicionales después de la última asignación para dar flexibilidad
      maxAssignmentDate = addDays(maxAssignmentDate, 15);
    }

    return { minDate, maxDate: maxAssignmentDate };
  };

  const navigateCalendar = (direction: 'prev' | 'next') => {
    const { minDate, maxDate } = getNavigationLimits();
    let newDate = currentDate;

    if (viewMode === 'day') {
      newDate = addDays(currentDate, direction === 'next' ? 1 : -1);
    } else if (viewMode === 'week') {
      newDate = direction === 'next' ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1);
    } else if (viewMode === 'month') {
      newDate = direction === 'next' ? addMonths(currentDate, 1) : subMonths(currentDate, 1);
    }

    // Verificar límites antes de cambiar la fecha
    if (direction === 'next') {
      // Para navegación hacia adelante, permitir navegar hasta el mes que contiene la fecha máxima
      if (viewMode === 'month') {
        const startOfNewMonth = startOfMonth(newDate);
        if (startOfNewMonth <= maxDate) {
          setCurrentDate(newDate);
        }
      } else if (viewMode === 'week') {
        const startOfNewWeek = startOfWeek(newDate, { weekStartsOn: 1 });
        if (startOfNewWeek <= maxDate) {
          setCurrentDate(newDate);
        }
      } else {
        if (newDate <= maxDate) {
          setCurrentDate(newDate);
        }
      }
    } else {
      // Para navegación hacia atrás, verificar que no sea anterior al mes que contiene la fecha mínima
      if (viewMode === 'month') {
        const endOfNewMonth = endOfMonth(newDate);
        if (endOfNewMonth >= minDate) {
          setCurrentDate(newDate);
        }
      } else if (viewMode === 'week') {
        const endOfNewWeek = endOfWeek(newDate, { weekStartsOn: 1 });
        if (endOfNewWeek >= minDate) {
          setCurrentDate(newDate);
        }
      } else {
        if (newDate >= minDate) {
          setCurrentDate(newDate);
        }
      }
    }
  };

  const getActiveAssignmentsCount = () => {
    const activeRoutines = rutinas.filter((r: any) => r.rutina_asignada?.activa).length;
    const activeDiets = dietas.filter((d: any) => d.activa).length;
    return { routines: activeRoutines, diets: activeDiets };
  };

  const { routines: activeRoutines, diets: activeDiets } = getActiveAssignmentsCount();

  const getViewTitle = () => {
    if (viewMode === 'day') {
      return format(currentDate, "d 'de' MMMM, yyyy", { locale: es });
    } else if (viewMode === 'week') {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(weekStart, "d MMM", { locale: es })} - ${format(weekEnd, "d MMM yyyy", { locale: es })}`;
    } else {
      return format(currentDate, "MMMM yyyy", { locale: es });
    }
  };

  const renderDayView = () => {
    const day = calendarDays[0];
    if (!day) {
      return (
        <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="w-10 h-10 text-slate-400" />
              </div>
              <h4 className="text-lg font-semibold text-slate-700 mb-2">Sin asignaciones</h4>
              <p className="text-sm text-slate-500">No tienes rutinas o dietas programadas para este día</p>
            </div>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {/* Professional Header */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50 px-6 py-5 border-b border-slate-100">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-slate-900 mb-1 capitalize">
                {format(day.date, "EEEE", { locale: es })}
              </h3>
              <p className="text-sm text-slate-600 font-medium">
                {format(day.date, "d 'de' MMMM, yyyy", { locale: es })}
              </p>
              {isToday(day.date) && (
                <Badge className="mt-2 bg-blue-100 text-blue-700 border-blue-200">
                  Hoy
                </Badge>
              )}
            </div>
          </div>

          <div className="p-6 space-y-4">
            {day.hasRoutine && (
              <Card className="border-0 bg-gradient-to-r from-blue-50 to-cyan-50 cursor-pointer hover:from-blue-100 hover:to-cyan-100 transition-all duration-300 shadow-md hover:shadow-lg" onClick={() => handleDayClick(day)}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                      <Dumbbell className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-base mb-1">Rutina de Ejercicio</h4>
                      <p className="text-sm text-slate-600 truncate mb-2">{day.routineData?.nombre}</p>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-1 text-blue-600">
                          <Timer className="w-3 h-3" />
                          <span className="font-medium">{day.routineData?.duracion || '45'} min</span>
                        </div>
                        <div className="flex items-center gap-1 text-blue-600">
                          <Target className="w-3 h-3" />
                          <span className="font-medium">{day.routineData?.nivel || 'Intermedio'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-blue-500">
                      <PlayCircle className="w-6 h-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {day.hasDiet && (
              <Card className="border-0 bg-gradient-to-r from-emerald-50 to-green-50 cursor-pointer hover:from-emerald-100 hover:to-green-100 transition-all duration-300 shadow-md hover:shadow-lg" onClick={() => handleDayClick(day)}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                      <Apple className="w-7 h-7 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 text-base mb-1">Plan Nutricional</h4>
                      <p className="text-sm text-slate-600 truncate mb-2">{day.dietData?.dieta?.nombre || 'Plan personalizado'}</p>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-1 text-emerald-600">
                          <Flame className="w-3 h-3" />
                          <span className="font-medium">{day.dietData?.dieta?.caloriasObjetivo || 2000} kcal</span>
                        </div>
                        <div className="flex items-center gap-1 text-emerald-600">
                          <Activity className="w-3 h-3" />
                          <span className="font-medium">{day.dietData?.dieta?.tipo || 'Equilibrada'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-emerald-500">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!day.hasRoutine && !day.hasDiet && (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CalendarDays className="w-10 h-10 text-slate-400" />
                </div>
                <h4 className="text-lg font-semibold text-slate-700 mb-2">Sin asignaciones</h4>
                <p className="text-sm text-slate-500 max-w-xs mx-auto">No tienes rutinas o dietas programadas para este día</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderWeekView = () => {
    if (calendarDays.length === 0) {
      return (
        <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="w-10 h-10 text-slate-400" />
              </div>
              <h4 className="text-lg font-semibold text-slate-700 mb-2">Sin asignaciones esta semana</h4>
              <p className="text-sm text-slate-500">No tienes rutinas o dietas programadas para esta semana</p>
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {/* Header for assigned days */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50 px-4 py-3 border-b border-slate-100">
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900">Días con Asignaciones</h3>
              <p className="text-sm text-slate-600">Semana del {format(startOfWeek(currentDate, { weekStartsOn: 1 }), "d MMM", { locale: es })} al {format(endOfWeek(currentDate, { weekStartsOn: 1 }), "d MMM yyyy", { locale: es })}</p>
            </div>
          </div>

          {/* Grid responsive para días con asignaciones */}
          <div className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {calendarDays.map((day, index) => {
                const dayIsToday = isToday(day.date);
                const hasAssignments = day.hasRoutine || day.hasDiet;

                return (
                  <div
                    key={index}
                    onClick={() => hasAssignments && handleDayClick(day)}
                    className={`
                      p-4 rounded-xl border-2 transition-all duration-300 relative cursor-pointer
                      ${dayIsToday 
                        ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-md' 
                        : 'border-slate-200 bg-white hover:shadow-lg hover:border-blue-300'
                      }
                    `}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={`text-lg font-bold ${
                        dayIsToday ? 'text-blue-700' : 'text-slate-900'
                      }`}>
                        {format(day.date, 'EEEE d', { locale: es })}
                      </div>
                      {dayIsToday && (
                        <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">
                          Hoy
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-2">
                      {day.hasRoutine && (
                        <div className="flex items-center gap-2 text-sm bg-gradient-to-r from-blue-50 to-blue-100 p-2 rounded-lg">
                          <Dumbbell className="w-4 h-4 text-blue-600" />
                          <span className="font-medium text-blue-800">Rutina de Ejercicio</span>
                        </div>
                      )}
                      {day.hasDiet && (
                        <div className="flex items-center gap-2 text-sm bg-gradient-to-r from-emerald-50 to-emerald-100 p-2 rounded-lg">
                          <Apple className="w-4 h-4 text-emerald-600" />
                          <span className="font-medium text-emerald-800">Plan Nutricional</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderMonthView = () => {
    if (calendarDays.length === 0) {
      return (
        <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
          <CardContent className="p-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="w-10 h-10 text-slate-400" />
              </div>
              <h4 className="text-lg font-semibold text-slate-700 mb-2">Sin asignaciones este mes</h4>
              <p className="text-sm text-slate-500">No tienes rutinas o dietas programadas para este período</p>
            </div>
          </CardContent>
        </Card>
      );
    }

    // Agrupar días por semana para mejor visualización
    const groupDaysByWeek = () => {
      const weeks: DayAssignment[][] = [];
      let currentWeek: DayAssignment[] = [];
      
      calendarDays.forEach((day, index) => {
        if (currentWeek.length === 0) {
          currentWeek.push(day);
        } else {
          const lastDay = currentWeek[currentWeek.length - 1];
          const daysDiff = Math.abs(day.date.getTime() - lastDay.date.getTime()) / (1000 * 60 * 60 * 24);
          
          if (daysDiff <= 7 && currentWeek.length < 7) {
            currentWeek.push(day);
          } else {
            weeks.push([...currentWeek]);
            currentWeek = [day];
          }
        }
      });
      
      if (currentWeek.length > 0) {
        weeks.push(currentWeek);
      }
      
      return weeks;
    };

    const weekGroups = groupDaysByWeek();

    return (
      <Card className="bg-white border-0 shadow-xl rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {/* Header for assigned days */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50 px-4 py-3 border-b border-slate-100">
            <div className="text-center">
              <h3 className="text-lg font-bold text-slate-900">Días con Asignaciones</h3>
              <p className="text-sm text-slate-600">{format(currentDate, "MMMM yyyy", { locale: es })}</p>
            </div>
          </div>

          {/* Lista de días con asignaciones agrupados */}
          <div className="p-4">
            <div className="space-y-6">
              {weekGroups.map((week, weekIndex) => (
                <div key={weekIndex} className="space-y-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    Semana {weekIndex + 1}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {week.map((day, dayIndex) => {
                      const dayIsToday = isToday(day.date);
                      const hasAssignments = day.hasRoutine || day.hasDiet;

                      return (
                        <div
                          key={dayIndex}
                          onClick={() => hasAssignments && handleDayClick(day)}
                          className={`
                            p-3 rounded-xl border-2 transition-all duration-300 relative cursor-pointer
                            ${dayIsToday 
                              ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-md' 
                              : 'border-slate-200 bg-white hover:shadow-lg hover:border-blue-300'
                            }
                          `}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className={`text-sm font-bold ${
                              dayIsToday ? 'text-blue-700' : 'text-slate-900'
                            }`}>
                              {format(day.date, 'EEE d', { locale: es })}
                            </div>
                            {dayIsToday && (
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            )}
                          </div>

                          <div className="flex gap-1">
                            {day.hasRoutine && (
                              <div className="w-2 h-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full"></div>
                            )}
                            {day.hasDiet && (
                              <div className="w-2 h-2 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full"></div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header Section */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 via-purple-600/20 to-transparent"></div>
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                    <CalendarDays className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">Mis Asignaciones</h1>
                    <p className="text-white/70 text-sm font-medium">Calendario de rutinas y dietas</p>
                  </div>
                </div>
              </div>

              {/* Professional Stats Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10 hover:bg-white/10 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Dumbbell className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{activeRoutines}</div>
                      <div className="text-xs text-white/60 uppercase tracking-wide font-semibold">Rutinas</div>
                    </div>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full w-3/4"></div>
                  </div>
                </div>

                <div className="bg-white/5 backdrop-blur-sm rounded-2xl p-5 border border-white/10 hover:bg-white/10 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl flex items-center justify-center shadow-lg">
                      <Apple className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{activeDiets}</div>
                      <div className="text-xs text-white/60 uppercase tracking-wide font-semibold">Dietas</div>
                    </div>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-green-400 rounded-full w-4/5"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced decorative elements */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-gradient-to-br from-blue-500/30 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-gradient-to-tr from-purple-500/30 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute top-20 right-10 w-24 h-24 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-full blur-2xl"></div>
            <div className="absolute bottom-16 left-16 w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-transparent rounded-full blur-2xl"></div>
          </div>
        </section>

        {/* Navigation Controls */}
        <section className="px-4 py-4">
          {/* Professional Navigation Header */}
          <div className="bg-white rounded-2xl shadow-lg border border-slate-100 p-4 mb-4">
            <div className="flex items-center justify-between mb-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigateCalendar('prev')}
                className="h-10 w-10 p-0 rounded-xl hover:bg-slate-100 disabled:opacity-30 transition-all duration-200"
                disabled={(() => {
                  const { minDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return endOfMonth(currentDate) < minDate;
                  } else if (viewMode === 'week') {
                    return endOfWeek(currentDate, { weekStartsOn: 1 }) < minDate;
                  } else {
                    return currentDate <= minDate;
                  }
                })()}
              >
                <ChevronLeft className="w-5 h-5 text-slate-600" />
              </Button>
              
              <div className="text-center">
                <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                  {getViewTitle()}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {viewMode === 'day' ? 'Vista diaria' : viewMode === 'week' ? 'Vista semanal' : 'Vista mensual'}
                </p>
              </div>
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigateCalendar('next')}
                className="h-10 w-10 p-0 rounded-xl hover:bg-slate-100 disabled:opacity-30 transition-all duration-200"
                disabled={(() => {
                  const { maxDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return startOfMonth(currentDate) > maxDate;
                  } else if (viewMode === 'week') {
                    return startOfWeek(currentDate, { weekStartsOn: 1 }) > maxDate;
                  } else {
                    return currentDate >= maxDate;
                  }
                })()}
              >
                <ChevronRight className="w-5 h-5 text-slate-600" />
              </Button>
            </div>

            {/* Enhanced View Mode Selector */}
            <div className="flex justify-center">
              <div className="flex bg-slate-50 rounded-xl p-1 border border-slate-200">
                <Button
                  variant={viewMode === 'day' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('day')}
                  className={`px-4 h-8 rounded-lg text-xs font-medium transition-all duration-200 ${
                    viewMode === 'day' 
                      ? 'bg-white shadow-sm text-slate-900 border border-slate-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <List className="w-3 h-3 mr-2" />
                  Día
                </Button>
                <Button
                  variant={viewMode === 'week' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('week')}
                  className={`px-4 h-8 rounded-lg text-xs font-medium transition-all duration-200 ${
                    viewMode === 'week' 
                      ? 'bg-white shadow-sm text-slate-900 border border-slate-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <Grid3X3 className="w-3 h-3 mr-2" />
                  Semana
                </Button>
                <Button
                  variant={viewMode === 'month' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('month')}
                  className={`px-4 h-8 rounded-lg text-xs font-medium transition-all duration-200 ${
                    viewMode === 'month' 
                      ? 'bg-white shadow-sm text-slate-900 border border-slate-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  <CalendarIcon className="w-3 h-3 mr-2" />
                  Mes
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Calendar Views */}
        <section className="px-4">
          {viewMode === 'day' && renderDayView()}
          {viewMode === 'week' && renderWeekView()}
          {viewMode === 'month' && renderMonthView()}
        </section>

        {/* Professional Assignment Period Info */}
        <section className="px-4 py-3">
          <Card className="bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 border-0 shadow-lg rounded-2xl overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <Clock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Período de Visualización</h4>
                  <p className="text-xs text-slate-600">Rango de fechas disponibles</p>
                </div>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-xl p-3 border border-white/50">
                <p className="text-xs text-slate-700 font-medium">
                  {(() => {
                    const { maxDate } = getNavigationLimits();
                    const today = new Date();
                    const daysDiff = Math.ceil((maxDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                    return `Mostrando hasta ${format(maxDate, "d 'de' MMMM, yyyy", { locale: es })} (${daysDiff} días desde hoy)`;
                  })()}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Professional Legend */}
        <section className="px-4 py-3">
          <Card className="bg-white border-0 shadow-lg rounded-2xl">
            <CardContent className="p-4">
              <h4 className="text-sm font-bold text-slate-900 mb-4 text-center">Leyenda</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl border border-blue-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md">
                    <Dumbbell className="w-4 h-4 text-white"/>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Rutinas</div>
                    <div className="text-[10px] text-slate-600">Ejercicio</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center shadow-md">
                   <Apple className="w-4 h-4 text-white"/>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Dietas</div>
                    <div className="text-[10px] text-slate-600">Nutrición</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Modal de Vista Previa */}
      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              {selectedDay && format(selectedDay.date, "d 'de' MMMM, yyyy", { locale: es })}
            </DialogTitle>
          </DialogHeader>

          {selectedDay && (
            <div className="space-y-4">
              {/* Rutina del día */}
              {selectedDay.hasRoutine && selectedDay.routineData && (
                <Card className="border-blue-200 bg-blue-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-blue-800">
                      <Dumbbell className="w-5 h-5" />
                      Rutina de Ejercicio
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <h4 className="font-semibold text-slate-800 mb-1">
                        {selectedDay.routineData.nombre}
                      </h4>
                      <p className="text-sm text-slate-600 mb-2">
                        {selectedDay.routineData.descripcion}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Timer className="w-4 h-4 text-blue-600" />
                        <span>{selectedDay.routineData.duracion || '45'} min</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Target className="w-4 h-4 text-blue-600" />
                        <span>{selectedDay.routineData.nivel || 'Intermedio'}</span>
                      </div>
                    </div>

                    {selectedDay.routineData.ejercicios && selectedDay.routineData.ejercicios.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-slate-700 mb-2">Ejercicios:</p>
                        <div className="space-y-1">
                          {selectedDay.routineData.ejercicios.slice(0, 3).map((ejercicio: any, index: number) => (
                            <div key={index} className="flex items-center gap-2 text-sm text-slate-600">
                              <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                              <span>{ejercicio.nombre}</span>
                            </div>
                          ))}
                          {selectedDay.routineData.ejercicios.length > 3 && (
                            <div className="text-xs text-blue-600 font-medium">
                              +{selectedDay.routineData.ejercicios.length - 3} ejercicios más
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Dieta del día */}
              {selectedDay.hasDiet && selectedDay.dietData && (
                <Card className="border-green-200 bg-green-50">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-green-800">
                      <Apple className="w-5 h-5" />
                      Plan Nutricional
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <h4 className="font-semibold text-slate-800 mb-1">
                        {selectedDay.dietData.dieta?.nombre || 'Plan Nutricional'}
                      </h4>
                      <p className="text-sm text-slate-600 mb-2">
                        {selectedDay.dietData.dieta?.descripcion || 'Plan personalizado de alimentación'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Flame className="w-4 h-4 text-green-600" />
                        <span>{selectedDay.dietData.dieta?.caloriasObjetivo || 2000} kcal</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Activity className="w-4 h-4 text-green-600" />
                        <span>{selectedDay.dietData.dieta?.tipo || 'Equilibrada'}</span>
                      </div>
                    </div>

                    {selectedDay.dietData.fechaInicio && selectedDay.dietData.fechaFin && (
                      <div className="bg-white/70 rounded-lg p-3">
                        <p className="text-xs text-slate-600 mb-1">Período activo:</p>
                        <p className="text-sm font-medium text-slate-800">
                          {format(new Date(selectedDay.dietData.fechaInicio), "d MMM", { locale: es })} - {format(new Date(selectedDay.dietData.fechaFin), "d MMM yyyy", { locale: es })}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="pt-2">
                <Button
                  onClick={() => setShowModal(false)}
                  className="w-full bg-slate-600 hover:bg-slate-700"
                >
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPath="/user/assignments" />
    </div>
  );
}
