
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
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
  Crown,
  Diamond,
  Gem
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
    refetchInterval: 5000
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

  const { data: dashboardStats } = useQuery({
    queryKey: ["/api/dashboard/user-stats", user.id],
    enabled: !!user.id,
    refetchInterval: 3000,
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

      const sesionesSemanales = progreso.filter((p: any) => {
        const fechaProgreso = new Date(p.fecha);
        return fechaProgreso >= currentWeek;
      }).length;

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
        tiempoTotalEntrenamiento: dashboardStats?.tiempoTotal || 0,
        caloriasQuemadas: dashboardStats?.calorias || 0,
        progresoSemanal: Math.min(100, (sesionesSemanales / (user.entrenamientosPorSemana || 3)) * 100),
        rachaActual,
        objetivosCompletos: dashboardStats?.objetivosCompletos || 0
      });
    }
  }, [progreso, dashboardStats, user.entrenamientosPorSemana]);

  // Calcular métricas del usuario
  const getMetricas = () => {
    const today = new Date();
    const ultimoProgreso = progreso.length > 0 ? progreso[progreso.length - 1] : null;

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

    const dietasActivas = dietas.filter((d: any) => d.activa === true);
    const rutinasActivas = rutinas.filter((r: any) => r.activa === true);

    const inicioSemana = new Date();
    inicioSemana.setDate(inicioSemana.getDate() - inicioSemana.getDay());
    const registrosEstaSemana = progreso.filter((p: any) => {
      const fechaProgreso = new Date(p.fecha);
      return fechaProgreso >= inicioSemana;
    }).length;
    const progressSemanal = registrosEstaSemana;

    return {
      pesoActual: ultimoProgreso?.peso ? parseFloat(ultimoProgreso.peso) : null,
      cambiopeso,
      tendenciaPeso,
      dietasActivas: dietasActivas.length,
      rutinasActivas: rutinasActivas.length,
      registrosProgreso: progreso.length,
      progressSemanal: progressSemanal,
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

  // Métricas de tendencia de peso real
  const getTendenciaPeso = () => {
    if (progreso.length >= 2) {
      const progresoOrdenado = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
      const pesoInicial = parseFloat(progresoOrdenado[0].peso);
      const pesoActual = parseFloat(progresoOrdenado[progresoOrdenado.length - 1].peso);
      const cambioTotal = pesoActual - pesoInicial;
      
      return {
        cambioTotal: cambioTotal.toFixed(1),
        tendencia: cambioTotal > 0.5 ? 'aumento' : cambioTotal < -0.5 ? 'disminucion' : 'estable',
        porcentaje: ((Math.abs(cambioTotal) / pesoInicial) * 100).toFixed(1)
      };
    }
    return null;
  };

  const tendenciaPeso = getTendenciaPeso();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-800 relative overflow-hidden">
      {/* Efectos de fondo animados VIP */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '4s' }}></div>
        
        {/* Partículas flotantes */}
        <div className="absolute top-20 left-20 w-2 h-2 bg-white/30 rounded-full animate-bounce"></div>
        <div className="absolute top-40 right-32 w-1 h-1 bg-purple-400/50 rounded-full animate-pulse"></div>
        <div className="absolute bottom-32 left-16 w-3 h-3 bg-cyan-400/40 rounded-full animate-ping"></div>
        <div className="absolute top-60 left-1/3 w-1 h-1 bg-pink-400/60 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-60 right-20 w-2 h-2 bg-emerald-400/40 rounded-full animate-bounce" style={{ animationDelay: '3s' }}></div>
      </div>

      <main className="pb-20 relative z-10">
        {/* Header Principal VIP */}
        <section className="px-4 pt-6 pb-6">
          <div className="bg-gradient-to-br from-white/15 via-white/8 to-white/5 backdrop-blur-xl rounded-3xl p-6 relative overflow-hidden shadow-2xl border border-white/25 vip-glassmorphism">
            {/* Efectos de glassmorphism mejorados */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/12 to-transparent rounded-3xl"></div>
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/15 via-transparent to-cyan-500/15 rounded-3xl"></div>
            
            {/* Brillo superior mejorado */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"></div>
            
            <div className="relative z-10">
              {/* Avatar y saludo principal */}
              <div className="flex items-center gap-4 mb-6">
                <div className="relative">
                  <Avatar className="w-16 h-16 border-2 border-white/30 shadow-2xl">
                    <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-600 text-white text-xl font-bold">
                      {user.nombre.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {isConnected && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-white shadow-lg animate-pulse">
                      <div className="w-2 h-2 bg-white rounded-full absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-2xl font-bold text-white leading-tight drop-shadow-lg vip-text-glow">
                      {getGreeting()}, {user.nombre.split(' ')[0]}!
                    </h1>
                    <Crown className="w-6 h-6 text-yellow-400 animate-pulse drop-shadow-lg vip-particle-float" />
                  </div>
                  <p className="text-white/90 text-sm font-medium leading-relaxed drop-shadow vip-text-contrast">
                    {getMotivationalMessage()}
                  </p>
                  {metricas.ultimaActividad && (
                    <p className="text-white/70 text-xs mt-1">
                      Última actividad: {formatDistanceToNow(metricas.ultimaActividad, { addSuffix: true, locale: es })}
                    </p>
                  )}
                </div>
              </div>

              {/* Indicador de racha y nivel VIP */}
              <div className="flex items-center justify-between mb-6">
                {realTimeStats.rachaActual > 0 && (
                  <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500/25 to-red-500/25 backdrop-blur-sm rounded-full px-4 py-2 border border-orange-400/40 vip-glow-pulse">
                    <Flame className="w-5 h-5 text-orange-400 animate-pulse" />
                    <span className="text-orange-200 text-sm font-semibold">
                      Racha de {realTimeStats.rachaActual} día{realTimeStats.rachaActual > 1 ? 's' : ''}
                    </span>
                    <Sparkles className="w-4 h-4 text-yellow-400 animate-spin" />
                  </div>
                )}
                
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs text-white/70 font-medium mb-1">Nivel VIP</div>
                    <div className="text-sm font-bold bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 bg-clip-text text-transparent vip-text-glow">
                      {metricas.registrosProgreso > 10 ? "Leyenda" : metricas.registrosProgreso > 5 ? "Élite" : metricas.registrosProgreso > 0 ? "Pro" : "Novato"}
                    </div>
                    <div className="flex justify-center mt-1">
                      {Array.from({ length: Math.min(5, Math.floor(metricas.registrosProgreso / 2) + 1) }).map((_, i) => (
                        <Star key={i} className="w-2 h-2 text-yellow-400 fill-current animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-2xl flex items-center justify-center shadow-2xl transform hover:scale-110 transition-all duration-500 border border-yellow-400/40 vip-multicolor-glow">
                      <Trophy className="w-8 h-8 text-white drop-shadow-lg animate-pulse vip-icon-depth" />
                    </div>
                  </div>
                </div>
              </div>

              {/* KPIs VIP con efectos premium */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-indigo-600/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-4 hover:scale-105 transition-all duration-300 shadow-xl">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg border border-blue-300/50">
                      <PlayCircle className="w-6 h-6 text-white animate-pulse" />
                    </div>
                    <div>
                      <p className="text-blue-200 text-sm font-medium">Sesiones Semanales</p>
                      <p className="text-2xl font-bold text-white drop-shadow">{realTimeStats.sesionesCompletadas}</p>
                      <p className="text-blue-300 text-xs">de {user.entrenamientosPorSemana || 3} planeadas</p>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-500/20 via-purple-600/10 to-pink-600/20 backdrop-blur-sm border border-purple-400/30 rounded-2xl p-4 hover:scale-105 transition-all duration-300 shadow-xl">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-600 rounded-xl flex items-center justify-center shadow-lg border border-purple-300/50">
                      <BarChart3 className="w-6 h-6 text-white animate-pulse" />
                    </div>
                    <div>
                      <p className="text-purple-200 text-sm font-medium">Registros Semanales</p>
                      <p className="text-2xl font-bold text-white drop-shadow">{metricas.progressSemanal}</p>
                      <p className="text-purple-300 text-xs">esta semana</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Estadísticas principales con diseño premium */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gradient-to-br from-red-500/20 via-red-600/10 to-orange-600/20 backdrop-blur-sm border border-red-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group">
                  <div className="w-14 h-14 bg-gradient-to-br from-red-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-red-300/50 group-hover:rotate-12 transition-transform duration-300">
                    <Weight className="w-7 h-7 text-white animate-pulse" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">
                    {metricas.pesoActual ? `${metricas.pesoActual}kg` : '--'}
                  </div>
                  <div className="text-xs text-red-200 font-medium leading-relaxed px-1">Peso Actual</div>
                  <div className="absolute inset-0 bg-gradient-to-br from-red-400/10 to-orange-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div className="bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-cyan-600/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:rotate-1 shadow-xl group">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-blue-300/50 group-hover:rotate-12 transition-transform duration-300">
                    <Target className="w-7 h-7 text-white animate-pulse" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">{metricas.progressSemanal}</div>
                  <div className="text-xs text-blue-200 font-medium leading-relaxed px-1">Registros Semanales</div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-cyan-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div className="bg-gradient-to-br from-emerald-500/20 via-emerald-600/10 to-green-600/20 backdrop-blur-sm border border-emerald-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group">
                  <div className="w-14 h-14 bg-gradient-to-br from-emerald-400 to-green-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-emerald-300/50 group-hover:rotate-12 transition-transform duration-300">
                    <Activity className="w-7 h-7 text-white animate-pulse" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">{metricas.dietasActivas + metricas.rutinasActivas}</div>
                  <div className="text-xs text-emerald-200 font-medium leading-relaxed px-1">Planes Activos</div>
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 to-green-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Análisis de Progreso VIP */}
        {tendenciaPeso && (
          <section className="px-4 py-4">
            <div className="flex items-center gap-3 mb-4">
              <Diamond className="w-5 h-5 text-cyan-400 animate-pulse" />
              <h3 className="text-lg font-bold text-white drop-shadow-lg">Análisis de Progreso VIP</h3>
              <div className="flex-1 h-px bg-gradient-to-r from-cyan-400/50 to-transparent"></div>
            </div>
            
            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-2xl hover:shadow-cyan-500/20 transition-all duration-500 hover:scale-[1.02]">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl border ${
                    tendenciaPeso.tendencia === 'disminucion' ? 'bg-gradient-to-br from-green-400 to-emerald-500 border-green-300/50' :
                    tendenciaPeso.tendencia === 'aumento' ? 'bg-gradient-to-br from-orange-400 to-red-500 border-orange-300/50' :
                    'bg-gradient-to-br from-blue-400 to-cyan-500 border-blue-300/50'
                  } hover:scale-110 transition-transform duration-300`}>
                    {tendenciaPeso.tendencia === 'disminucion' ? <TrendingDown className="w-7 h-7 text-white animate-pulse" /> :
                     tendenciaPeso.tendencia === 'aumento' ? <TrendingUp className="w-7 h-7 text-white animate-pulse" /> :
                     <Minus className="w-7 h-7 text-white animate-pulse" />}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-white drop-shadow-lg">Cambio de Peso</h4>
                    <p className="text-white/80 text-sm">
                      {tendenciaPeso.tendencia === 'disminucion' ? 'Has perdido' :
                       tendenciaPeso.tendencia === 'aumento' ? 'Has ganado' :
                       'Tu peso se mantiene'} {Math.abs(parseFloat(tendenciaPeso.cambioTotal))}kg
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-3xl font-bold drop-shadow-lg ${
                      tendenciaPeso.tendencia === 'disminucion' ? 'text-green-400' :
                      tendenciaPeso.tendencia === 'aumento' ? 'text-orange-400' :
                      'text-cyan-400'
                    }`}>
                      {tendenciaPeso.tendencia === 'disminucion' ? '-' : tendenciaPeso.tendencia === 'aumento' ? '+' : ''}
                      {tendenciaPeso.cambioTotal}kg
                    </div>
                    <div className="text-xs text-white/60">{tendenciaPeso.porcentaje}% cambio</div>
                  </div>
                </div>
                
                <div className="bg-gradient-to-r from-white/10 to-white/5 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-white/80">Progreso desde el primer registro</span>
                    <span className="font-medium text-white">{metricas.registrosProgreso} mediciones realizadas</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {/* Métricas VIP Avanzadas */}
        <section className="px-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Distribución */}
            <Card className="bg-gradient-to-br from-purple-600/80 via-purple-700/70 to-purple-800/80 backdrop-blur-xl border border-purple-400/30 shadow-2xl rounded-3xl vip-card-premium">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl flex items-center justify-center shadow-xl">
                    <Apple className="w-6 h-6 text-white drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Distribución de</span>
                    <p className="text-xs text-cyan-200">Dietas</p>
                  </div>
                </div>
                
                <div className="text-center mb-2">
                  <div className="text-xs text-white/70 mb-1">0%</div>
                  <div className="flex items-center text-sm text-white/90">
                    <Eye className="w-4 h-4 mr-1" />
                    <span className="font-medium">{metricas.dietasActivas}</span>
                    <span className="mx-2">📊</span>
                    <span className="font-medium">{metricas.rutinasActivas}</span>
                  </div>
                  <div className="text-xs text-white/70 mt-1">Entrenamientos | Dietas</div>
                </div>
              </CardContent>
            </Card>

            {/* Consistencia */}
            <Card className="bg-gradient-to-br from-purple-600/80 via-purple-700/70 to-purple-800/80 backdrop-blur-xl border border-purple-400/30 shadow-2xl rounded-3xl vip-card-premium">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-2xl flex items-center justify-center shadow-xl">
                    <CheckCircle2 className="w-6 h-6 text-white drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Consistencia</span>
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-4xl font-bold text-white mb-2 vip-text-glow">
                    {realTimeStats.rachaActual}
                  </div>
                  <div className="text-xs text-white/70">
                    {realTimeStats.rachaActual === 0 ? 'sin actividad reciente' : 
                     realTimeStats.rachaActual === 1 ? 'día consecutivo' : 'días consecutivos'}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Planes Activos */}
            <Card className="bg-gradient-to-br from-purple-600/80 via-purple-700/70 to-purple-800/80 backdrop-blur-xl border border-purple-400/30 shadow-2xl rounded-3xl vip-card-premium">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-xl">
                    <Star className="w-6 h-6 text-white vip-particle-float drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Planes Activos</span>
                    <p className="text-xs text-yellow-200">Programas Asignados</p>
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-4xl font-bold text-white mb-2 vip-text-glow">
                    {metricas.rutinasActivas + metricas.dietasActivas}
                  </div>
                  <div className="text-xs text-white/70">
                    {metricas.rutinasActivas + metricas.dietasActivas > 0 ? 'planes en ejecución' : 'sin asignaciones activas'}
                  </div>
                  
                  {(metricas.rutinasActivas + metricas.dietasActivas) > 0 && (
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <span className="text-xs text-green-200">Estado:</span>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="text-xs font-bold text-white">Activo</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Registros */}
            <Card className="bg-gradient-to-br from-purple-600/80 via-purple-700/70 to-purple-800/80 backdrop-blur-xl border border-purple-400/30 shadow-2xl rounded-3xl vip-card-premium">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-400 to-pink-500 rounded-2xl flex items-center justify-center shadow-xl">
                    <Activity className="w-6 h-6 text-white animate-pulse drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Registros</span>
                    <p className="text-xs text-red-200">Mediciones Guardadas</p>
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-4xl font-bold text-white mb-2 vip-text-glow">
                    {metricas.registrosProgreso}
                  </div>
                  <div className="text-xs text-white/70">
                    {metricas.registrosProgreso === 0 ? 'sin mediciones' :
                     metricas.registrosProgreso === 1 ? 'medición realizada' : 'mediciones realizadas'}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Call to action VIP si no tiene registros */}
        {metricas.registrosProgreso === 0 && (
          <section className="px-4 py-4">
            <Card className="bg-gradient-to-br from-emerald-500/20 via-green-500/10 to-teal-500/20 backdrop-blur-xl border border-emerald-400/30 shadow-2xl hover:shadow-emerald-500/30 transition-all duration-500 transform hover:-translate-y-2 hover:scale-[1.02]">
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <div className="relative mb-6">
                    <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 rounded-full flex items-center justify-center mx-auto shadow-2xl border border-emerald-300/50 animate-pulse">
                      <TrendingUp className="w-12 h-12 text-white drop-shadow-lg" />
                    </div>
                    {/* Anillo de brillo */}
                    <div className="absolute -inset-3 bg-gradient-to-r from-emerald-400/20 via-green-500/20 to-teal-500/20 rounded-full blur-lg animate-pulse"></div>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 drop-shadow-lg">¡Comienza tu Progreso VIP!</h3>
                  <p className="text-white/80 mb-6 max-w-sm mx-auto drop-shadow">
                    Registra tu primera medición y comienza a hacer seguimiento de tu evolución física con métricas profesionales.
                  </p>
                  <Button 
                    onClick={() => setLocation("/user/progress")}
                    className="bg-gradient-to-r from-emerald-500 via-green-600 to-teal-700 text-white px-8 py-4 rounded-2xl shadow-2xl hover:shadow-emerald-500/40 transform hover:scale-110 transition-all duration-300 border border-emerald-400/30 backdrop-blur-sm hover:-translate-y-1"
                  >
                    <BarChart3 className="w-5 h-5 mr-2 animate-pulse" />
                    Registrar Progreso VIP
                    <Sparkles className="w-4 h-4 ml-2 animate-spin" />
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
