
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

    if (viewMode === 'day') {
      days.push(getDayAssignment(currentDate));
    } else if (viewMode === 'week') {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      for (let i = 0; i < 7; i++) {
        const date = addDays(weekStart, i);
        days.push(getDayAssignment(date));
      }
    } else if (viewMode === 'month') {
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

    if (viewMode === 'day') {
      newDate = addDays(currentDate, direction === 'next' ? 1 : -1);
    } else if (viewMode === 'week') {
      newDate = direction === 'next' ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1);
    } else if (viewMode === 'month') {
      newDate = direction === 'next' ? addMonths(currentDate, 1) : subMonths(currentDate, 1);
    }

    // Verificar límites antes de cambiar la fecha
    if (direction === 'next') {
      // Para navegación hacia adelante, verificar que no exceda el límite máximo
      if (viewMode === 'month') {
        const endOfNewMonth = endOfMonth(newDate);
        if (endOfNewMonth <= maxDate) {
          setCurrentDate(newDate);
        }
      } else if (viewMode === 'week') {
        const endOfNewWeek = endOfWeek(newDate, { weekStartsOn: 1 });
        if (endOfNewWeek <= maxDate) {
          setCurrentDate(newDate);
        }
      } else {
        if (newDate <= maxDate) {
          setCurrentDate(newDate);
        }
      }
    } else {
      // Para navegación hacia atrás, verificar que no sea anterior a hoy
      if (viewMode === 'month') {
        const startOfNewMonth = startOfMonth(newDate);
        if (startOfNewMonth >= minDate) {
          setCurrentDate(newDate);
        }
      } else if (viewMode === 'week') {
        const startOfNewWeek = startOfWeek(newDate, { weekStartsOn: 1 });
        if (startOfNewWeek >= minDate) {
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
    return (
      <Card className="bg-white border-0 shadow-lg">
        <CardContent className="p-4">
          <div className="text-center mb-4">
            <h3 className="text-xl font-bold text-slate-800 mb-1">
              {format(day.date, "EEEE", { locale: es })}
            </h3>
            <p className="text-base text-slate-600">
              {format(day.date, "d 'de' MMMM", { locale: es })}
            </p>
          </div>

          <div className="space-y-3">
            {day.hasRoutine && (
              <Card className="border-blue-200 bg-blue-50 cursor-pointer hover:bg-blue-100 transition-colors" onClick={() => handleDayClick(day)}>
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Dumbbell className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-blue-800 text-sm">Rutina de Ejercicio</h4>
                      <p className="text-xs text-blue-600 truncate">{day.routineData?.nombre}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {day.hasDiet && (
              <Card className="border-green-200 bg-green-50 cursor-pointer hover:bg-green-100 transition-colors" onClick={() => handleDayClick(day)}>
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center flex-shrink-0">
                      <Apple className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-green-800 text-sm">Plan Nutricional</h4>
                      <p className="text-xs text-green-600 truncate">{day.dietData?.dieta?.nombre || 'Plan personalizado'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!day.hasRoutine && !day.hasDiet && (
              <div className="text-center py-8 text-slate-500">
                <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-base font-medium">Sin asignaciones</p>
                <p className="text-xs">No tienes rutinas o dietas programadas para hoy</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderWeekView = () => {
    return (
      <Card className="bg-white border-0 shadow-lg">
        <CardContent className="p-3">
          {/* Encabezados de días */}
          <div className="grid grid-cols-7 gap-1 mb-3">
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day, index) => (
              <div key={day} className={`text-center py-2 font-semibold text-xs ${
                index >= 5 ? 'text-orange-600' : 'text-slate-700'
              }`}>
                {day}
              </div>
            ))}
          </div>

          {/* Días de la semana */}
          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              const dayIsToday = isToday(day.date);
              const hasAssignments = day.hasRoutine || day.hasDiet;

              return (
                <div
                  key={index}
                  onClick={() => handleDayClick(day)}
                  className={`
                    min-h-[90px] p-2 rounded-lg border transition-all duration-200
                    ${dayIsToday ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50'}
                    ${hasAssignments ? 'cursor-pointer hover:shadow-md hover:border-blue-400' : 'cursor-default'}
                  `}
                >
                  <div className={`text-sm font-bold mb-1 ${dayIsToday ? 'text-blue-700' : 'text-slate-800'}`}>
                    {format(day.date, 'd')}
                  </div>

                  <div className="space-y-1">
                    {day.hasRoutine && (
                      <div className="flex items-center justify-center text-[10px] bg-blue-500 text-white px-1 py-0.5 rounded-full">
                        <Dumbbell className="w-2 h-2 mr-1" />
                        <span className="hidden xs:inline">Rutina</span>
                      </div>
                    )}
                    {day.hasDiet && (
                      <div className="flex items-center justify-center text-[10px] bg-green-500 text-white px-1 py-0.5 rounded-full">
                        <Apple className="w-2 h-2 mr-1" />
                        <span className="hidden xs:inline">Dieta</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderMonthView = () => {
    return (
      <Card className="bg-white border-0 shadow-lg">
        <CardContent className="p-3">
          {/* Encabezados de días */}
          <div className="grid grid-cols-7 gap-0.5 mb-2 bg-gradient-to-r from-slate-50 to-blue-50 rounded-lg p-2">
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
              <div key={day} className={`text-center py-1 font-semibold text-xs ${
                index >= 5 ? 'text-orange-600' : 'text-slate-700'
              }`}>
                {day}
              </div>
            ))}
          </div>

          {/* Grid del calendario */}
          <div className="grid grid-cols-7 gap-0.5">
            {calendarDays.map((day, index) => {
              const dayIsToday = isToday(day.date);
              const isCurrentMonth = isSameMonth(day.date, currentDate);
              const hasAssignments = day.hasRoutine || day.hasDiet;

              return (
                <div
                  key={index}
                  onClick={() => handleDayClick(day)}
                  className={`
                    aspect-square p-1 rounded-md border text-center relative transition-all duration-200 min-h-[40px] flex flex-col justify-between
                    ${dayIsToday ? 'bg-blue-100 border-blue-400 shadow-sm' : 
                      isCurrentMonth ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-100'}
                    ${hasAssignments ? 'cursor-pointer hover:shadow-md hover:border-blue-400' : 'cursor-default'}
                    ${!isCurrentMonth ? 'opacity-40' : ''}
                  `}
                >
                  <div className={`text-xs font-semibold ${
                    dayIsToday ? 'text-blue-700' : 
                    isCurrentMonth ? 'text-slate-800' : 'text-slate-500'
                  }`}>
                    {format(day.date, 'd')}
                  </div>

                  {/* Indicadores de asignaciones */}
                  <div className="flex justify-center gap-0.5 mt-auto">
                    {day.hasRoutine && (
                      <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                    )}
                    {day.hasDiet && (
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                    )}
                  </div>
                </div>
              );
            })}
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
          <div className="bg-gradient-to-br from-purple-600 via-indigo-700 to-blue-800 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl border border-white/10">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                  <CalendarDays className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">Mis Asignaciones</h1>
                  <p className="text-blue-100/90 text-sm">Calendario de rutinas y dietas</p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Dumbbell className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-lg font-bold">{activeRoutines}</div>
                  <div className="text-xs text-blue-100">Rutinas Activas</div>
                </div>

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Apple className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-lg font-bold">{activeDiets}</div>
                  <div className="text-xs text-blue-100">Dietas Activas</div>
                </div>
              </div>
            </div>

            {/* Elementos decorativos */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-2xl"></div>
          </div>
        </section>

        {/* Navigation Controls */}
        <section className="px-4 py-2">
          {/* Navigation Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigateCalendar('prev')}
                className="p-2 h-8"
                disabled={(() => {
                  const { minDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return startOfMonth(currentDate) <= minDate;
                  } else if (viewMode === 'week') {
                    return startOfWeek(currentDate, { weekStartsOn: 1 }) <= minDate;
                  } else {
                    return currentDate <= minDate;
                  }
                })()}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <h3 className="text-base font-bold text-slate-800 min-w-[180px] text-center px-2">
                {getViewTitle()}
              </h3>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigateCalendar('next')}
                className="p-2 h-8"
                disabled={(() => {
                  const { maxDate } = getNavigationLimits();
                  if (viewMode === 'month') {
                    return endOfMonth(currentDate) >= maxDate;
                  } else if (viewMode === 'week') {
                    return endOfWeek(currentDate, { weekStartsOn: 1 }) >= maxDate;
                  } else {
                    return currentDate >= maxDate;
                  }
                })()}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* View Mode Selector */}
          <div className="flex justify-center mb-3">
            <div className="flex gap-1 bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
              <Button
                variant={viewMode === 'day' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('day')}
                className="text-xs px-2 h-7"
              >
                <List className="w-3 h-3 mr-1" />
                Día
              </Button>
              <Button
                variant={viewMode === 'week' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('week')}
                className="text-xs px-2 h-7"
              >
                <Grid3X3 className="w-3 h-3 mr-1" />
                Semana
              </Button>
              <Button
                variant={viewMode === 'month' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('month')}
                className="text-xs px-2 h-7"
              >
                <CalendarIcon className="w-3 h-3 mr-1" />
                Mes
              </Button>
            </div>
          </div>
        </section>

        {/* Calendar Views */}
        <section className="px-4">
          {viewMode === 'day' && renderDayView()}
          {viewMode === 'week' && renderWeekView()}
          {viewMode === 'month' && renderMonthView()}
        </section>

        {/* Assignment Period Info */}
        <section className="px-4 py-2">
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-semibold text-blue-800">Período de Visualización</h4>
              </div>
              <p className="text-xs text-blue-700">
                {(() => {
                  const { maxDate } = getNavigationLimits();
                  const today = new Date();
                  const daysDiff = Math.ceil((maxDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  return `Mostrando hasta ${format(maxDate, "d 'de' MMMM, yyyy", { locale: es })} (${daysDiff} días desde hoy)`;
                })()}
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Legend */}
        <section className="px-4 py-3">
          <Card className="bg-white border-0 shadow-lg">
            <CardContent className="p-3">
              <h4 className="text-xs font-semibold text-slate-800 mb-2">Leyenda</h4>
              <div className="flex items-center justify-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                    <Dumbbell className="w-3 h-3 text-white"/>
                  </div>
                  <span className="text-xs text-slate-600">Rutina de ejercicio</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                   <Apple className="w-3 h-3 text-white"/>
                  </div>
                  <span className="text-xs text-slate-600">Plan nutricional</span>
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
