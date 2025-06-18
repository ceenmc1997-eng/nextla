import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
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
  Users,
  Timer,
  Flame,
  Weight,
  PlayCircle,
  PauseCircle,
  Settings,
  Sparkles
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
import { useWebSocket } from "@/hooks/use-websocket";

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
  const queryClient = useQueryClient();
  const [realTimeStats, setRealTimeStats] = useState({
    sesionesCompletadas: 0,
    tiempoTotalEntrenamiento: 0,
    caloriasQuemadas: 0,
    progresoSemanal: 0,
    rachaActual: 0,
    objetivosCompletos: 0
  });

  // WebSocket para datos en tiempo real
  const { isConnected, lastMessage } = useWebSocket(user?.id);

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

  // Queries para obtener datos del usuario con refetch más frecuente
  const { data: progreso = [] } = useQuery({
    queryKey: [`/api/progreso/${user.id}`],
    enabled: !!user.id,
    refetchInterval: 5000 // Actualización cada 5 segundos
  });

  const { data: dietas = [] } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 5000
  });

  // Query para estadísticas del dashboard en tiempo real
  const { data: dashboardStats } = useQuery({
    queryKey: ["/api/dashboard/user-stats", user.id],
    enabled: !!user.id,
    refetchInterval: 3000, // Cada 3 segundos para datos más frescos
    retry: 1
  });

  // Efecto para manejar mensajes del WebSocket
  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === 'user_stats_update') {
          setRealTimeStats(prev => ({
            ...prev,
            ...data.stats
          }));
          // Invalidar queries para refrescar datos
          queryClient.invalidateQueries({ queryKey: [`/api/progreso/${user.id}`] });
          queryClient.invalidateQueries({ queryKey: ["/api/dashboard/user-stats", user.id] });
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, queryClient, user.id]);

  // Actualizar estadísticas en tiempo real basadas en datos reales
  useEffect(() => {
    if (progreso.length > 0 || dashboardStats) {
      const today = new Date();
      const currentWeek = new Date();
      currentWeek.setDate(currentWeek.getDate() - currentWeek.getDay());
      
      // Calcular sesiones de esta semana
      const sesionesSemanales = progreso.filter((p: any) => {
        const fechaProgreso = new Date(p.fecha);
        return fechaProgreso >= currentWeek;
      }).length;

      // Calcular racha actual (días consecutivos con actividad)
      let rachaActual = 0;
      if (progreso.length > 0) {
        const progresoOrdenado = [...progreso].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        let fechaActual = new Date();
        fechaActual.setHours(0, 0, 0, 0);
        
        for (const p of progresoOrdenado) {
          const fechaProgreso = new Date(p.fecha);
          fechaProgreso.setHours(0, 0, 0, 0);
          
          if (fechaProgreso.getTime() === fechaActual.getTime()) {
            rachaActual++;
            fechaActual.setDate(fechaActual.getDate() - 1);
          } else {
            break;
          }
        }
      }

      setRealTimeStats({
        sesionesCompletadas: sesionesSemanales,
        tiempoTotalEntrenamiento: dashboardStats?.tiempoTotal || (sesionesSemanales * 45), // Estimado 45 min por sesión
        caloriasQuemadas: dashboardStats?.calorias || (sesionesSemanales * 350), // Estimado 350 cal por sesión
        progresoSemanal: Math.min(100, (sesionesSemanales / (user.entrenamientosPorSemana || 3)) * 100),
        rachaActual,
        objetivosCompletos: dashboardStats?.objetivosCompletos || Math.min(rachaActual, 7)
      });
    }
  }, [progreso, dashboardStats, user.entrenamientosPorSemana]);

  // Calcular métricas del usuario
  const getMetricas = () => {
    const today = new Date();
    const ultimoProgreso = progreso.length > 0 ? progreso[progreso.length - 1] : null;

    // Calcular cambio de peso
    let cambiopeso = 0;
    let tendenciaPeso = 'mantenimiento';
    if (progreso.length >= 2) {
      const progresoOrdenado = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
      const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
      const pesoAnterior = parseFloat(progresoOrdenado[progresoOrdenado.length - 2].peso);
      cambiopeso = pesoActual - pesoAnterior;
      if (Math.abs(cambiopeso) > 0.1) {
        tendenciaPeso = cambiopeso > 0 ? 'aumento' : 'disminucion';
      }
    }

    // Dietas activas
    const dietasActivas = dietas.filter((d: any) => d.activa === true);

    // Rutinas activas
    const rutinasActivas = rutinas.filter((r: any) => r.activa === true);

    // Calcular progreso semanal
    const inicioSemana = new Date();
    inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());
    const progressSemanal = Math.min(100, (today.getDay() / 6) * 100);

    return {
      pesoActual: ultimoProgreso?.peso ? parseFloat(ultimoProgreso.peso) : null,
      cambiopeso,
      tendenciaPeso,
      dietasActivas: dietasActivas.length,
      rutinasActivas: rutinasActivas.length,
      registrosProgreso: progreso.length,
      progressSemanal: Math.round(progressSemanal),
      ultimaActividad: ultimoProgreso?.fecha ? new Date(ultimoProgreso.fecha) : null
    };
  };

  const metricas = getMetricas();

  // Obtener saludo según la hora
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Buenos días";
    if (hour < 18) return "Buenas tardes";
    return "Buenas noches";
  };

  // Mensaje motivacional
  const getMotivationalMessage = () => {
    if (metricas.dietasActivas > 0 && metricas.rutinasActivas > 0) {
      return "¡Tienes planes activos! Sigue adelante.";
    }
    if (metricas.dietasActivas > 0) {
      return "¡Sigue tu plan nutricional!";
    }
    if (metricas.rutinasActivas > 0) {
      return "¡Es hora de entrenar!";
    }
    if (metricas.registrosProgreso > 0) {
      return "¡Sigue registrando tu progreso!";
    }
    return "¡Comienza tu viaje fitness hoy!";
  };

  // Objetivos semanales
  const getObjetivosSemanales = () => {
    const objetivos = [];

    // Objetivo de seguimiento nutricional
    if (metricas.dietasActivas > 0) {
      objetivos.push({
        icon: Apple,
        title: "Seguir plan nutricional",
        current: metricas.progressSemanal > 50 ? 5 : 3,
        target: 7,
        color: "bg-green-500"
      });
    }

    // Objetivo de entrenamiento
    if (metricas.rutinasActivas > 0) {
      objetivos.push({
        icon: Dumbbell,
        title: "Entrenamientos semanales",
        current: Math.floor(metricas.progressSemanal / 25),
        target: user.entrenamientosPorSemana || 3,
        color: "bg-blue-500"
      });
    }

    // Objetivo de registro de progreso
    objetivos.push({
      icon: BarChart3,
      title: "Registros de progreso",
      current: metricas.registrosProgreso > 0 ? 1 : 0,
      target: 1,
      color: "bg-purple-500"
    });

    // Objetivo de hidratación (simulado)
    objetivos.push({
      icon: Heart,
      title: "Días activos",
      current: Math.floor(metricas.progressSemanal / 20),
      target: 5,
      color: "bg-orange-500"
    });

    return objetivos.slice(0, 3);
  };

  const objetivosSemanales = getObjetivosSemanales();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Hero Section con Estadísticas en Tiempo Real */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-indigo-600 via-purple-700 to-blue-800 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl border border-white/10">
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1 space-y-2 pr-4">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent leading-tight">
                      {getGreeting()}, {user.nombre.split(' ')[0]}! 
                    </h1>
                    {isConnected && (
                      <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" title="Conectado en tiempo real"></div>
                    )}
                  </div>
                  <p className="text-blue-100/90 text-sm font-medium leading-relaxed max-w-xs">
                    {getMotivationalMessage()}
                  </p>
                  {metricas.ultimaActividad && (
                    <p className="text-blue-200/70 text-xs">
                      Última actividad: {formatDistanceToNow(metricas.ultimaActividad, { addSuffix: true, locale: es })}
                    </p>
                  )}
                  {/* Indicador de racha actual */}
                  {realTimeStats.rachaActual > 0 && (
                    <div className="flex items-center gap-2 mt-2">
                      <Flame className="w-4 h-4 text-orange-400" />
                      <span className="text-orange-300 text-sm font-medium">
                        Racha de {realTimeStats.rachaActual} día{realTimeStats.rachaActual > 1 ? 's' : ''}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex-shrink-0 text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mb-2 shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300 mx-auto">
                    <Trophy className="w-8 h-8 text-white drop-shadow-sm" />
                  </div>
                  <div className="text-xs text-blue-200 font-medium mb-1">Nivel</div>
                  <div className="text-sm font-bold text-yellow-300">
                    {metricas.registrosProgreso > 10 ? "Experto" : metricas.registrosProgreso > 5 ? "Avanzado" : metricas.registrosProgreso > 0 ? "Activo" : "Principiante"}
                  </div>
                </div>
              </div>

              {/* KPIs en Tiempo Real */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <PlayCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Sesiones Semanales</p>
                      <p className="text-xl font-bold">{realTimeStats.sesionesCompletadas}</p>
                      <p className="text-xs opacity-75">de {user.entrenamientosPorSemana || 3} planeadas</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Timer className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Tiempo Activo</p>
                      <p className="text-xl font-bold">{Math.floor(realTimeStats.tiempoTotalEntrenamiento / 60)}h {realTimeStats.tiempoTotalEntrenamiento % 60}m</p>
                      <p className="text-xs opacity-75">esta semana</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Estadísticas detalladas mejoradas */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-400 to-red-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Flame className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{realTimeStats.caloriasQuemadas}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Calorías Quemadas</div>
                </div>

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Target className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{realTimeStats.progresoSemanal.toFixed(0)}%</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Progreso Semanal</div>
                </div>

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-green-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Award className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{realTimeStats.objetivosCompletos}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Objetivos Logrados</div>
                </div>
              </div>
            </div>

            {/* Elementos decorativos */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-2xl"></div>
            <div className="absolute top-1/2 right-8 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
            <div className="absolute top-1/3 right-16 w-1 h-1 bg-white/50 rounded-full animate-pulse delay-1000"></div>
          </div>
        </section>

        {/* Estadísticas Avanzadas */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Métricas Avanzadas</h3>
          
          <div className="grid grid-cols-2 gap-4">
            {/* Distribución - Rutinas vs Dietas */}
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-sm font-medium text-blue-600">Distribución</span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">Rutinas vs Dietas</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                        style={{ 
                          width: `${metricas.rutinasActivas > 0 || metricas.dietasActivas > 0 
                            ? (metricas.rutinasActivas / (metricas.rutinasActivas + metricas.dietasActivas || 1)) * 100 
                            : 50}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{metricas.rutinasActivas}R / {metricas.dietasActivas}D</p>
                </div>
              </CardContent>
            </Card>

            {/* Eficiencia - Tasa de Asignación */}
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Star className="w-4 h-4 text-yellow-600" />
                  </div>
                  <span className="text-sm font-medium text-yellow-600">Eficiencia</span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">Tasa de Asignación</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {metricas.rutinasActivas > 0 || metricas.dietasActivas > 0 ? '100%' : '0%'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {metricas.rutinasActivas + metricas.dietasActivas > 0 ? 'planes asignados' : 'sin planes activos'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Actividad - Clientes Activos */}
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <Zap className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-green-600">Actividad</span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">Registro Completo</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {metricas.registrosProgreso > 0 ? '100%' : '0%'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {metricas.registrosProgreso > 0 ? 'con seguimiento activo' : 'sin registros'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Actividad - Asignaciones Activas */}
            <Card className="bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-300">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <Activity className="w-4 h-4 text-red-600" />
                  </div>
                  <span className="text-sm font-medium text-red-600">Actividad</span>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">Asignaciones Activas</p>
                  <p className="text-2xl font-bold text-slate-900">{metricas.rutinasActivas + metricas.dietasActivas}</p>
                  <p className="text-xs text-slate-500">planes activos totales</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estadísticas de Progreso Rápido */}
          {metricas.registrosProgreso > 0 && (
            <div className="mt-6">
              <h4 className="text-md font-semibold text-slate-800 mb-3">Accesos Rápidos</h4>
              <div className="grid grid-cols-2 gap-4">
                {/* Progreso Personal */}
                <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={() => setLocation("/user/progress")}>
                  <CardContent className="p-4 text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <BarChart3 className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">Mi Progreso</p>
                    <p className="text-xs text-slate-600 mt-1">{metricas.registrosProgreso} registros</p>
                  </CardContent>
                </Card>

                {/* Nutrición */}
                <Card className="bg-gradient-to-br from-green-50 to-emerald-100 border-0 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={() => setLocation("/user/nutrition")}>
                  <CardContent className="p-4 text-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <Apple className="w-6 h-6 text-white" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800">Nutrición</p>
                    <p className="text-xs text-slate-600 mt-1">{metricas.dietasActivas} plan{metricas.dietasActivas !== 1 ? 'es' : ''} activo{metricas.dietasActivas !== 1 ? 's' : ''}</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </section>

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