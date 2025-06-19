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
import { DayDetailModal } from "@/components/DayDetailModal";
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
  const [currentTime, setCurrentTime] = useState(new Date());

  // Real-time clock update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Get contextual greeting and motivational message based on current time
  const getTimeMessage = () => {
    const hour = currentTime.getHours();
    
    const motivationalMessages = {
      morning: [
        "Cada día es una nueva oportunidad para ser más fuerte",
        "Tu cuerpo puede hacerlo, es tu mente la que debes convencer",
        "Comienza con proteínas para energizar tu día",
        "Una buena hidratación es clave para el rendimiento",
        "El desayuno es el combustible de tus metas"
      ],
      afternoon: [
        "Mantén el ritmo, estás haciendo un gran trabajo",
        "Los carbohidratos complejos te darán energía sostenida",
        "Cada ejercicio te acerca más a tu objetivo",
        "Recuerda mantenerte hidratado durante el día",
        "La constancia es la clave del éxito"
      ],
      evening: [
        "Termina el día con fuerza y determinación",
        "Las proteínas magras ayudan a la recuperación muscular",
        "Cada entrenamiento cuenta para tu progreso",
        "Una cena balanceada prepara tu cuerpo para mañana",
        "El descanso es tan importante como el ejercicio"
      ],
      night: [
        "El descanso es cuando tu cuerpo se regenera",
        "Un buen sueño es esencial para la recuperación",
        "Mañana será otro día para superar tus límites",
        "Tu dedicación de hoy se verá en los resultados de mañana",
        "Cada día de constancia te acerca a tu mejor versión"
      ]
    };

    if (hour >= 6 && hour < 12) {
      return {
        greeting: "Buenos días",
        message: motivationalMessages.morning[Math.floor(Math.random() * motivationalMessages.morning.length)],
        emoji: "🌅",
        color: "from-orange-500 to-yellow-500"
      };
    } else if (hour >= 12 && hour < 18) {
      return {
        greeting: "Buenas tardes",
        message: motivationalMessages.afternoon[Math.floor(Math.random() * motivationalMessages.afternoon.length)],
        emoji: "☀️",
        color: "from-emerald-500 to-green-500"
      };
    } else if (hour >= 18 && hour < 22) {
      return {
        greeting: "Buenas tardes",
        message: motivationalMessages.evening[Math.floor(Math.random() * motivationalMessages.evening.length)],
        emoji: "🌆",
        color: "from-indigo-500 to-purple-500"
      };
    } else {
      return {
        greeting: "Buenas noches",
        message: motivationalMessages.night[Math.floor(Math.random() * motivationalMessages.night.length)],
        emoji: "🌙",
        color: "from-slate-600 to-gray-600"
      };
    }
  };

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

  // Queries para obtener datos del usuario con actualización automática
  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 30000, // Actualizar cada 30 segundos
    staleTime: 10000 // Considerar datos obsoletos después de 10 segundos
  });

  const { data: dietas = [] } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 30000, // Actualizar cada 30 segundos
    staleTime: 10000 // Considerar datos obsoletos después de 10 segundos
  });

  // Función para formatear objetivos eliminando guiones bajos
  const formatObjective = (objetivo: string) => {
    if (!objetivo) return "No especificado";
    return objetivo.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Función para obtener el día de la semana (1=Lunes, 7=Domingo)
  const getDayOfWeek = (date: Date): number => {
    const day = date.getDay();
    return day === 0 ? 7 : day; // Convertir domingo (0) a 7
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

    // Normalizar fecha para comparación (sin hora)
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const today = new Date();
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    // No mostrar asignaciones en días pasados (días no utilizables)
    if (dateOnly < todayOnly) {
      return dayAssignment;
    }
    
    // Obtener día de la semana (1=Lunes, 2=Martes, ..., 7=Domingo)
    const diaDeLaSemana = getDayOfWeek(dateOnly);

    // Verificar rutinas activas asignadas al usuario
    rutinas.forEach((rutinaResult: any) => {
      const asignacion = rutinaResult.rutina_asignada;
      const rutina = rutinaResult.rutinas;
      
      if (asignacion && asignacion.activa && rutina) {
        const fechaInicio = new Date(asignacion.fechaInicio);
        const fechaFin = new Date(asignacion.fechaFin);
        
        // Normalizar fechas de rutina (sin hora)
        const inicioOnly = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth(), fechaInicio.getDate());
        const finOnly = new Date(fechaFin.getFullYear(), fechaFin.getMonth(), fechaFin.getDate());

        // Verificar si la fecha está en el rango de asignación
        if (dateOnly >= inicioOnly && dateOnly <= finOnly) {
          // Obtener los ejercicios de la rutina y verificar si este día de la semana tiene ejercicios
          const ejercicios = rutina.ejercicios || [];
          const tieneEjercicios = ejercicios.some((ejercicio: any) => ejercicio.dia === diaDeLaSemana);
          

          
          if (tieneEjercicios) {
            dayAssignment.hasRoutine = true;
            dayAssignment.routineData = rutinaResult;
          }
        }
      }
    });

    // Verificar dietas activas asignadas al usuario
    dietas.forEach((dietaAsignacion: any) => {
      if (dietaAsignacion.activa && dietaAsignacion.dieta) {
        const fechaInicio = new Date(dietaAsignacion.fechaInicio);
        const fechaFin = new Date(dietaAsignacion.fechaFin);
        
        // Normalizar fechas de dieta (sin hora)
        const inicioOnly = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth(), fechaInicio.getDate());
        const finOnly = new Date(fechaFin.getFullYear(), fechaFin.getMonth(), fechaFin.getDate());

        // Verificar si la fecha está en el rango de asignación
        if (dateOnly >= inicioOnly && dateOnly <= finOnly) {
          // Si está en el rango de fechas de asignación, tiene dieta disponible
          dayAssignment.hasDiet = true;
          dayAssignment.dietData = dietaAsignacion;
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
    rutinas.forEach((rutinaResult: any) => {
      const asignacion = rutinaResult.rutina_asignada;
      if (asignacion && asignacion.activa) {
        const fechaFin = new Date(asignacion.fechaFin);
        if (fechaFin > maxAssignmentDate) {
          maxAssignmentDate = fechaFin;
        }
      }
    });

    // Revisar dietas activas
    dietas.forEach((dietaAsignacion: any) => {
      if (dietaAsignacion.activa) {
        const fechaFin = new Date(dietaAsignacion.fechaFin);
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

            {/* Header de días de la semana - empezando en lunes */}
            <div className="grid grid-cols-7 gap-1 mb-4">
              {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day, index) => (
                <div key={day} className={`text-center py-3 text-xs font-bold uppercase tracking-wider ${
                  index === 5 || index === 6 ? 'text-purple-400' : 'text-slate-400'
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
                    onClick={() => {
                      // Siempre permitir click en el día actual si tiene asignaciones
                      if (dayIsToday && hasAssignments) {
                        handleDayClick(day);
                      } else if (hasAssignments && isWithinAssignmentRange) {
                        handleDayClick(day);
                      }
                    }}
                    className={`
                      aspect-square rounded-xl text-center relative transition-all duration-300 min-h-[50px] flex flex-col justify-center items-center group overflow-hidden border-2
                      ${dayIsToday 
                        ? hasAssignments
                          ? 'bg-gradient-to-br from-white to-gray-50 text-slate-900 shadow-lg cursor-pointer border-blue-400 ring-2 ring-blue-200 hover:shadow-xl hover:scale-105' 
                          : 'bg-gradient-to-br from-white to-gray-50 text-slate-900 shadow-lg border-blue-400 ring-2 ring-blue-200'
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
        {/* Header */}
        <section className="px-4 pt-4 pb-2">
          <div className="bg-white rounded-3xl p-6 relative overflow-hidden shadow-2xl border border-gray-100">
            {/* Efectos de fondo animados */}
            <div className="absolute inset-0 opacity-[0.03]">
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-purple-500 rounded-full animate-pulse"></div>
              <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
              <div className="absolute top-1/2 right-1/4 w-16 h-16 bg-emerald-400 rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            <div className="relative z-10">
              {/* Professional Real-Time Clock Header with Motivational Messages */}
              {(() => {
                const timeMessage = getTimeMessage();
                return (
                  <div className={`relative overflow-hidden bg-gradient-to-r ${timeMessage.color} px-6 py-5 text-white rounded-2xl mb-4`}>
                    <div className="absolute inset-0 bg-black/10"></div>
                    
                    {/* Animated Background Elements */}
                    <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                    <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                    <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                    
                    <div className="relative flex items-center gap-4">
                      <div className="relative">
                        <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                          <Clock className="w-7 h-7 text-white animate-pulse" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-white/30 rounded-full flex items-center justify-center">
                          <span className="text-sm animate-bounce">{timeMessage.emoji}</span>
                        </div>
                      </div>
                      
                      <div className="flex flex-col flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="text-xl font-bold text-white tracking-wide">
                            {currentTime.toLocaleTimeString('es-MX', { 
                              hour: '2-digit', 
                              minute: '2-digit',
                              hour12: true 
                            })}
                          </div>
                          <div className="text-lg font-semibold text-white/95">
                            {timeMessage.greeting}
                          </div>
                        </div>
                        <div className="text-sm text-white/90 font-medium leading-relaxed">
                          {timeMessage.message}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Today's Goal Section - Dynamic based on actual assignments */}
              {(() => {
                const today = new Date();
                const todayAssignment = getDayAssignment(today);
                const hasAnyAssignment = todayAssignment.hasRoutine || todayAssignment.hasDiet;

                if (!hasAnyAssignment) {
                  return (
                    <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-2xl p-4 text-white">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-500 rounded-xl flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-gray-300" />
                          </div>
                          <div>
                            <div className="font-bold text-sm">Hoy</div>
                            <div className="text-xs text-gray-300">No hay asignaciones</div>
                          </div>
                        </div>
                        <div className="bg-white bg-opacity-10 rounded-lg px-3 py-1">
                          <span className="text-xs font-medium text-gray-400">Descanso</span>
                        </div>
                      </div>
                    </div>
                  );
                }

                const primaryAssignment = todayAssignment.hasRoutine ? 'routine' : 'diet';
                const primaryData = todayAssignment.hasRoutine ? todayAssignment.routineData : todayAssignment.dietData;

                return (
                  <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-4 text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          todayAssignment.hasRoutine && todayAssignment.hasDiet 
                            ? 'bg-gradient-to-br from-purple-500 to-pink-500' 
                            : todayAssignment.hasRoutine 
                              ? 'bg-blue-500' 
                              : 'bg-emerald-500'
                        }`}>
                          {todayAssignment.hasRoutine && todayAssignment.hasDiet ? (
                            <Target className="w-5 h-5 text-white" />
                          ) : todayAssignment.hasRoutine ? (
                            <Dumbbell className="w-5 h-5 text-white" />
                          ) : (
                            <Apple className="w-5 h-5 text-white" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-sm">Hoy</div>
                          <div className="text-xs text-gray-300">
                            {todayAssignment.hasRoutine && todayAssignment.hasDiet 
                              ? 'Rutina + Dieta programada'
                              : todayAssignment.hasRoutine 
                                ? `${primaryData?.nombre || 'Rutina programada'}`
                                : `${primaryData?.dieta?.nombre || 'Plan nutricional'}`
                            }
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDayClick(todayAssignment)}
                        className="bg-white bg-opacity-20 rounded-lg px-3 py-1 hover:bg-opacity-30 transition-all duration-200"
                      >
                        <span className="text-xs font-medium">Comenzar</span>
                      </button>
                    </div>

                    {/* Indicadores adicionales si tiene ambas asignaciones */}
                    {todayAssignment.hasRoutine && todayAssignment.hasDiet && (
                      <div className="flex gap-2 mt-3 pt-3 border-t border-white/10">
                        <div className="flex items-center gap-1.5 text-xs">
                          <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                          <span className="text-gray-300">Rutina</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs">
                          <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
                          <span className="text-gray-300">Dieta</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Assignment Statistics Section */}
              {(() => {
                // Calcular estadísticas reales de las asignaciones activas
                const activeRoutineAssignment = rutinas.find((r: any) => r.rutina_asignada?.activa);
                const activeDietAssignment = dietas.find((d: any) => d.activa);

                if (!activeRoutineAssignment && !activeDietAssignment) {
                  return (
                    <div className="mt-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-4">
                      <div className="flex items-center justify-center gap-2 text-gray-500">
                        <Calendar className="w-5 h-5" />
                        <span className="text-sm font-medium">No hay asignaciones activas</span>
                      </div>
                    </div>
                  );
                }

                // Calcular días transcurridos y restantes con lógica simplificada y precisa
                const calculateProgress = (fechaInicio: string, fechaFin: string) => {
                  try {
                    // Parsear fechas de forma robusta
                    const inicioStr = fechaInicio.includes('T') ? fechaInicio.split('T')[0] : fechaInicio;
                    const finStr = fechaFin.includes('T') ? fechaFin.split('T')[0] : fechaFin;
                    
                    const inicio = new Date(inicioStr);
                    const fin = new Date(finStr);
                    
                    // Fecha actual normalizada
                    const hoy = new Date();
                    hoy.setHours(0, 0, 0, 0);
                    
                    // Calcular días totales de la asignación
                    const totalDias = Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                    
                    // Calcular días hechos - días desde el inicio hasta hoy (incluyendo hoy si estamos en rango)
                    let diasHechos = 0;
                    if (hoy >= inicio && hoy <= fin) {
                      // Estamos dentro del rango: contar desde inicio hasta hoy (incluyendo hoy)
                      diasHechos = Math.floor((hoy.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                    } else if (hoy > fin) {
                      // Ya pasó el rango: todos los días están hechos
                      diasHechos = totalDias;
                    }
                    // Si hoy < inicio, diasHechos = 0
                    
                    // Calcular días restantes desde hoy hasta el final
                    let diasRestantes = 0;
                    if (hoy <= fin) {
                      diasRestantes = Math.max(0, Math.floor((fin.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24)));
                    }
                    
                    // Calcular progreso basado en días transcurridos del total
                    const progreso = totalDias > 0 ? Math.min(100, Math.round((diasHechos / totalDias) * 100)) : 0;

                    console.log('Cálculo de progreso actualizado:', {
                      inicioStr, finStr, totalDias, diasHechos, diasRestantes, progreso,
                      fechaHoy: hoy.toISOString().split('T')[0]
                    });

                    return { totalDias, diasTranscurridos: diasHechos, diasRestantes, progreso };
                  } catch (error) {
                    console.error('Error calculando progreso:', error);
                    return { totalDias: 0, diasTranscurridos: 0, diasRestantes: 0, progreso: 0 };
                  }
                };

                const stats = [];

                if (activeRoutineAssignment) {
                  const routineProgress = calculateProgress(
                    activeRoutineAssignment.rutina_asignada.fechaInicio,
                    activeRoutineAssignment.rutina_asignada.fechaFin
                  );

                  // Calcular ejercicios reales usando datos auténticos de la base de datos
                  let totalEjercicios = 0;
                  if (Array.isArray(activeRoutineAssignment.ejercicios)) {
                    // Contar ejercicios únicos para evitar duplicados por días
                    const ejerciciosUnicos = new Set();
                    activeRoutineAssignment.ejercicios.forEach((ej: any) => {
                      const ejercicioId = ej.ejercicioId || ej.ejercicio?.id;
                      if (ejercicioId) {
                        ejerciciosUnicos.add(ejercicioId);
                      }
                    });
                    totalEjercicios = ejerciciosUnicos.size;
                  }

                  stats.push({
                    type: 'routine',
                    name: activeRoutineAssignment.nombre || 'Rutina de Fuerza y Tonificación',
                    progress: routineProgress,
                    icon: Dumbbell,
                    color: 'blue',
                    exercises: totalEjercicios
                  });
                }

                if (activeDietAssignment) {
                  const dietProgress = calculateProgress(
                    activeDietAssignment.fechaInicio,
                    activeDietAssignment.fechaFin
                  );

                  // Usar datos auténticos de la dieta desde la base de datos
                  let totalComidas = 0;
                  let caloriasDiarias = 0;
                  
                  if (activeDietAssignment.dieta?.comidas) {
                    try {
                      let comidas = [];
                      if (Array.isArray(activeDietAssignment.dieta.comidas)) {
                        comidas = activeDietAssignment.dieta.comidas;
                      } else {
                        comidas = JSON.parse(activeDietAssignment.dieta.comidas || '[]');
                      }
                      totalComidas = comidas.length;
                      caloriasDiarias = activeDietAssignment.dieta.objetivoCaloriasdiarias || 
                                       activeDietAssignment.dieta.caloriasObjetivo || 0;
                    } catch (error) {
                      console.error('Error parsing diet data:', error);
                    }
                  }

                  stats.push({
                    type: 'diet',
                    name: activeDietAssignment.dieta?.nombre || 'Plan Nutritivo Balanceado Actualizado',
                    progress: dietProgress,
                    icon: Apple,
                    color: 'emerald',
                    meals: totalComidas,
                    calories: caloriasDiarias
                  });
                }

                return (
                  <div className="mt-4 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                        <Activity className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-sm font-medium text-gray-900">Mis Asignaciones Activas</span>
                    </div>

                    <div className="space-y-4">
                      {stats.map((stat, index) => (
                        <div key={index} className="bg-white/70 rounded-xl p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                                stat.color === 'blue' ? 'bg-blue-500' : 'bg-emerald-500'
                              }`}>
                                <stat.icon className="w-3 h-3 text-white" />
                              </div>
                              <span className="text-xs font-medium text-gray-800 truncate">
                                {stat.name}
                              </span>
                            </div>
                            <span className="text-xs font-bold text-gray-600">
                              {stat.progress.progreso}%
                            </span>
                          </div>

                          {/* Barra de progreso */}
                          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-1000 ease-out ${
                                stat.color === 'blue' ? 'bg-blue-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${stat.progress.progreso}%` }}
                            />
                          </div>

                          {/* Estadísticas específicas */}
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="text-center">
                              <div className="font-semibold text-gray-800">
                                {stat.progress.diasTranscurridos}
                              </div>
                              <div className="text-gray-500">Días hechos</div>
                            </div>
                            <div className="text-center">
                              <div className="font-semibold text-gray-800">
                                {stat.progress.diasRestantes}
                              </div>
                              <div className="text-gray-500">Restantes</div>
                            </div>
                            <div className="text-center">
                              <div className="font-semibold text-gray-800">
                                {stat.type === 'routine' ? stat.exercises : stat.meals}
                              </div>
                              <div className="text-gray-500">
                                {stat.type === 'routine' ? 'Ejercicios' : 'Comidas'}
                              </div>
                            </div>
                          </div>

                          {/* Información adicional para dietas */}
                          {stat.type === 'diet' && stat.calories > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-200">
                              <div className="flex items-center justify-center gap-1 text-xs">
                                <Flame className="w-3 h-3 text-orange-500" />
                                <span className="text-gray-600">
                                  {stat.calories} kcal objetivo diario
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </section>

        {/* Calendar Section */}
        <section className="px-4">
          {renderMonthView()}
        </section>
      </main>

      {/* Modal de Vista Previa Completa */}
      <DayDetailModal
        open={showModal}
        onOpenChange={setShowModal}
        selectedDay={selectedDay}
      />

      <BottomNavigation currentPath="/user/assignments" />
    </div>
  );
}