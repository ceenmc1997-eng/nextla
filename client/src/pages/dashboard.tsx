import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow, format, addDays, differenceInDays, startOfDay } from "date-fns";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Trophy, 
  Target, 
  Calendar, 
  TrendingUp, 
  TrendingDown,
  Clock,
  Heart,
  Award,
  CheckCircle2,
  Zap,
  Star,
  Dumbbell,
  Apple,
  Activity,
  BarChart3,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Minus,
  CalendarDays,
  Upload,
  Eye,
  FileText,
  Play,
  ChevronLeft,
  ChevronDown,
  Plus,
  Camera
} from "lucide-react";
import { es } from "date-fns/locale";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("inicio");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date());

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
  const { data: progreso = [] } = useQuery({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 30000
  });

  const { data: dietas = [] } = useQuery({
    queryKey: [`/api/dietas/usuario/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 10000
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: [`/api/rutinas/usuario/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 10000
  });

  // Calcular métricas del usuario
  const getMetricas = () => {
    const today = new Date();
    const ultimoProgreso = Array.isArray(progreso) && progreso.length > 0 ? progreso[progreso.length - 1] : null;

    // Calcular cambio de peso
    let cambiopeso = 0;
    let tendenciaPeso = 'mantenimiento';
    if (Array.isArray(progreso) && progreso.length >= 2) {
      const progresoOrdenado = [...progreso].sort((a: any, b: any) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
      const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
      const pesoAnterior = parseFloat(progresoOrdenado[progresoOrdenado.length - 2].peso);
      cambiopeso = pesoActual - pesoAnterior;
      if (Math.abs(cambiopeso) > 0.1) {
        tendenciaPeso = cambiopeso > 0 ? 'aumento' : 'disminucion';
      }
    }

    // Dietas activas
    const dietasActivas = Array.isArray(dietas) ? dietas.filter((d: any) => d.activa === true) : [];

    // Rutinas activas  
    const rutinasActivas = Array.isArray(rutinas) ? rutinas.filter((r: any) => r.activa === true) : [];

    // Verificar si necesita enviar progreso (cada 7 o 15 días)
    const diasSinProgreso = ultimoProgreso ? differenceInDays(today, new Date(ultimoProgreso.fecha)) : 999;
    const necesitaProgreso = diasSinProgreso >= 7;

    return {
      pesoActual: ultimoProgreso?.peso ? parseFloat(ultimoProgreso.peso) : null,
      cambiopeso,
      tendenciaPeso,
      dietasActivas,
      rutinasActivas,
      registrosProgreso: Array.isArray(progreso) ? progreso.length : 0,
      ultimaActividad: ultimoProgreso?.fecha ? new Date(ultimoProgreso.fecha) : null,
      diasSinProgreso,
      necesitaProgreso
    };
  };

  const metricas = getMetricas();

  // Funciones auxiliares para el calendario
  const generateCalendarDays = () => {
    const year = selectedMonth.getFullYear();
    const month = selectedMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const currentDate = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return days;
  };

  // Obtener eventos para un día específico
  const getEventsForDay = (date: Date) => {
    const events = [];
    const dateStr = format(date, 'yyyy-MM-dd');
    
    // Verificar rutinas asignadas
    metricas.rutinasActivas.forEach((rutina: any) => {
      const startDate = new Date(rutina.rutina_asignada?.fechaInicioAsignacion);
      const endDate = new Date(rutina.rutina_asignada?.fechaFinAsignacion);
      if (date >= startDate && date <= endDate) {
        events.push({
          type: 'rutina',
          color: 'bg-blue-500',
          title: rutina.nombre,
          data: rutina
        });
      }
    });
    
    // Verificar dietas asignadas
    metricas.dietasActivas.forEach((dieta: any) => {
      const startDate = new Date(dieta.fechaInicioAsignacion);
      const endDate = new Date(dieta.fechaFinAsignacion);
      if (date >= startDate && date <= endDate) {
        events.push({
          type: 'dieta',
          color: 'bg-green-500',
          title: dieta.dieta?.nombre || 'Plan Nutricional',
          data: dieta
        });
      }
    });
    
    // Verificar si necesita enviar progreso
    if (metricas.necesitaProgreso && format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')) {
      events.push({
        type: 'progreso',
        color: 'bg-yellow-500',
        title: 'Enviar Progreso',
        data: null
      });
    }
    
    return events;
  };

  // Obtener saludo según la hora
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };





  // Componente para mostrar eventos del día seleccionado
  const DayEventsModal = ({ date, onClose }: { date: Date; onClose: () => void }) => {
    const events = getEventsForDay(date);
    
    return (
      <Dialog open={true} onOpenChange={() => onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {format(date, 'EEEE, d MMMM yyyy', { locale: es })}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {events.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No hay actividades programadas</p>
            ) : (
              events.map((event, index) => (
                <Card key={index} className="border-l-4" style={{ borderLeftColor: event.color.replace('bg-', '#') }}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{event.title}</h4>
                        <p className="text-sm text-gray-500 capitalize">{event.type}</p>
                      </div>
                      {event.type !== 'progreso' && (
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Detalle
                        </Button>
                      )}
                      {event.type === 'progreso' && (
                        <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white">
                          <Upload className="w-4 h-4 mr-2" />
                          Enviar
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Sistema de pestañas principal */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Barra de navegación de pestañas */}
          <div className="sticky top-16 z-10 bg-white border-b border-gray-200 px-4">
            <TabsList className="grid w-full grid-cols-5 h-12">
              <TabsTrigger value="inicio" className="text-xs">
                <div className="flex flex-col items-center gap-1">
                  <Trophy className="w-4 h-4" />
                  <span>Inicio</span>
                </div>
              </TabsTrigger>
              <TabsTrigger value="calendario" className="text-xs">
                <div className="flex flex-col items-center gap-1">
                  <CalendarDays className="w-4 h-4" />
                  <span>Agenda</span>
                </div>
              </TabsTrigger>
              <TabsTrigger value="rutinas" className="text-xs">
                <div className="flex flex-col items-center gap-1">
                  <Dumbbell className="w-4 h-4" />
                  <span>Rutinas</span>
                </div>
              </TabsTrigger>
              <TabsTrigger value="dietas" className="text-xs">
                <div className="flex flex-col items-center gap-1">
                  <Apple className="w-4 h-4" />
                  <span>Dietas</span>
                </div>
              </TabsTrigger>
              <TabsTrigger value="progreso" className="text-xs">
                <div className="flex flex-col items-center gap-1">
                  <BarChart3 className="w-4 h-4" />
                  <span>Progreso</span>
                </div>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* 1. SECCIÓN INICIO */}
          <TabsContent value="inicio" className="mt-0">
            <section className="px-4 py-6">
              {/* Bienvenida personalizada */}
              <div className="bg-gradient-to-br from-indigo-600 via-purple-700 to-blue-800 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl border border-white/10 mb-6">
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1 space-y-2 pr-4">
                      <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent leading-tight">
                        {getGreeting()}, {user.nombre.split(' ')[0]}! 
                      </h1>
                      <p className="text-blue-100/90 text-sm font-medium leading-relaxed max-w-xs">
                        Bienvenido a tu panel personal de fitness
                      </p>
                    </div>
                    <Avatar className="w-16 h-16 border-2 border-white/30">
                      <AvatarFallback className="bg-white/20 text-white font-bold text-xl">
                        {user.nombre?.charAt(0)?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </div>

                  {/* Resumen rápido */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-green-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                        <Apple className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-xl font-bold leading-tight mb-2">{metricas.dietasActivas.length}</div>
                      <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Planes Nutricionales</div>
                    </div>

                    <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                        <Dumbbell className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-xl font-bold leading-tight mb-2">{metricas.rutinasActivas.length}</div>
                      <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Rutinas Activas</div>
                    </div>

                    <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-violet-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                        <BarChart3 className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-xl font-bold leading-tight mb-2">{metricas.registrosProgreso}</div>
                      <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Registros</div>
                    </div>
                  </div>
                </div>

                {/* Elementos decorativos */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl"></div>
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-2xl"></div>
              </div>

              {/* Próximas actividades */}
              <div className="space-y-4 mb-6">
                <h3 className="text-lg font-bold text-gray-900">Próximas Actividades</h3>
                
                {/* Próxima rutina */}
                {metricas.rutinasActivas.length > 0 && (
                  <Card className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Dumbbell className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{metricas.rutinasActivas[0].nombre}</h4>
                            <p className="text-sm text-gray-500">Rutina de entrenamiento</p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setActiveTab("rutinas")}>
                          <Eye className="w-4 h-4 mr-2" />
                          Ver
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Próxima dieta */}
                {metricas.dietasActivas.length > 0 && (
                  <Card className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                            <Apple className="w-5 h-5 text-green-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">{metricas.dietasActivas[0].dieta?.nombre || 'Plan Nutricional'}</h4>
                            <p className="text-sm text-gray-500">Plan nutricional</p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => setActiveTab("dietas")}>
                          <Eye className="w-4 h-4 mr-2" />
                          Ver
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Progreso actual y botón de envío */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-900">Mi Progreso</h3>
                
                {metricas.ultimaActividad && (
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium text-gray-900">Última actualización</h4>
                        <span className="text-sm text-gray-500">
                          {formatDistanceToNow(metricas.ultimaActividad, { addSuffix: true, locale: es })}
                        </span>
                      </div>
                      {metricas.pesoActual && (
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-xl font-bold text-gray-900">{metricas.pesoActual}kg</div>
                            <div className="text-xs text-gray-500">Peso actual</div>
                          </div>
                          {metricas.cambiopeso !== 0 && (
                            <div className="flex items-center gap-1">
                              {metricas.tendenciaPeso === 'aumento' && <ArrowUp className="w-4 h-4 text-orange-500" />}
                              {metricas.tendenciaPeso === 'disminucion' && <ArrowDown className="w-4 h-4 text-green-500" />}
                              <span className={`text-sm font-medium ${
                                metricas.cambiopeso < 0 ? "text-green-600" : "text-orange-600"
                              }`}>
                                {metricas.cambiopeso > 0 ? "+" : ""}{metricas.cambiopeso.toFixed(1)}kg
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Botón enviar progreso */}
                {metricas.necesitaProgreso && (
                  <Card className="border-2 border-yellow-200 bg-yellow-50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                            <Upload className="w-5 h-5 text-yellow-600" />
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900">Enviar nuevo progreso</h4>
                            <p className="text-sm text-gray-500">Han pasado {metricas.diasSinProgreso} días desde tu última actualización</p>
                          </div>
                        </div>
                        <Button className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => setActiveTab("progreso")}>
                          <Upload className="w-4 h-4 mr-2" />
                          Enviar
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Gráfica pequeña de progreso */}
                {Array.isArray(progreso) && progreso.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Evolución de Peso</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {(() => {
                        const ultimosRegistros = progreso.slice(-5);
                        const labels = ultimosRegistros.map((p: any) => {
                          const fecha = new Date(p.fecha);
                          return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                        });
                        const pesoData = ultimosRegistros.map((p: any) => parseFloat(p.peso));

                        const chartData = {
                          labels,
                          datasets: [{
                            label: 'Peso (kg)',
                            data: pesoData,
                            borderColor: '#3B82F6',
                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                            borderWidth: 2,
                            pointBackgroundColor: '#3B82F6',
                            pointBorderColor: '#FFFFFF',
                            pointBorderWidth: 2,
                            pointRadius: 4,
                            tension: 0.4,
                            fill: true
                          }]
                        };

                        const chartOptions = {
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { display: false },
                            tooltip: {
                              backgroundColor: '#1F2937',
                              titleColor: '#F9FAFB',
                              bodyColor: '#F9FAFB',
                              borderColor: '#3B82F6',
                              borderWidth: 1,
                              cornerRadius: 8,
                              padding: 8
                            }
                          },
                          scales: {
                            x: {
                              display: true,
                              grid: { display: false },
                              ticks: { color: '#64748B', font: { size: 10 } }
                            },
                            y: {
                              display: true,
                              grid: { color: '#E2E8F0' },
                              ticks: { color: '#64748B', font: { size: 10 } }
                            }
                          }
                        };

                        return (
                          <div className="h-32">
                            <Line data={chartData} options={chartOptions} />
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>
          </TabsContent>

          {/* 2. SECCIÓN CALENDARIO */}
          <TabsContent value="calendario" className="mt-0">
            <section className="px-4 py-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Agenda de 30 días</h2>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setSelectedMonth(addDays(selectedMonth, -30))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm font-medium">
                    {format(selectedMonth, 'MMMM yyyy', { locale: es })}
                  </span>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setSelectedMonth(addDays(selectedMonth, 30))}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Leyenda de colores */}
              <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-sm text-gray-600">🟦 Rutinas</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-gray-600">🟩 Dietas</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-sm text-gray-600">🟨 Progreso</span>
                </div>
              </div>

              {/* Vista mensual tipo Google Calendar */}
              <Card className="overflow-hidden">
                <CardContent className="p-0">
                  {/* Cabecera de días de la semana */}
                  <div className="grid grid-cols-7 border-b">
                    {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map((day) => (
                      <div key={day} className="p-2 text-center text-sm font-medium text-gray-500 bg-gray-50">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Días del calendario */}
                  <div className="grid grid-cols-7">
                    {generateCalendarDays().map((date, index) => {
                      const isCurrentMonth = date.getMonth() === selectedMonth.getMonth();
                      const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                      const events = getEventsForDay(date);

                      return (
                        <div
                          key={index}
                          className={`min-h-[80px] border-r border-b p-1 cursor-pointer hover:bg-gray-50 ${
                            !isCurrentMonth ? 'bg-gray-100 text-gray-400' : ''
                          } ${isToday ? 'bg-blue-50 border-blue-200' : ''}`}
                          onClick={() => setSelectedDay(date)}
                        >
                          <div className={`text-sm font-medium mb-1 ${
                            isToday ? 'text-blue-600' : 'text-gray-900'
                          }`}>
                            {date.getDate()}
                          </div>
                          
                          {/* Eventos del día */}
                          <div className="space-y-1">
                            {events.slice(0, 2).map((event, eventIndex) => (
                              <div
                                key={eventIndex}
                                className={`text-xs px-1 py-0.5 rounded text-white truncate ${event.color}`}
                              >
                                {event.title}
                              </div>
                            ))}
                            {events.length > 2 && (
                              <div className="text-xs text-gray-500">
                                +{events.length - 2} más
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
          </TabsContent>

          {/* 3. SECCIÓN RUTINAS */}
          <TabsContent value="rutinas" className="mt-0">
            <section className="px-4 py-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Mis Rutinas</h2>
                <Badge variant="secondary">{metricas.rutinasActivas.length} activas</Badge>
              </div>

              {metricas.rutinasActivas.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Dumbbell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No tienes rutinas asignadas</h3>
                    <p className="text-gray-500">Tu entrenador te asignará rutinas personalizadas pronto.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {metricas.rutinasActivas.map((rutina: any) => (
                    <Card key={rutina.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                              <Dumbbell className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900 text-lg mb-1">{rutina.nombre}</h3>
                              <p className="text-gray-600 text-sm mb-2">{rutina.descripcion}</p>
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span>📅 {rutina.rutina_asignada?.duracionDias || 30} días</span>
                                <span>💪 {rutina.ejercicios?.length || 0} ejercicios</span>
                              </div>
                            </div>
                          </div>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm">
                                <Eye className="w-4 h-4 mr-2" />
                                Ver Detalle
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>{rutina.nombre}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <h4 className="font-medium mb-2">Descripción</h4>
                                  <p className="text-sm text-gray-600">{rutina.descripcion}</p>
                                </div>
                                
                                <div>
                                  <h4 className="font-medium mb-2">Ejercicios</h4>
                                  <div className="space-y-2">
                                    {rutina.ejercicios?.map((ejercicio: any, index: number) => (
                                      <div key={index} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                                        <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                                          <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                                        </div>
                                        <div className="flex-1">
                                          <p className="font-medium text-sm">{ejercicio.ejercicio?.nombre}</p>
                                          <p className="text-xs text-gray-500">
                                            {ejercicio.series} series × {ejercicio.repeticiones} reps
                                          </p>
                                        </div>
                                        {ejercicio.ejercicio?.archivoMultimedia && (
                                          <Button size="sm" variant="ghost">
                                            <Play className="w-3 h-3" />
                                          </Button>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <Button className="w-full" variant="outline">
                                  <CheckCircle2 className="w-4 h-4 mr-2" />
                                  Marcar como Completada
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>

                        {/* Progreso de la rutina */}
                        {rutina.rutina_asignada && (
                          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                            <div className="flex items-center justify-between text-sm mb-2">
                              <span className="text-blue-700 font-medium">Progreso</span>
                              <span className="text-blue-600">
                                {(() => {
                                  const startDate = new Date(rutina.rutina_asignada.fechaInicioAsignacion);
                                  const endDate = new Date(rutina.rutina_asignada.fechaFinAsignacion);
                                  const today = new Date();
                                  const totalDays = differenceInDays(endDate, startDate);
                                  const daysPassed = Math.max(0, differenceInDays(today, startDate));
                                  const progress = Math.min(100, (daysPassed / totalDays) * 100);
                                  return `${Math.round(progress)}%`;
                                })()}
                              </span>
                            </div>
                            <Progress 
                              value={(() => {
                                const startDate = new Date(rutina.rutina_asignada.fechaInicioAsignacion);
                                const endDate = new Date(rutina.rutina_asignada.fechaFinAsignacion);
                                const today = new Date();
                                const totalDays = differenceInDays(endDate, startDate);
                                const daysPassed = Math.max(0, differenceInDays(today, startDate));
                                return Math.min(100, (daysPassed / totalDays) * 100);
                              })()} 
                              className="h-2"
                            />
                            <div className="flex justify-between text-xs text-blue-600 mt-1">
                              <span>Inicio: {format(new Date(rutina.rutina_asignada.fechaInicioAsignacion), 'dd/MM/yyyy')}</span>
                              <span>Fin: {format(new Date(rutina.rutina_asignada.fechaFinAsignacion), 'dd/MM/yyyy')}</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>

          {/* 4. SECCIÓN DIETAS */}
          <TabsContent value="dietas" className="mt-0">
            <section className="px-4 py-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Mis Planes Nutricionales</h2>
                <Badge variant="secondary">{metricas.dietasActivas.length} activos</Badge>
              </div>

              {metricas.dietasActivas.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Apple className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No tienes planes nutricionales asignados</h3>
                    <p className="text-gray-500">Tu entrenador te asignará planes personalizados pronto.</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {metricas.dietasActivas.map((dieta: any) => (
                    <Card key={dieta.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                              <Apple className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900 text-lg mb-1">
                                {dieta.dieta?.nombre || 'Plan Nutricional'}
                              </h3>
                              <p className="text-gray-600 text-sm mb-2">
                                {dieta.dieta?.descripcion || 'Plan personalizado'}
                              </p>
                              <div className="flex items-center gap-4 text-sm text-gray-500">
                                <span>📅 {dieta.duracionDias || 30} días</span>
                                <span>🍽️ {dieta.dieta?.comidas?.length || 0} comidas configuradas</span>
                                <span>⚡ {dieta.dieta?.calorias_objetivo || 0} kcal/día</span>
                              </div>
                            </div>
                          </div>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button size="sm">
                                <Eye className="w-4 h-4 mr-2" />
                                Ver Plan
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>{dieta.dieta?.nombre || 'Plan Nutricional'}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <h4 className="font-medium mb-2">Información del Plan</h4>
                                  <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div className="text-center p-3 bg-green-50 rounded">
                                      <div className="font-bold text-green-700">{dieta.dieta?.calorias_objetivo || 0}</div>
                                      <div className="text-green-600">Calorías/día</div>
                                    </div>
                                    <div className="text-center p-3 bg-blue-50 rounded">
                                      <div className="font-bold text-blue-700">{dieta.dieta?.proteinas_objetivo || 0}g</div>
                                      <div className="text-blue-600">Proteínas</div>
                                    </div>
                                  </div>
                                </div>
                                
                                <div>
                                  <h4 className="font-medium mb-2">Comidas del Día</h4>
                                  <div className="space-y-2">
                                    {dieta.dieta?.comidas?.map((comida: any, index: number) => (
                                      <div key={index} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                                        <div className="w-8 h-8 bg-green-100 rounded flex items-center justify-center">
                                          <span className="text-xs font-medium text-green-600">{index + 1}</span>
                                        </div>
                                        <div className="flex-1">
                                          <p className="font-medium text-sm">{comida.nombre}</p>
                                          <p className="text-xs text-gray-500">
                                            {comida.calorias} kcal
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <Button className="w-full" variant="outline">
                                  <CheckCircle2 className="w-4 h-4 mr-2" />
                                  Marcar Día como Completado
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>

                        {/* Progreso de la dieta */}
                        {dieta.fechaInicioAsignacion && dieta.fechaFinAsignacion && (
                          <div className="mt-4 p-3 bg-green-50 rounded-lg">
                            <div className="flex items-center justify-between text-sm mb-2">
                              <span className="text-green-700 font-medium">Progreso</span>
                              <span className="text-green-600">
                                {(() => {
                                  const startDate = new Date(dieta.fechaInicioAsignacion);
                                  const endDate = new Date(dieta.fechaFinAsignacion);
                                  const today = new Date();
                                  const totalDays = differenceInDays(endDate, startDate);
                                  const daysPassed = Math.max(0, differenceInDays(today, startDate));
                                  const progress = Math.min(100, (daysPassed / totalDays) * 100);
                                  return `${Math.round(progress)}%`;
                                })()}
                              </span>
                            </div>
                            <Progress 
                              value={(() => {
                                const startDate = new Date(dieta.fechaInicioAsignacion);
                                const endDate = new Date(dieta.fechaFinAsignacion);
                                const today = new Date();
                                const totalDays = differenceInDays(endDate, startDate);
                                const daysPassed = Math.max(0, differenceInDays(today, startDate));
                                return Math.min(100, (daysPassed / totalDays) * 100);
                              })()} 
                              className="h-2"
                            />
                            <div className="flex justify-between text-xs text-green-600 mt-1">
                              <span>Inicio: {format(new Date(dieta.fechaInicioAsignacion), 'dd/MM/yyyy')}</span>
                              <span>Fin: {format(new Date(dieta.fechaFinAsignacion), 'dd/MM/yyyy')}</span>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>

          {/* 5. SECCIÓN PROGRESO */}
          <TabsContent value="progreso" className="mt-0">
            <section className="px-4 py-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">Mi Progreso</h2>
                <Badge variant="secondary">{metricas.registrosProgreso} registros</Badge>
              </div>

              {/* Validación de envío de progreso */}
              <Card className="mb-6">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <Upload className="w-5 h-5 text-yellow-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">Nuevo Registro de Progreso</h3>
                      <p className="text-sm text-gray-600">
                        {metricas.necesitaProgreso 
                          ? `Han pasado ${metricas.diasSinProgreso} días desde tu última actualización`
                          : `Último registro hace ${metricas.diasSinProgreso} días`
                        }
                      </p>
                    </div>
                  </div>

                  {/* Formulario de progreso simplificado */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Peso (kg)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="75.5"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          % Grasa Corporal
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="15.2"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notas (opcional)
                      </label>
                      <textarea
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Describe cómo te sientes, cambios que has notado, etc..."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Fotos de Progreso (opcional)
                      </label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                        <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">Toca para agregar fotos</p>
                      </div>
                    </div>

                    <Button className="w-full bg-yellow-500 hover:bg-yellow-600 text-white">
                      <Upload className="w-4 h-4 mr-2" />
                      Enviar Progreso
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Historial de progreso */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-900">Historial</h3>
                
                {Array.isArray(progreso) && progreso.length > 0 ? (
                  progreso.slice(0, 5).map((registro: any, index: number) => (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <BarChart3 className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <h4 className="font-medium text-gray-900">
                                {format(new Date(registro.fecha), 'dd/MM/yyyy')}
                              </h4>
                              <p className="text-sm text-gray-500">
                                {formatDistanceToNow(new Date(registro.fecha), { addSuffix: true, locale: es })}
                              </p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-lg font-bold text-gray-900">{registro.peso}kg</div>
                            <div className="text-xs text-gray-500">Peso</div>
                          </div>
                          {registro.porcentajeGrasa && (
                            <div>
                              <div className="text-lg font-bold text-gray-900">{registro.porcentajeGrasa}%</div>
                              <div className="text-xs text-gray-500">Grasa</div>
                            </div>
                          )}
                          {registro.masa_muscular && (
                            <div>
                              <div className="text-lg font-bold text-gray-900">{registro.masa_muscular}kg</div>
                              <div className="text-xs text-gray-500">Músculo</div>
                            </div>
                          )}
                        </div>
                        
                        {registro.notas && (
                          <div className="mt-3 p-2 bg-gray-50 rounded text-sm text-gray-600">
                            {registro.notas}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card className="text-center py-8">
                    <CardContent>
                      <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Sin registros de progreso</h3>
                      <p className="text-gray-500">Envía tu primer registro para comenzar a trackear tu progreso.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </section>
          </TabsContent>
        </Tabs>

        {/* Modal para eventos del día */}
        {selectedDay && (
          <DayEventsModal 
            date={selectedDay} 
            onClose={() => setSelectedDay(null)} 
          />
        )}

        {/* Objetivos de la Semana */}
        {objetivosSemanales.length > 0 && (
          <section className="px-4 py-4">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4 flex-shrink-0 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 leading-tight">Objetivos de la Semana</h3>
            </div>
            <div className="space-y-4">
              {objetivosSemanales.map((objetivo, index) => {
                const Icon = objetivo.icon;
                const progress = Math.min((objetivo.current / objetivo.target) * 100, 100);
                const isCompleted = objetivo.current >= objetivo.target;

                return (
                  <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm hover:bg-white/90 transform hover:-translate-y-1">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-4 flex-1 min-w-0">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0 border border-white/20 ${
                            objetivo.color === 'bg-blue-500' ? 'bg-gradient-to-br from-blue-500 to-blue-700' :
                            objetivo.color === 'bg-green-500' ? 'bg-gradient-to-br from-green-500 to-green-700' :
                            objetivo.color === 'bg-purple-500' ? 'bg-gradient-to-br from-purple-500 to-purple-700' :
                            objetivo.color === 'bg-orange-500' ? 'bg-gradient-to-br from-orange-500 to-orange-700' :
                            'bg-gradient-to-br from-blue-500 to-blue-700'
                          }`}>
                            <Icon className="w-7 h-7 text-white drop-shadow-sm" />
                          </div>
                          <div className="flex-1 min-w-0 py-1">
                            <h4 className="font-bold text-slate-900 text-lg leading-tight mb-2">{objetivo.title}</h4>
                            <p className="text-sm text-slate-600 font-medium leading-relaxed">
                              {objetivo.current} de {objetivo.target}
                            </p>
                          </div>
                        </div>
                        {isCompleted && (
                          <Badge className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-3 py-2 shadow-md flex-shrink-0 ml-2">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            <span className="text-xs font-medium">Completado</span>
                          </Badge>
                        )}
                      </div>
                      <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden mb-2 shadow-inner">
                        <div 
                          className={`h-full rounded-full transition-all duration-700 ease-out shadow-sm ${
                            objetivo.color === 'bg-blue-500' ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                            objetivo.color === 'bg-green-500' ? 'bg-gradient-to-r from-green-500 to-green-600' :
                            objetivo.color === 'bg-purple-500' ? 'bg-gradient-to-r from-purple-500 to-purple-600' :
                            objetivo.color === 'bg-orange-500' ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
                            'bg-gradient-to-r from-blue-500 to-blue-600'
                          }`}
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-slate-500">{progress.toFixed(0)}% completado</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Acciones Rápidas */}
        <section className="px-4 py-4">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-xl flex items-center justify-center mr-4 flex-shrink-0 shadow-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 leading-tight">Acciones Rápidas</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button 
              onClick={() => setLocation("/user/progress")}
              className="h-20 bg-gradient-to-br from-purple-600 via-indigo-600 to-blue-700 text-white rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 border-0 transform hover:scale-105 transition-all duration-300 relative overflow-hidden p-3"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <BarChart3 className="w-6 h-6 relative z-10" />
              <span className="text-sm font-bold relative z-10 leading-tight text-center">Mi Progreso</span>
            </Button>

            <Button 
              onClick={() => setLocation("/user/nutrition")}
              className="h-20 bg-white border-2 border-green-200 text-green-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-green-400 hover:bg-green-50 p-3"
            >
              <Apple className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Nutrición</span>
            </Button>



            <Button 
              onClick={() => setLocation("/user/routines")}
              className="h-20 bg-white border-2 border-blue-200 text-blue-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-blue-400 hover:bg-blue-50 p-3"
            >
              <Dumbbell className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Entrenar</span>
            </Button>
          </div>
        </section>

        {/* Mi Progreso Reciente */}
        {metricas.registrosProgreso > 0 && (
          <section className="px-4 py-4">
            <Card className="bg-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold text-slate-800">Mi Progreso Reciente</CardTitle>
                      <p className="text-slate-600 text-sm">Evolución de tus métricas</p>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => setLocation("/user/progress")}
                    className="flex items-center gap-2"
                  >
                    Ver Todo
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {(() => {
                  const ultimosRegistros = progreso.slice(-5);
                  if (ultimosRegistros.length === 0) return null;

                  const labels = ultimosRegistros.map(p => {
                    const fecha = new Date(p.fecha);
                    return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                  });

                  const pesoData = ultimosRegistros.map(p => parseFloat(p.peso));

                  const chartData = {
                    labels,
                    datasets: [{
                      label: 'Peso (kg)',
                      data: pesoData,
                      borderColor: '#3B82F6',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      borderWidth: 3,
                      pointBackgroundColor: '#3B82F6',
                      pointBorderColor: '#FFFFFF',
                      pointBorderWidth: 2,
                      pointRadius: 6,
                      pointHoverRadius: 8,
                      tension: 0.4,
                      fill: true
                    }]
                  };

                  const chartOptions = {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        backgroundColor: '#1F2937',
                        titleColor: '#F9FAFB',
                        bodyColor: '#F9FAFB',
                        borderColor: '#3B82F6',
                        borderWidth: 1,
                        cornerRadius: 12,
                        padding: 12
                      }
                    },
                    scales: {
                      x: {
                        display: true,
                        grid: { display: false },
                        ticks: { color: '#64748B', font: { size: 11 } }
                      },
                      y: {
                        display: true,
                        grid: { color: '#E2E8F0' },
                        ticks: { color: '#64748B', font: { size: 11 } }
                      }
                    }
                  };

                  return (
                    <div className="space-y-4">
                      <div className="h-48 bg-slate-50 rounded-xl p-4">
                        <Line data={chartData} options={chartOptions} />
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                          <div className="text-lg font-bold text-blue-700">{metricas.pesoActual}kg</div>
                          <div className="text-xs text-blue-600">Peso Actual</div>
                        </div>
                        <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                          <div className="text-lg font-bold text-purple-700">{metricas.registrosProgreso}</div>
                          <div className="text-xs text-purple-600">Registros</div>
                        </div>
                        <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200">
                          <div className={`text-lg font-bold flex items-center justify-center gap-1 ${
                            metricas.tendenciaPeso === 'aumento' ? 'text-orange-700' :
                            metricas.tendenciaPeso === 'disminucion' ? 'text-green-700' : 'text-blue-700'
                          }`}>
                            {metricas.tendenciaPeso === 'aumento' && <ArrowUp className="w-4 h-4" />}
                            {metricas.tendenciaPeso === 'disminucion' && <ArrowDown className="w-4 h-4" />}
                            {metricas.tendenciaPeso === 'mantenimiento' && <Minus className="w-4 h-4" />}
                            <span>{Math.abs(metricas.cambiopeso).toFixed(1)}kg</span>
                          </div>
                          <div className="text-xs text-emerald-600">Tendencia</div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </section>
        )}

        {/* Planes Activos */}
        {(metricas.dietasActivas > 0 || metricas.rutinasActivas > 0) && (
          <section className="px-4 py-4">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center mr-4 flex-shrink-0 shadow-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 leading-tight">Planes Activos</h3>
            </div>

            <div className="grid gap-4">
              {metricas.dietasActivas > 0 && (
                <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200 border-2 hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                          <Apple className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-lg">Plan Nutricional</h4>
                          <p className="text-slate-600">{metricas.dietasActivas} plan{metricas.dietasActivas > 1 ? 'es' : ''} activo{metricas.dietasActivas > 1 ? 's' : ''}</p>
                        </div>
                      </div>
                      <Button 
                        onClick={() => setLocation("/user/nutrition")}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Ver Plan
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {metricas.rutinasActivas > 0 && (
                <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200 border-2 hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                          <Dumbbell className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-lg">Rutina de Entrenamiento</h4>
                          <p className="text-slate-600">{metricas.rutinasActivas} rutina{metricas.rutinasActivas > 1 ? 's' : ''} activa{metricas.rutinasActivas > 1 ? 's' : ''}</p>
                        </div>
                      </div>
                      <Button 
                        onClick={() => setLocation("/user/routines")}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Entrenar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </section>
        )}

        {/* Call to action si no tiene registros */}
        {metricas.registrosProgreso === 0 && (
          <section className="px-4 py-4">
            <Card className="bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-green-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                    <TrendingUp className="w-10 h-10 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-3">¡Comienza tu Progreso!</h3>
                  <p className="text-slate-600 mb-6 max-w-sm mx-auto">
                    Registra tu primera medición y comienza a hacer seguimiento de tu evolución física.
                  </p>
                  <Button 
                    onClick={() => setLocation("/user/progress")}
                    className="bg-gradient-to-r from-emerald-600 to-green-700 text-white px-8 py-3 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-0"
                  >
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Registrar Progreso
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </main>

      <BottomNavigation currentPath="/" />
    </div>
  );
}