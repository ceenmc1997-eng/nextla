
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import DailyMotivation from "@/components/daily-motivation";
import QuickStats from "@/components/quick-stats";
import ActiveWorkout from "@/components/active-workout";
import ProgressChart from "@/components/progress-chart";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { format } from "date-fns";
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
import { 
  Trophy, 
  Target, 
  Calendar, 
  Flame, 
  TrendingUp, 
  TrendingDown,
  Clock,
  Heart,
  Award,
  CheckCircle2,
  Zap,
  Star,
  Dumbbell,
  BarChart3
} from "lucide-react";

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
  const [activeWorkout, setActiveWorkout] = useState(false);

  // Obtener datos reales del usuario
  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats", user?.id],
    enabled: !!user?.id
  });

  const { data: rutinas } = useQuery({
    queryKey: ["/api/rutinas/usuario", user?.id],
    enabled: !!user?.id
  });

  const { data: progreso } = useQuery({
    queryKey: [`/api/progreso/${user?.id}`],
    enabled: !!user?.id
  });

  const { data: dietas } = useQuery({
    queryKey: ["/api/dietas/usuario", user?.id],
    enabled: !!user?.id
  });

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (!user.registroCompleto) {
    setLocation("/user/complete-registration");
    return null;
  }

  if (user.rol === "entrenador") {
    setLocation("/trainer");
    return null;
  }

  // Calcular métricas motivacionales reales
  const getMotivationalMetrics = () => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Domingo, 1 = Lunes, etc.
    const weekProgress = Math.round((dayOfWeek / 6) * 100); // Progreso de la semana
    
    // Calcular peso actual y cambio
    let pesoActual = null;
    let cambiopeso = 0;
    if (progreso && progreso.length > 0) {
      const progresoOrdenado = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      pesoActual = parseFloat(progresoOrdenado[0].peso);
      if (progresoOrdenado.length > 1) {
        const pesoAnterior = parseFloat(progresoOrdenado[1].peso);
        cambiopeso = pesoActual - pesoAnterior;
      }
    }

    // Rutinas disponibles y completadas
    const rutinasDisponibles = rutinas?.length || 0;
    const rutinasCompletadas = stats?.rutinasCompletadas || 0;
    
    // Dietas asignadas
    const dietasAsignadas = dietas?.length || 0;

    return {
      weekProgress,
      pesoActual,
      cambiopeso,
      rutinasDisponibles,
      rutinasCompletadas,
      dietasAsignadas,
      registrosProgreso: progreso?.length || 0
    };
  };

  const metrics = getMotivationalMetrics();

  // Obtener saludo según la hora
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };

  // Mensaje motivacional basado en progreso real
  const getMotivationalMessage = () => {
    if (metrics.rutinasCompletadas === 0 && metrics.rutinasDisponibles > 0) {
      return "¡Es hora de comenzar tu primera rutina!";
    }
    if (metrics.rutinasCompletadas > 0) {
      return `¡Excelente! Has completado ${metrics.rutinasCompletadas} entrenamientos`;
    }
    if (metrics.registrosProgreso > 0) {
      return "¡Sigue registrando tu progreso!";
    }
    return "¡Bienvenido a tu viaje fitness!";
  };

  // Objetivos de la semana
  const getWeeklyGoals = () => {
    const goals = [];
    
    if (metrics.rutinasDisponibles > 0) {
      goals.push({
        icon: Dumbbell,
        title: "Completar rutinas",
        current: metrics.rutinasCompletadas,
        target: Math.min(metrics.rutinasDisponibles, 5),
        color: "bg-blue-500"
      });
    }

    if (metrics.registrosProgreso === 0) {
      goals.push({
        icon: Target,
        title: "Registrar peso",
        current: 0,
        target: 1,
        color: "bg-green-500"
      });
    }

    if (metrics.dietasAsignadas > 0) {
      goals.push({
        icon: Heart,
        title: "Seguir plan nutricional",
        current: 0,
        target: 7,
        color: "bg-red-500"
      });
    }

    // Objetivo de constancia
    goals.push({
      icon: Calendar,
      title: "Días activos",
      current: stats?.rachaDiasActivos || 0, // Usar racha real de días activos
      target: 5,
      color: "bg-purple-500"
    });

    return goals.slice(0, 3); // Máximo 3 objetivos
  };

  const weeklyGoals = getWeeklyGoals();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Hero Section Motivacional */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-indigo-600 via-purple-700 to-blue-800 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl border border-white/10">
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1 space-y-2 pr-4">
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent leading-tight">
                    {getGreeting()}, {user.nombre.split(' ')[0]}! 
                  </h1>
                  <p className="text-blue-100/90 text-sm font-medium leading-relaxed max-w-xs">
                    {getMotivationalMessage()}
                  </p>
                </div>
                <div className="flex-shrink-0 text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mb-2 shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300 mx-auto">
                    <Trophy className="w-8 h-8 text-white drop-shadow-sm" />
                  </div>
                  <div className="text-xs text-blue-200 font-medium mb-1">Nivel Fitness</div>
                  <div className="text-sm font-bold text-yellow-300">
                    {metrics.registrosProgreso > 0 ? "Activo" : "Principiante"}
                  </div>
                </div>
              </div>

              {/* Estadísticas rápidas */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-green-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{metrics.rutinasCompletadas}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Entrenamientos</div>
                </div>
                
                {metrics.pesoActual && (
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2">{metrics.pesoActual}kg</div>
                    <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">
                      {metrics.cambiopeso !== 0 && (
                        <span className={metrics.cambiopeso < 0 ? "text-emerald-300" : "text-amber-300"}>
                          {metrics.cambiopeso > 0 ? "+" : ""}{metrics.cambiopeso.toFixed(1)}kg
                        </span>
                      )}
                      {metrics.cambiopeso === 0 && "Peso actual"}
                    </div>
                  </div>
                )}

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-violet-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{metrics.registrosProgreso}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Registros</div>
                </div>
              </div>
            </div>
            
            {/* Elementos decorativos mejorados */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-2xl"></div>
            <div className="absolute top-1/2 right-8 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
            <div className="absolute top-1/3 right-16 w-1 h-1 bg-white/50 rounded-full animate-pulse delay-1000"></div>
          </div>
        </section>

        {/* Objetivos de la Semana */}
        {weeklyGoals.length > 0 && (
          <section className="px-4 py-4">
            <div className="flex items-center mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center mr-4 flex-shrink-0 shadow-lg">
                <Target className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 leading-tight">Objetivos de la Semana</h3>
            </div>
            <div className="space-y-4">
              {weeklyGoals.map((goal, index) => {
                const Icon = goal.icon;
                const progress = Math.min((goal.current / goal.target) * 100, 100);
                const isCompleted = goal.current >= goal.target;
                
                return (
                  <Card key={index} className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-white/80 backdrop-blur-sm hover:bg-white/90 transform hover:-translate-y-1">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-4 flex-1 min-w-0">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0 border border-white/20 ${
                            goal.color === 'bg-blue-500' ? 'bg-gradient-to-br from-blue-500 to-blue-700' :
                            goal.color === 'bg-green-500' ? 'bg-gradient-to-br from-green-500 to-green-700' :
                            goal.color === 'bg-purple-500' ? 'bg-gradient-to-br from-purple-500 to-purple-700' :
                            goal.color === 'bg-orange-500' ? 'bg-gradient-to-br from-orange-500 to-orange-700' :
                            goal.color === 'bg-red-500' ? 'bg-gradient-to-br from-red-500 to-red-700' :
                            goal.color === 'bg-pink-500' ? 'bg-gradient-to-br from-pink-500 to-pink-700' :
                            goal.color === 'bg-yellow-500' ? 'bg-gradient-to-br from-yellow-500 to-yellow-700' :
                            'bg-gradient-to-br from-blue-500 to-blue-700'
                          }`}>
                            <Icon className="w-7 h-7 text-white drop-shadow-sm" />
                          </div>
                          <div className="flex-1 min-w-0 py-1">
                            <h4 className="font-bold text-slate-900 text-lg leading-tight mb-2">{goal.title}</h4>
                            <p className="text-sm text-slate-600 font-medium leading-relaxed">
                              {goal.current} de {goal.target}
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
                            goal.color === 'bg-blue-500' ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                            goal.color === 'bg-green-500' ? 'bg-gradient-to-r from-green-500 to-green-600' :
                            goal.color === 'bg-purple-500' ? 'bg-gradient-to-r from-purple-500 to-purple-600' :
                            goal.color === 'bg-orange-500' ? 'bg-gradient-to-r from-orange-500 to-orange-600' :
                            goal.color === 'bg-red-500' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                            goal.color === 'bg-pink-500' ? 'bg-gradient-to-r from-pink-500 to-pink-600' :
                            goal.color === 'bg-yellow-500' ? 'bg-gradient-to-r from-yellow-500 to-yellow-600' :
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
              onClick={() => setLocation("/user/routines")}
              className="h-20 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 border-0 transform hover:scale-105 transition-all duration-300 relative overflow-hidden p-3"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <Dumbbell className="w-6 h-6 relative z-10" />
              <span className="text-sm font-bold relative z-10 leading-tight text-center">Entrenar</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/progress")}
              className="h-20 bg-white border-2 border-purple-200 text-purple-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-purple-400 hover:bg-purple-50 p-3"
            >
              <Target className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Progreso</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/nutrition")}
              className="h-20 bg-white border-2 border-emerald-200 text-emerald-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-emerald-400 hover:bg-emerald-50 p-3"
            >
              <Heart className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Nutrición</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/coach")}
              className="h-20 bg-white border-2 border-orange-200 text-orange-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-orange-400 hover:bg-orange-50 p-3"
            >
              <Award className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Entrenador</span>
            </Button>
          </div>
        </section>

        <QuickStats userId={user.id} />
        
        {activeWorkout && (
          <ActiveWorkout 
            onClose={() => setActiveWorkout(false)}
            onPause={() => {}}
          />
        )}
        
        {/* Historial de progreso detallado */}
        {metrics.registrosProgreso > 0 && (
          <section className="px-4 py-4">
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center mr-4 flex-shrink-0 shadow-lg">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 leading-tight">Mi Historial de Progreso</h3>
            </div>

            <Card className="bg-white border-0 shadow-xl hover:shadow-2xl transition-all duration-300">
              <CardContent className="p-0">
                {/* Estadísticas generales */}
                {(() => {
                  if (!progreso || progreso.length === 0) return null;

                  const progresoOrdenado = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                  const pesoInicial = parseFloat(progresoOrdenado[0].peso);
                  const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
                  const cambioTotal = pesoActual - pesoInicial;
                  
                  let tendencia = 'mantenimiento';
                  if (Math.abs(cambioTotal) > 0.5) {
                    tendencia = cambioTotal > 0 ? 'aumento' : 'disminucion';
                  }

                  const ultimaActualizacion = progresoOrdenado[progresoOrdenado.length - 1].fecha;

                  return (
                    <div className="p-6">
                      {/* Métricas principales */}
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="text-center bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                          <p className="text-lg font-bold text-slate-900">{pesoInicial}kg</p>
                          <p className="text-xs text-slate-600 font-medium">Peso Inicial</p>
                        </div>
                        <div className="text-center bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-100">
                          <p className="text-lg font-bold text-slate-900">{pesoActual}kg</p>
                          <p className="text-xs text-slate-600 font-medium">Peso Actual</p>
                        </div>
                        <div className="text-center bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4 border border-emerald-100">
                          <div className="flex items-center justify-center space-x-1">
                            {tendencia === 'aumento' && <TrendingUp className="w-4 h-4 text-green-600" />}
                            {tendencia === 'disminucion' && <TrendingDown className="w-4 h-4 text-red-600" />}
                            {tendencia === 'mantenimiento' && <Target className="w-4 h-4 text-blue-600" />}
                            <p className={`text-lg font-bold ${
                              cambioTotal > 0 ? 'text-green-600' : 
                              cambioTotal < 0 ? 'text-red-600' : 'text-blue-600'
                            }`}>
                              {cambioTotal > 0 ? '+' : ''}{cambioTotal.toFixed(1)}kg
                            </p>
                          </div>
                          <p className="text-xs text-slate-600 font-medium">Cambio Total</p>
                        </div>
                      </div>

                      {/* Gráfica de evolución completa del progreso */}
                      <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-200">
                        <h4 className="font-semibold text-slate-900 mb-4 text-sm flex items-center">
                          <BarChart3 className="w-4 h-4 mr-2 text-blue-600" />
                          Evolución Completa de tu Progreso
                        </h4>
                        
                        <div className="h-64 bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                          {(() => {
                            const sortedData = [...progresoOrdenado];
                            
                            // Verificar qué tipos de datos están disponibles
                            const hasPeso = sortedData.some(p => p.peso);
                            const hasGrasa = sortedData.some(p => p.porcentajeGrasa);
                            const hasMusculo = sortedData.some(p => p.masa_muscular);
                            const hasMedidas = sortedData.some(p => p.medidas && Object.values(p.medidas).some(v => v !== null));

                            const datasets = [];

                            // Dataset de peso
                            if (hasPeso) {
                              datasets.push({
                                label: 'Peso (kg)',
                                data: sortedData.map(p => parseFloat(p.peso?.toString() || '0')),
                                borderColor: '#3B82F6',
                                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                borderWidth: 3,
                                pointBackgroundColor: '#3B82F6',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 5,
                                pointHoverRadius: 7,
                                tension: 0.4,
                                fill: true,
                                yAxisID: 'y'
                              });
                            }

                            // Dataset de grasa corporal
                            if (hasGrasa) {
                              datasets.push({
                                label: '% Grasa',
                                data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                                borderColor: '#EF4444',
                                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                borderWidth: 2,
                                pointBackgroundColor: '#EF4444',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 4,
                                pointHoverRadius: 6,
                                tension: 0.4,
                                fill: false,
                                yAxisID: 'y1'
                              });
                            }

                            // Dataset de masa muscular
                            if (hasMusculo) {
                              datasets.push({
                                label: 'Masa Muscular (kg)',
                                data: sortedData.map(p => p.masa_muscular ? parseFloat(p.masa_muscular.toString()) : null),
                                borderColor: '#10B981',
                                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                borderWidth: 2,
                                pointBackgroundColor: '#10B981',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 4,
                                pointHoverRadius: 6,
                                tension: 0.4,
                                fill: false,
                                yAxisID: 'y'
                              });
                            }

                            const chartData = {
                              labels: sortedData.map(p => format(new Date(p.fecha), 'dd/MM', { locale: es })),
                              datasets
                            };

                            const chartOptions = {
                              responsive: true,
                              maintainAspectRatio: false,
                              interaction: {
                                mode: 'index' as const,
                                intersect: false,
                              },
                              plugins: {
                                legend: {
                                  display: true,
                                  position: 'top' as const,
                                  labels: {
                                    usePointStyle: true,
                                    pointStyle: 'circle',
                                    font: {
                                      size: 11,
                                      weight: 'bold'
                                    },
                                    color: '#374151',
                                    padding: 15
                                  }
                                },
                                tooltip: {
                                  backgroundColor: '#1F2937',
                                  titleColor: '#F9FAFB',
                                  bodyColor: '#F9FAFB',
                                  borderColor: '#3B82F6',
                                  borderWidth: 1,
                                  cornerRadius: 12,
                                  displayColors: true,
                                  titleFont: { size: 13, weight: 'bold' },
                                  bodyFont: { size: 12 },
                                  padding: 12,
                                  callbacks: {
                                    title: function(context: any) {
                                      const dataIndex = context[0].dataIndex;
                                      const fechaCompleta = format(new Date(sortedData[dataIndex].fecha), 'dd MMMM yyyy', { locale: es });
                                      return fechaCompleta;
                                    }
                                  }
                                }
                              },
                              scales: {
                                x: {
                                  grid: { 
                                    display: false 
                                  },
                                  ticks: {
                                    color: '#6B7280',
                                    font: { size: 10, weight: 'bold' },
                                    padding: 8
                                  },
                                  border: { display: false }
                                },
                                y: {
                                  type: 'linear' as const,
                                  display: true,
                                  position: 'left' as const,
                                  grid: {
                                    color: '#E5E7EB',
                                    lineWidth: 1
                                  },
                                  ticks: {
                                    color: '#6B7280',
                                    font: { size: 10, weight: 'bold' },
                                    padding: 8
                                  },
                                  border: { display: false },
                                  title: {
                                    display: true,
                                    text: 'Peso / Masa Muscular (kg)',
                                    color: '#374151',
                                    font: { size: 11, weight: 'bold' }
                                  }
                                },
                                ...(hasGrasa && {
                                  y1: {
                                    type: 'linear' as const,
                                    display: true,
                                    position: 'right' as const,
                                    grid: {
                                      drawOnChartArea: false,
                                    },
                                    ticks: {
                                      color: '#6B7280',
                                      font: { size: 10, weight: 'bold' },
                                      padding: 8
                                    },
                                    border: { display: false },
                                    title: {
                                      display: true,
                                      text: '% Grasa',
                                      color: '#374151',
                                      font: { size: 11, weight: 'bold' }
                                    }
                                  }
                                })
                              }
                            };

                            return <Line data={chartData} options={chartOptions} />;
                          })()}
                        </div>
                        
                        {/* Leyenda personalizada y estadísticas */}
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap gap-3 justify-center text-xs">
                            {(() => {
                              const sortedData = [...progresoOrdenado];
                              const indicators = [];
                              
                              if (sortedData.some(p => p.peso)) {
                                indicators.push(
                                  <div key="peso" className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                                    <span className="text-blue-700 font-medium">Peso</span>
                                  </div>
                                );
                              }
                              
                              if (sortedData.some(p => p.masa_muscular)) {
                                indicators.push(
                                  <div key="musculo" className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-full border border-green-200">
                                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                    <span className="text-green-700 font-medium">Masa Muscular</span>
                                  </div>
                                );
                              }
                              
                              if (sortedData.some(p => p.porcentajeGrasa)) {
                                indicators.push(
                                  <div key="grasa" className="flex items-center space-x-2 bg-red-50 px-3 py-1 rounded-full border border-red-200">
                                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                                    <span className="text-red-700 font-medium">% Grasa</span>
                                  </div>
                                );
                              }
                              
                              return indicators;
                            })()}
                          </div>
                          
                          <div className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div className="text-center">
                                <p className="text-slate-500 mb-1 font-medium">Total de registros</p>
                                <p className="text-lg font-bold text-slate-900">{progreso.length}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-slate-500 mb-1 font-medium">Período de seguimiento</p>
                                <p className="text-lg font-bold text-slate-900">
                                  {(() => {
                                    const sorted = [...progresoOrdenado];
                                    const firstDate = new Date(sorted[0].fecha);
                                    const lastDate = new Date(sorted[sorted.length - 1].fecha);
                                    const diffTime = Math.abs(lastDate.getTime() - firstDate.getTime());
                                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                    
                                    if (diffDays < 7) return `${diffDays} días`;
                                    if (diffDays < 30) return `${Math.floor(diffDays / 7)} semanas`;
                                    return `${Math.floor(diffDays / 30)} meses`;
                                  })()}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Indicador de tendencia */}
                      {cambioTotal !== 0 && (
                        <div className="mb-6 text-center">
                          <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full text-sm font-medium ${
                            tendencia === 'aumento' 
                              ? 'bg-green-100 text-green-700 border border-green-200' 
                              : tendencia === 'disminucion'
                              ? 'bg-red-100 text-red-700 border border-red-200'
                              : 'bg-blue-100 text-blue-700 border border-blue-200'
                          }`}>
                            {tendencia === 'aumento' && <TrendingUp className="w-4 h-4" />}
                            {tendencia === 'disminucion' && <TrendingDown className="w-4 h-4" />}
                            {tendencia === 'mantenimiento' && <Target className="w-4 h-4" />}
                            <span>
                              {cambioTotal > 0 ? '+' : ''}{cambioTotal.toFixed(1)}kg desde el registro inicial
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Historial de registros recientes */}
                      <div className="bg-slate-50 rounded-xl p-4 mb-4">
                        <h4 className="font-semibold text-slate-900 mb-3 text-sm flex items-center">
                          <Calendar className="w-4 h-4 mr-2 text-purple-600" />
                          Últimos Registros ({progreso.length} total{progreso.length !== 1 ? 'es' : ''})
                        </h4>
                        
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {progresoOrdenado
                            .slice(-5) // Últimos 5 registros
                            .reverse() // Más reciente primero
                            .map((registro, index) => (
                              <div key={index} className="bg-white rounded-lg p-3 border border-slate-200 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-sm font-bold text-purple-700">
                                      {registro.peso}kg
                                    </span>
                                    {registro.porcentajeGrasa && (
                                      <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700">
                                        {registro.porcentajeGrasa}% grasa
                                      </Badge>
                                    )}
                                    {registro.masa_muscular && (
                                      <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                                        {registro.masa_muscular}kg músculo
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="text-xs text-slate-500 font-medium">
                                    {format(new Date(registro.fecha), 'dd MMM yyyy', { locale: es })}
                                  </span>
                                </div>
                                
                                {/* Medidas corporales si existen */}
                                {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                                  <div className="grid grid-cols-2 gap-2 mb-2">
                                    {registro.medidas.pecho && (
                                      <div className="text-xs">
                                        <span className="text-slate-500">Pecho:</span>
                                        <span className="ml-1 font-medium">{registro.medidas.pecho}cm</span>
                                      </div>
                                    )}
                                    {registro.medidas.cintura && (
                                      <div className="text-xs">
                                        <span className="text-slate-500">Cintura:</span>
                                        <span className="ml-1 font-medium">{registro.medidas.cintura}cm</span>
                                      </div>
                                    )}
                                    {registro.medidas.brazo && (
                                      <div className="text-xs">
                                        <span className="text-slate-500">Brazo:</span>
                                        <span className="ml-1 font-medium">{registro.medidas.brazo}cm</span>
                                      </div>
                                    )}
                                    {registro.medidas.muslo && (
                                      <div className="text-xs">
                                        <span className="text-slate-500">Muslo:</span>
                                        <span className="ml-1 font-medium">{registro.medidas.muslo}cm</span>
                                      </div>
                                    )}
                                    {registro.medidas.cadera && (
                                      <div className="text-xs">
                                        <span className="text-slate-500">Cadera:</span>
                                        <span className="ml-1 font-medium">{registro.medidas.cadera}cm</span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Notas si existen */}
                                {registro.notas && (
                                  <div className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                                    <p className="text-xs text-slate-600 italic">"{registro.notas}"</p>
                                  </div>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>

                      {/* Información de última actualización */}
                      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-3 mb-4 border border-blue-100">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-medium text-blue-800">Última actualización:</span>
                          </div>
                          <span className="text-sm font-bold text-blue-700">
                            {format(new Date(ultimaActualizacion), 'dd/MM/yyyy', { locale: es })}
                          </span>
                        </div>
                      </div>

                      {/* Botón para ver detalles completos */}
                      <Button 
                        onClick={() => setLocation("/user/progress")}
                        className="w-full bg-gradient-to-r from-emerald-600 to-green-700 text-white py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-0"
                      >
                        <span className="font-semibold">Ver análisis completo y gráficas</span>
                      </Button>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </section>
        )}

        {/* Card simple si no hay progreso */}
        {metrics.registrosProgreso === 0 && (
          <section className="px-4 py-4">
            <Card className="bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-5 flex-1 min-w-0">
                    <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                      <TrendingUp className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 min-w-0 py-2">
                      <h4 className="font-bold text-slate-900 text-xl leading-tight mb-2">Comenzar Progreso</h4>
                      <p className="text-base text-slate-600 font-medium leading-relaxed">
                        Registra tu primer peso para comenzar a hacer seguimiento
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => setLocation("/user/progress")}
                    className="bg-gradient-to-r from-emerald-600 to-green-700 text-white px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-0 flex-shrink-0 ml-4"
                  >
                    <span className="font-semibold text-sm">Empezar</span>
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
