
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

                    {/* Barra de progreso sutil en la parte inferior para días con asignaciones */}
                    {hasAssignments && isWithinAssignmentRange && (
                      <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-6 h-0.5 bg-gradient-to-r from-blue-400 to-emerald-400 rounded-full opacity-60 group-hover:opacity-100 transition-opacity"></div>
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
        {/* Header Section Mejorado */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 rounded-3xl p-6 relative overflow-hidden border border-slate-700/50 shadow-2xl">
            {/* Efectos de fondo avanzados */}
            <div className="absolute inset-0">
              {/* Gradientes animados */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-500/30 via-purple-500/20 to-transparent rounded-full blur-3xl animate-pulse"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-500/20 via-blue-500/15 to-transparent rounded-full blur-2xl animate-pulse delay-1000"></div>
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-gradient-to-r from-cyan-400/10 to-blue-400/10 rounded-full blur-xl animate-ping"></div>
              
              {/* Partículas flotantes */}
              <div className="absolute top-8 right-12 w-2 h-2 bg-blue-400/60 rounded-full animate-bounce delay-300"></div>
              <div className="absolute top-16 right-24 w-1 h-1 bg-purple-400/60 rounded-full animate-bounce delay-700"></div>
              <div className="absolute bottom-12 left-16 w-1.5 h-1.5 bg-cyan-400/60 rounded-full animate-bounce delay-1000"></div>
              <div className="absolute bottom-20 left-32 w-1 h-1 bg-blue-300/60 rounded-full animate-bounce delay-1500"></div>
              
              {/* Grid pattern sutil */}
              <div className="absolute inset-0 opacity-5">
                <div className="grid grid-cols-12 h-full">
                  {[...Array(12)].map((_, i) => (
                    <div key={i} className="border-r border-white/20"></div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="relative z-10">
              {/* Header superior con información del usuario */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                      <CalendarIcon className="w-6 h-6 text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-slate-900 animate-pulse"></div>
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold text-white bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                      Mis Asignaciones
                    </h1>
                    <p className="text-blue-200/80 text-sm">
                      {format(new Date(), "EEEE, d 'de' MMMM", { locale: es })}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-blue-200 hover:text-white hover:bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl transition-all duration-300 group"
                  >
                    <Settings className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-blue-200 hover:text-white hover:bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl transition-all duration-300"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Métricas principales con animaciones */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Rutinas Card Mejorado */}
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl hover:bg-white/15 transition-all duration-500 group hover:scale-105 hover:shadow-2xl">
                  <div className="flex items-start justify-between mb-4">
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <Dumbbell className="w-7 h-7 text-white group-hover:rotate-12 transition-transform duration-300" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                        <Sparkles className="w-3 h-3 text-white" />
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="text-xs text-blue-200/70 mb-1">Activas</div>
                      <div className="text-2xl font-bold text-white">
                        {activeRoutines}
                      </div>
                      <div className="text-xs text-purple-300 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        +12% sem.
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm font-medium text-white mb-2">Rutinas de Ejercicio</div>
                      <div className="text-xs text-blue-200/80">Progreso semanal</div>
                    </div>
                    
                    {/* Barra de progreso avanzada */}
                    <div className="relative">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden relative">
                          <div 
                            className="h-full bg-gradient-to-r from-purple-400 to-purple-500 rounded-full relative overflow-hidden transition-all duration-1000 ease-out"
                            style={{ width: `${Math.min(100, (activeRoutines / Math.max(1, activeRoutines + activeDiets)) * 100)}%` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-purple-300">
                          {Math.round((activeRoutines / Math.max(1, activeRoutines + activeDiets)) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dietas Card Mejorado */}
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 shadow-xl hover:bg-white/15 transition-all duration-500 group hover:scale-105 hover:shadow-2xl">
                  <div className="flex items-start justify-between mb-4">
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-green-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                        <Apple className="w-7 h-7 text-white group-hover:rotate-12 transition-transform duration-300" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center">
                        <Flame className="w-3 h-3 text-white" />
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <div className="text-xs text-blue-200/70 mb-1">Planes</div>
                      <div className="text-2xl font-bold text-white">
                        {activeDiets}
                      </div>
                      <div className="text-xs text-emerald-300 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        +8% sem.
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm font-medium text-white mb-2">Planes Nutricionales</div>
                      <div className="text-xs text-blue-200/80">Adherencia actual</div>
                    </div>
                    
                    {/* Barra de progreso avanzada */}
                    <div className="relative">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden relative">
                          <div 
                            className="h-full bg-gradient-to-r from-emerald-400 to-green-500 rounded-full relative overflow-hidden transition-all duration-1000 ease-out"
                            style={{ width: `${Math.min(100, (activeDiets / Math.max(1, activeRoutines + activeDiets)) * 100)}%` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-emerald-300">
                          {Math.round((activeDiets / Math.max(1, activeRoutines + activeDiets)) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Panel de resumen avanzado */}
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-xl">
                <div className="grid grid-cols-3 gap-4">
                  {/* Progreso General */}
                  <div className="text-center">
                    <div className="relative mx-auto w-16 h-16 mb-3">
                      <svg className="w-16 h-16 transform -rotate-90" viewBox="0 0 64 64">
                        <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4"/>
                        <circle 
                          cx="32" 
                          cy="32" 
                          r="28" 
                          fill="none" 
                          stroke="url(#progressGradient)" 
                          strokeWidth="4" 
                          strokeDasharray={`${((activeRoutines + activeDiets) / Math.max(1, (activeRoutines + activeDiets + 2))) * 175.9} 175.9`}
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                        />
                        <defs>
                          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#60A5FA" />
                            <stop offset="100%" stopColor="#A78BFA" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-xs font-bold text-white">
                          {Math.round(((activeRoutines + activeDiets) / Math.max(1, (activeRoutines + activeDiets + 2))) * 100)}%
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-medium text-white mb-1">Progreso Global</div>
                    <div className="text-xs text-blue-200/70">Esta semana</div>
                  </div>

                  {/* Próxima Sesión */}
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-xs font-medium text-white mb-1">Próxima Sesión</div>
                    <div className="text-xs text-cyan-300">Hoy 16:30</div>
                  </div>

                  {/* Racha Actual */}
                  <div className="text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <Flame className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-xs font-medium text-white mb-1">Racha Actual</div>
                    <div className="text-xs text-orange-300">7 días</div>
                  </div>
                </div>

                {/* Indicador de tiempo real */}
                <div className="mt-4 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-center gap-2 text-xs text-blue-200/80">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span>Sincronizado en tiempo real</span>
                    <div className="text-xs text-blue-300/60">
                      {format(new Date(), "HH:mm")}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
