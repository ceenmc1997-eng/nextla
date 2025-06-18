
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

type ViewMode = 'month';

export default function UserAssignments() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [viewMode] = useState<'month'>('month');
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
  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  const { data: dietas = [] } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  // Función para formatear objetivos eliminando guiones bajos
  const formatObjective = (objetivo: string) => {
    if (!objetivo) return "No especificado";
    return objetivo.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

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

  // Generar días según la vista
  const generateCalendarDays = (): DayAssignment[] => {
    const days: DayAssignment[] = [];

    if (viewMode === 'month') {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

      let currentCalendarDate = calendarStart;
      while (currentCalendarDate <= calendarEnd) {
        days.push(getDayAssignment(currentCalendarDate));
        currentCalendarDate = addDays(currentCalendarDate, 1);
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

    if (viewMode === 'month') {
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
      }
    } else {
      // Para navegación hacia atrás, verificar que no sea anterior al mes que contiene la fecha mínima
      if (viewMode === 'month') {
        const endOfNewMonth = endOfMonth(newDate);
        if (endOfNewMonth >= minDate) {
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
    return format(currentDate, "MMMM yyyy", { locale: es });
  };

  const renderMonthView = () => {
    // Mostrar calendario mensual completo con todas las semanas
    const getCompleteMonthCalendar = () => {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);

      // Obtener el primer día de la primera semana del mes
      const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
      // Obtener el último día de la última semana del mes
      const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

      const completeDays: DayAssignment[] = [];
      let currentCalendarDate = calendarStart;

      // Generar todos los días del calendario mensual completo
      while (currentCalendarDate <= calendarEnd) {
        completeDays.push(getDayAssignment(currentCalendarDate));
        currentCalendarDate = addDays(currentCalendarDate, 1);
      }

      return completeDays;
    };

    const completeMonthDays = getCompleteMonthCalendar();

    return (
      <Card className="bg-slate-900 border-0 shadow-2xl rounded-3xl overflow-hidden">
        <CardContent className="p-0">
          {/* Header del calendario con navegación integrada */}
          <div className="p-6 pb-4">
            <div className="flex items-center justify-between mb-6">
              {/* Navegación izquierda */}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigateCalendar('prev')}
                className="h-12 w-12 p-0 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 transition-all duration-200 border border-slate-700"
                disabled={(() => {
                  const { minDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return endOfMonth(currentDate) < minDate;
                  } else {
                    return currentDate <= minDate;
                  }
                })()}
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </Button>

              {/* Título del mes/año */}
              <div className="text-center">
                <h3 className="text-2xl font-bold text-white tracking-tight capitalize">
                  {format(currentDate, "MMMM", { locale: es })}
                </h3>
                <p className="text-slate-400 font-medium text-sm">
                  {format(currentDate, "yyyy")}
                </p>
              </div>

              {/* Navegación derecha */}
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => navigateCalendar('next')}
                className="h-12 w-12 p-0 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 transition-all duration-200 border border-slate-700"
                disabled={(() => {
                  const { maxDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return startOfMonth(currentDate) > maxDate;
                  } else {
                    return currentDate >= maxDate;
                  }
                })()}
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </Button>
            </div>

            {/* Header de días de la semana */}
            <div className="grid grid-cols-7 gap-1 mb-4">
              {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day, index) => (
                <div key={day} className={`text-center py-3 text-xs font-bold uppercase tracking-wider ${
                  index === 0 || index === 6 ? 'text-purple-400' : 'text-slate-400'
                }`}>
                  {day}
                </div>
              ))}
            </div>
          </div>

          {/* Grid del calendario */}
          <div className="px-6 pb-6">
            <div className="grid grid-cols-7 gap-1">
              {completeMonthDays.map((day, index) => {
                const dayIsToday = isToday(day.date);
                const isCurrentMonth = isSameMonth(day.date, currentDate);
                const hasAssignments = day.hasRoutine || day.hasDiet;
                const { minDate, maxDate } = getNavigationLimits();
                const isWithinAssignmentRange = day.date >= minDate && day.date <= maxDate;

                const today = new Date();
                const isPastDay = day.date < startOfDay(today);

                return (
                  <div
                    key={index}
                    onClick={() => hasAssignments && isWithinAssignmentRange && handleDayClick(day)}
                    className={`
                      aspect-square rounded-xl text-center relative transition-all duration-300 min-h-[50px] flex flex-col justify-center items-center group overflow-hidden border-2
                      ${dayIsToday 
                        ? 'bg-gradient-to-br from-white to-gray-50 text-slate-900 shadow-lg cursor-pointer border-blue-400 ring-2 ring-blue-200' 
                        : isCurrentMonth 
                          ? isWithinAssignmentRange
                            ? hasAssignments 
                              ? 'bg-gradient-to-br from-slate-800 to-slate-750 hover:from-slate-700 hover:to-slate-650 cursor-pointer border-slate-600 hover:border-slate-500 hover:shadow-lg transform hover:-translate-y-1' 
                              : 'bg-gradient-to-br from-slate-800/50 to-slate-800/40 border-slate-700/30'
                            : 'bg-gradient-to-br from-slate-800/30 to-slate-800/20 opacity-50 border-slate-700/20'
                          : 'bg-gradient-to-br from-slate-800/20 to-slate-800/10 opacity-30 border-slate-700/10'
                      }
                    `}
                  >
                    {/* Brillo sutil en hover */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>

                    {/* Patrón diagonal mejorado para días pasados */}
                    {isPastDay && isCurrentMonth && (
                      <div 
                        className="absolute inset-0 opacity-25 rounded-xl"
                        style={{
                          backgroundImage: `repeating-linear-gradient(
                            45deg,
                            transparent,
                            transparent 3px,
                            rgba(148, 163, 184, 0.4) 3px,
                            rgba(148, 163, 184, 0.4) 5px
                          )`
                        }}
                      />
                    )}

                    {/* Efecto de resplandor para día actual */}
                    {dayIsToday && (
                      <div className="absolute -inset-2 bg-blue-400/20 rounded-2xl blur-md animate-pulse"></div>
                    )}

                    <div className={`text-sm font-bold mb-1 relative z-10 transition-colors duration-200 ${
                      dayIsToday ? 'text-slate-900' : 
                      isCurrentMonth 
                        ? isWithinAssignmentRange ? 'text-white group-hover:text-blue-200' : 'text-slate-500'
                        : 'text-slate-600'
                    }`}>
                      {format(day.date, 'd')}
                    </div>

                    {/* Indicadores de asignaciones mejorados con animación */}
                    <div className="flex justify-center gap-1.5 relative z-10">
                      {day.hasRoutine && (
                        <div className="relative">
                          <div className="w-2.5 h-2.5 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full shadow-md group-hover:scale-125 transition-all duration-300 group-hover:shadow-blue-400/50"></div>
                          {/* Pulso para indicadores activos */}
                          <div className="absolute inset-0 w-2.5 h-2.5 bg-blue-400 rounded-full animate-ping opacity-20"></div>
                        </div>
                      )}
                      {day.hasDiet && (
                        <div className="relative">
                          <div className="w-2.5 h-2.5 bg-gradient-to-br from-emerald-400 to-green-600 rounded-full shadow-md group-hover:scale-125 transition-all duration-300 group-hover:shadow-emerald-400/50"></div>
                          <div className="absolute inset-0 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping opacity-20"></div>
                        </div>
                      )}
                    </div>

                    {/* Indicador de día especial mejorado */}
                    {hasAssignments && day.hasRoutine && day.hasDiet && (
                      <div className="absolute -top-1 -right-1 z-20">
                        <div className="w-4 h-4 bg-gradient-to-br from-purple-400 via-pink-400 to-purple-600 rounded-full shadow-lg border-2 border-white/20"></div>
                        <div className="absolute inset-0 w-4 h-4 bg-purple-400 rounded-full animate-ping opacity-30"></div>
                      </div>
                    )}

                    

                    {/* Tooltip hover mejorado */}
                    {hasAssignments && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-all duration-200 delay-300 bg-slate-900/95 backdrop-blur-sm text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap z-30 border border-slate-700/50 shadow-xl">
                        <div className="flex items-center gap-2">
                          {day.hasRoutine && (
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                              <span>Rutina</span>
                            </div>
                          )}
                          {day.hasDiet && (
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                              <span>Dieta</span>
                            </div>
                          )}
                        </div>
                        {/* Flecha del tooltip */}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900/95"></div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leyenda integrada en el calendario mejorada */}
          <div className="px-6 pb-6">
            <div className="grid grid-cols-3 gap-3">
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-slate-800/60 to-slate-800/40 rounded-xl border border-slate-700/50 hover:border-blue-400/30 transition-all duration-300 hover:bg-slate-800/70">
                <div className="relative">
                  <div className="w-4 h-4 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full shadow-lg"></div>
                  <div className="absolute inset-0 w-4 h-4 bg-blue-400 rounded-full animate-ping opacity-20"></div>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Rutinas</div>
                  <div className="text-[10px] text-slate-400">Ejercicio</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-slate-800/60 to-slate-800/40 rounded-xl border border-slate-700/50 hover:border-emerald-400/30 transition-all duration-300 hover:bg-slate-800/70">
                <div className="relative">
                  <div className="w-4 h-4 bg-gradient-to-br from-emerald-400 to-green-600 rounded-full shadow-lg"></div>
                  <div className="absolute inset-0 w-4 h-4 bg-emerald-400 rounded-full animate-ping opacity-20"></div>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Dietas</div>
                  <div className="text-[10px] text-slate-400">Nutrición</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-slate-800/60 to-slate-800/40 rounded-xl border border-slate-700/50 hover:border-purple-400/30 transition-all duration-300 hover:bg-slate-800/70">
                <div className="relative">
                  <div className="w-4 h-4 bg-gradient-to-br from-purple-400 via-pink-400 to-purple-600 rounded-full shadow-lg"></div>
                  <div className="absolute inset-0 w-4 h-4 bg-purple-400 rounded-full animate-ping opacity-20"></div>
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Completo</div>
                  <div className="text-[10px] text-slate-400">Todo</div>
                </div>
              </div>
            </div>
            
            {/* Información adicional */}
            <div className="mt-4 p-3 bg-gradient-to-r from-slate-800/30 to-slate-700/30 rounded-lg border border-slate-600/30">
              <div className="flex items-center justify-center gap-2 text-xs text-slate-300">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span>Toca cualquier día con asignaciones para ver detalles</span>
              </div>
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
        {/* Header Section with Enhanced Professional Design */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-white via-slate-50/80 to-blue-50/60 rounded-3xl p-6 relative overflow-hidden border border-slate-200/50 shadow-xl backdrop-blur-sm">
            {/* Dynamic floating elements */}
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-4 -right-4 w-32 h-32 bg-gradient-to-br from-purple-200/40 to-purple-300/30 rounded-full blur-2xl animate-pulse"></div>
              <div className="absolute -bottom-6 -left-6 w-40 h-40 bg-gradient-to-tr from-blue-200/30 to-indigo-300/40 rounded-full blur-3xl animate-pulse delay-700"></div>
              <div className="absolute top-1/2 right-1/4 w-20 h-20 bg-gradient-to-br from-emerald-200/25 to-teal-300/35 rounded-full blur-xl animate-pulse delay-1000"></div>
            </div>
            
            <div className="relative z-10">
              {/* Enhanced Title with Subtle Animation */}
              <div className="flex items-center justify-between mb-6 group">
                <div className="space-y-1">
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-800 via-slate-700 to-slate-600 bg-clip-text text-transparent tracking-tight">
                    Mis asignaciones
                  </h1>
                  <p className="text-sm text-slate-500 font-medium">Gestiona tu progreso diario</p>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-slate-500 hover:text-slate-700 hover:bg-white/60 rounded-xl p-2 transition-all duration-300 hover:scale-105 hover:shadow-lg backdrop-blur-sm border border-slate-200/50"
                >
                  <Grid3X3 className="w-5 h-5" />
                </Button>
              </div>

              {/* Enhanced Stats Cards with Real-time Data */}
              <div className="grid grid-cols-2 gap-4 mb-5">
                {/* Rutinas Card */}
                <div className="group bg-white/80 backdrop-blur-sm rounded-2xl p-5 shadow-lg border border-slate-200/60 hover:shadow-xl transition-all duration-500 hover:-translate-y-1 hover:border-purple-200/60">
                  <div className="flex items-start justify-between mb-4">
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-br from-purple-100 to-purple-200 rounded-2xl flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 shadow-lg">
                        <Dumbbell className="w-7 h-7 text-purple-600" />
                      </div>
                      {activeRoutines > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full animate-ping opacity-75"></div>
                      )}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-slate-400 hover:text-slate-600 h-8 w-8 p-0 rounded-lg hover:bg-purple-50 transition-all duration-200"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="mb-3">
                    <div className="text-3xl font-bold text-slate-800 mb-1 group-hover:text-purple-700 transition-colors duration-300">
                      {activeRoutines}
                    </div>
                    <div className="text-sm text-slate-500 font-medium">Rutinas activas</div>
                  </div>
                  {/* Enhanced Progress with Animation */}
                  <div className="flex items-center gap-3 text-xs">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-400 to-purple-500 rounded-full transition-all duration-1000 ease-out shadow-sm"
                        style={{ 
                          width: activeRoutines > 0 ? '75%' : '0%',
                          animation: 'progressFill 1.5s ease-out'
                        }}
                      ></div>
                    </div>
                    <span className="text-slate-500 font-semibold">75%</span>
                  </div>
                </div>

                {/* Dietas Card */}
                <div className="group bg-white/80 backdrop-blur-sm rounded-2xl p-5 shadow-lg border border-slate-200/60 hover:shadow-xl transition-all duration-500 hover:-translate-y-1 hover:border-emerald-200/60">
                  <div className="flex items-start justify-between mb-4">
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-2xl flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300 shadow-lg">
                        <Apple className="w-7 h-7 text-emerald-600" />
                      </div>
                      {activeDiets > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full animate-ping opacity-75"></div>
                      )}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-slate-400 hover:text-slate-600 h-8 w-8 p-0 rounded-lg hover:bg-emerald-50 transition-all duration-200"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="mb-3">
                    <div className="text-3xl font-bold text-slate-800 mb-1 group-hover:text-emerald-700 transition-colors duration-300">
                      {activeDiets}
                    </div>
                    <div className="text-sm text-slate-500 font-medium">Planes nutricionales</div>
                  </div>
                  {/* Enhanced Progress with Animation */}
                  <div className="flex items-center gap-3 text-xs">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-full transition-all duration-1000 ease-out shadow-sm"
                        style={{ 
                          width: activeDiets > 0 ? '80%' : '0%',
                          animation: 'progressFill 1.5s ease-out 0.3s both'
                        }}
                      ></div>
                    </div>
                    <span className="text-slate-500 font-semibold">80%</span>
                  </div>
                </div>
              </div>

              {/* Enhanced Weekly Progress Section */}
              <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-5 border border-slate-200/50 shadow-lg hover:shadow-xl transition-all duration-300 group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-md">
                        <CalendarDays className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 mb-1">Progreso semanal</h3>
                      <p className="text-sm text-slate-500">Tu avance esta semana</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-2xl font-bold text-slate-800 group-hover:text-blue-600 transition-colors duration-300">66%</div>
                      <div className="text-xs text-slate-500 font-medium">Completado</div>
                    </div>
                    <div className="relative w-16 h-16">
                      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
                        <circle 
                          cx="32" 
                          cy="32" 
                          r="26" 
                          fill="none" 
                          stroke="#e2e8f0" 
                          strokeWidth="4"
                        />
                        <circle 
                          cx="32" 
                          cy="32" 
                          r="26" 
                          fill="none" 
                          stroke="url(#circularGradient)" 
                          strokeWidth="4" 
                          strokeDasharray={`${66 * 1.63} ${100 * 1.63}`} 
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                          style={{ animation: 'drawCircle 2s ease-out 0.5s both' }}
                        />
                        <defs>
                          <linearGradient id="circularGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#3b82f6" />
                            <stop offset="100%" stopColor="#1d4ed8" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Add custom CSS animations */}
          <style jsx>{`
            @keyframes progressFill {
              from { width: 0%; }
              to { width: var(--target-width); }
            }
            
            @keyframes drawCircle {
              from { stroke-dasharray: 0 163; }
              to { stroke-dasharray: var(--target-dash) 163; }
            }
            
            .animate-float {
              animation: float 6s ease-in-out infinite;
            }
            
            @keyframes float {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-10px) rotate(180deg); }
            }
          `}</style>
        </section>

        {/* Calendar Section */}
        <section className="px-4">
          {renderMonthView()}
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
                        <span>{selectedDay.routineData.nivel ? formatObjective(selectedDay.routineData.nivel) : 'Intermedio'}</span>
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
                        <span>{selectedDay.dietData.dieta?.tipo ? formatObjective(selectedDay.dietData.dieta?.tipo) : 'Equilibrada'}</span>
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
