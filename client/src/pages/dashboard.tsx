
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
  Sparkles,
  Calendar as CalendarIcon,
  MoreHorizontal,
  MapPin,
  Plus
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

  // Crear gráfico circular para progreso
  const createCircularProgress = (percentage: number, color: string) => {
    const radius = 45;
    const strokeWidth = 8;
    const normalizedRadius = radius - strokeWidth * 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const strokeDasharray = `${circumference} ${circumference}`;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative w-28 h-28">
        <svg
          height={radius * 2}
          width={radius * 2}
          className="transform -rotate-90"
        >
          <circle
            stroke="#e5e7eb"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-500 ease-in-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-bold text-slate-900">{Math.round(percentage)}</div>
            <div className="text-xs text-slate-500">Metas</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20 pt-6">
        {/* Header Section */}
        <section className="px-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-1">
                Hola, {user.nombre.split(' ')[0]}! 
                {isConnected && (
                  <span className="ml-2 inline-flex items-center">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  </span>
                )}
              </h1>
              <p className="text-slate-600">{getGreeting()}</p>
            </div>
            <div className="relative">
              <Avatar className="w-12 h-12 border-2 border-purple-200">
                <AvatarFallback className="bg-purple-100 text-purple-700 font-semibold">
                  {user.nombre.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
            </div>
          </div>

          <div className="text-center mb-6">
            <h2 className="text-lg font-semibold text-slate-700 mb-2">Tu progreso diario</h2>
            <p className="text-slate-500 text-sm">{getMotivationalMessage()}</p>
          </div>
        </section>

        {/* Main Progress Circle */}
        <section className="px-6 mb-8">
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
            <div className="flex justify-center mb-6">
              {createCircularProgress(realTimeStats.progresoSemanal, "#8b5cf6")}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Heart className="w-6 h-6 text-purple-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">{realTimeStats.sesionesCompletadas}</div>
                <div className="text-sm text-slate-500">Heart Pts</div>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Activity className="w-6 h-6 text-green-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900 mb-1">{Math.floor(realTimeStats.tiempoTotalEntrenamiento / 60)}</div>
                <div className="text-sm text-slate-500">Steps</div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Stats */}
        <section className="px-6 mb-8">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Flame className="w-5 h-5 text-purple-600" />
              </div>
              <div className="text-xl font-bold text-slate-900 mb-1">{realTimeStats.caloriasQuemadas}</div>
              <div className="text-xs text-slate-500">Cal</div>
              <button className="mt-2 p-1">
                <MoreHorizontal className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
              <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center mx-auto mb-3">
                <MapPin className="w-5 h-5 text-white" />
              </div>
              <div className="text-xl font-bold text-slate-900 mb-1">{metricas.rutinasActivas}</div>
              <div className="text-xs text-slate-500">Miles</div>
              <button className="mt-2 p-1">
                <MoreHorizontal className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div className="bg-white rounded-2xl p-4 text-center shadow-sm border border-gray-100">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Target className="w-5 h-5 text-red-600" />
              </div>
              <div className="text-xl font-bold text-slate-900 mb-1">{realTimeStats.objetivosCompletos}</div>
              <div className="text-xs text-slate-500">Move</div>
              <button className="mt-2 p-1">
                <MoreHorizontal className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </section>

        {/* Activity Cards */}
        <section className="px-6 mb-8">
          <div className="space-y-4">
            {/* Today Activity */}
            <div className="bg-slate-900 rounded-3xl p-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="font-semibold">Hoy</div>
                    <div className="text-sm text-gray-300">{Math.floor(realTimeStats.tiempoTotalEntrenamiento / 60)}h {realTimeStats.tiempoTotalEntrenamiento % 60}m activo</div>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>
            </div>

            {/* Your Goal */}
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Target className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">Tu objetivo</div>
                    <div className="text-sm text-slate-500">Hoy</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-slate-900">{realTimeStats.objetivosCompletos}/7</div>
                  <div className="text-xs text-slate-500">Logrados</div>
                </div>
              </div>

              {/* Weekly Progress Dots */}
              <div className="flex justify-center gap-2 mb-4">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
                  <div key={day} className="text-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium mb-1 ${
                      index < realTimeStats.objetivosCompletos 
                        ? 'bg-purple-600 text-white' 
                        : 'bg-gray-100 text-gray-400'
                    }`}>
                      {day}
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-purple-50 rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-5 h-5 text-purple-600" />
                    <span className="text-sm font-medium text-purple-900">
                      ¡Lograste tu objetivo semanal!
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-purple-700">
                    Días 6/7
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Call to action si no tiene registros */}
        {metricas.registrosProgreso === 0 && (
          <section className="px-6">
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-3xl p-8 border border-purple-100">
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">¡Comienza tu Progreso!</h3>
                <p className="text-slate-600 mb-6">
                  Registra tu primera medición y comienza a hacer seguimiento de tu evolución física.
                </p>
                <Button 
                  onClick={() => setLocation("/user/progress")}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-2xl font-semibold"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Registrar Progreso
                </Button>
              </div>
            </div>
          </section>
        )}
      </main>

      <BottomNavigation currentPath="/" />
    </div>
  );
}
