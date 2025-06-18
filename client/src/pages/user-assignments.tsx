
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, format, addDays, startOfDay } from "date-fns";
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
  Flame
} from "lucide-react";

interface DayAssignment {
  date: Date;
  hasRoutine: boolean;
  hasDiet: boolean;
  routineData?: any;
  dietData?: any;
}

export default function UserAssignments() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    return startOfDay(addDays(today, mondayOffset));
  });
  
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

  // Generar calendario de 30 días
  const generateCalendarDays = (): DayAssignment[] => {
    const days: DayAssignment[] = [];
    const today = new Date();
    
    for (let i = 0; i < 30; i++) {
      const currentDate = addDays(today, i);
      const dayAssignment: DayAssignment = {
        date: currentDate,
        hasRoutine: false,
        hasDiet: false,
        routineData: null,
        dietData: null
      };

      // Verificar si hay rutinas asignadas para este día
      rutinas.forEach((rutina: any) => {
        if (rutina.rutina_asignada && rutina.rutina_asignada.activa) {
          const fechaInicio = new Date(rutina.rutina_asignada.fechaInicio);
          const fechaFin = new Date(rutina.rutina_asignada.fechaFin);
          
          if (currentDate >= fechaInicio && currentDate <= fechaFin) {
            dayAssignment.hasRoutine = true;
            dayAssignment.routineData = rutina;
          }
        }
      });

      // Verificar si hay dietas asignadas para este día
      dietas.forEach((dieta: any) => {
        if (dieta.activa) {
          const fechaInicio = new Date(dieta.fechaInicio);
          const fechaFin = new Date(dieta.fechaFin);
          
          if (currentDate >= fechaInicio && currentDate <= fechaFin) {
            dayAssignment.hasDiet = true;
            dayAssignment.dietData = dieta;
          }
        }
      });

      days.push(dayAssignment);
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

  const navigateWeek = (direction: 'prev' | 'next') => {
    const offset = direction === 'next' ? 7 : -7;
    setCurrentWeekStart(addDays(currentWeekStart, offset));
  };

  const getActiveAssignmentsCount = () => {
    const activeRoutines = rutinas.filter((r: any) => r.rutina_asignada?.activa).length;
    const activeDiets = dietas.filter((d: any) => d.activa).length;
    return { routines: activeRoutines, diets: activeDiets };
  };

  const { routines: activeRoutines, diets: activeDiets } = getActiveAssignmentsCount();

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
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-800">Calendario (30 días)</h3>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigateWeek('prev')}
                className="p-2"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigateWeek('next')}
                className="p-2"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </section>

        {/* Calendar Grid */}
        <section className="px-4">
          <Card className="bg-white border-0 shadow-lg">
            <CardContent className="p-4">
              <div className="grid grid-cols-7 gap-1 mb-4">
                {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((day) => (
                  <div key={day} className="text-center text-xs font-medium text-slate-600 py-2">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarDays.slice(0, 28).map((day, index) => {
                  const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                  const hasAssignments = day.hasRoutine || day.hasDiet;
                  
                  return (
                    <div
                      key={index}
                      onClick={() => handleDayClick(day)}
                      className={`
                        aspect-square p-1 rounded-lg border text-center relative
                        ${isToday ? 'bg-blue-100 border-blue-300' : 'bg-slate-50 border-slate-200'}
                        ${hasAssignments ? 'cursor-pointer hover:bg-blue-50 hover:border-blue-400' : 'cursor-default'}
                        transition-all duration-200
                      `}
                    >
                      <div className="text-xs font-medium text-slate-700 mb-1">
                        {format(day.date, 'd')}
                      </div>
                      
                      {/* Iconos de asignaciones */}
                      <div className="flex justify-center gap-1">
                        {day.hasRoutine && (
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-[8px]">🏋️</span>
                          </div>
                        )}
                        {day.hasDiet && (
                          <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-[8px]">🍽️</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Remaining days (29-30) */}
              <div className="grid grid-cols-7 gap-1 mt-1">
                {calendarDays.slice(28, 30).map((day, index) => {
                  const isToday = format(day.date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                  const hasAssignments = day.hasRoutine || day.hasDiet;
                  
                  return (
                    <div
                      key={index + 28}
                      onClick={() => handleDayClick(day)}
                      className={`
                        aspect-square p-1 rounded-lg border text-center relative
                        ${isToday ? 'bg-blue-100 border-blue-300' : 'bg-slate-50 border-slate-200'}
                        ${hasAssignments ? 'cursor-pointer hover:bg-blue-50 hover:border-blue-400' : 'cursor-default'}
                        transition-all duration-200
                      `}
                    >
                      <div className="text-xs font-medium text-slate-700 mb-1">
                        {format(day.date, 'd')}
                      </div>
                      
                      <div className="flex justify-center gap-1">
                        {day.hasRoutine && (
                          <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-[8px]">🏋️</span>
                          </div>
                        )}
                        {day.hasDiet && (
                          <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                            <span className="text-[8px]">🍽️</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Legend */}
        <section className="px-4 py-4">
          <Card className="bg-white border-0 shadow-lg">
            <CardContent className="p-4">
              <h4 className="text-sm font-semibold text-slate-800 mb-3">Leyenda</h4>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-xs">🏋️</span>
                  </div>
                  <span className="text-sm text-slate-600">Rutina de ejercicio</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-xs">🍽️</span>
                  </div>
                  <span className="text-sm text-slate-600">Plan nutricional</span>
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
