import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
// Utilidad para calcular estado de membresía
const getMembershipInfo = (planMembresia: string, fechaExpiracion: Date | null) => {
  if (!fechaExpiracion) return { daysRemaining: 0, canRenew: false, badgeText: "Sin plan", badgeColor: "gray" };
  
  const now = new Date();
  const daysRemaining = Math.ceil((fechaExpiracion.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const canRenew = daysRemaining <= 1;
  
  return {
    daysRemaining: Math.max(0, daysRemaining),
    canRenew,
    badgeText: canRenew ? "Renovar ahora" : `${Math.max(0, daysRemaining)} días restantes`,
    badgeColor: canRenew ? "orange" : daysRemaining <= 7 ? "orange" : "green"
  };
};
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
  RefreshCw,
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
  Gem,
  AlertTriangle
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

  // Estado para controlar verificación automática de pagos
  const [paymentVerificationActive, setPaymentVerificationActive] = useState(false);

  // Mutación para activación manual de membresía
  const manualActivationMutation = useMutation({
    mutationFn: async () => {
      console.log('🔧 Iniciando activación manual de membresía...');
      try {
        const response = await apiRequest('/api/payments/manual-activation', {
          method: 'POST'
        });
        console.log('📨 Respuesta del servidor - Status:', response.status);
        
        const data = await response.json();
        console.log('📊 Datos de respuesta:', data);
        
        if (!data.success) {
          throw new Error(data.message || 'Error activando membresía');
        }
        
        return data;
      } catch (error) {
        console.error('❌ Error en la solicitud:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('✅ Membresía activada exitosamente:', data);
      
      // Invalidar consultas para refrescar datos del usuario
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/membership/status'] });
      
      // Mostrar mensaje de éxito
      alert('¡Membresía activada correctamente!');
    },
    onError: (error) => {
      console.error('💥 Error activando membresía:', error);
      alert('Error al activar la membresía. Por favor inténtalo de nuevo.');
    }
  });

  // Verificar si viene de un pago exitoso
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentSuccess = urlParams.get('payment_success');
    const plan = urlParams.get('plan');
    const sessionId = urlParams.get('session_id');
    
    if (paymentSuccess === 'true') {
      console.log(`🔄 Iniciando verificación automática de pago para sesión: ${sessionId}`);
      
      // Activar verificación automática por 5 minutos
      setPaymentVerificationActive(true);
      
      // Verificar el pago inmediatamente
      const verifyPayment = async () => {
        try {
          if (sessionId) {
            const response = await fetch(`/api/payments/verify/${sessionId}`, {
              method: 'GET',
              credentials: 'include'
            });
            
            if (response.ok) {
              const result = await response.json();
              if (result.verified) {
                console.log(`✅ Pago verificado exitosamente: Membresía ${plan} activada`);
                // Actualizar datos del usuario
                queryClient.invalidateQueries({ queryKey: ['/api/user'] });
                queryClient.invalidateQueries({ queryKey: ['/api/membership/status'] });
                // Detener verificación automática
                setPaymentVerificationActive(false);
              }
            }
          }
        } catch (error) {
          console.error('Error verificando pago:', error);
        }
      };

      // Verificar inmediatamente
      verifyPayment();
      
      // Limpiar la URL
      window.history.replaceState({}, '', '/dashboard');
    }
  }, [queryClient]);

  // Sistema de verificación automática cada 10 segundos cuando hay pago pendiente
  useEffect(() => {
    if (!paymentVerificationActive) return;

    const verifyInterval = setInterval(async () => {
      try {
        console.log('🔄 Verificación automática de estado de membresía...');
        
        // Actualizar datos del usuario automáticamente
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        queryClient.invalidateQueries({ queryKey: ['/api/membership/status'] });
        
        // Verificar si el usuario ya tiene membresía activa
        const response = await fetch('/api/membership/status', {
          credentials: 'include'
        });
        
        if (response.ok) {
          const membershipStatus = await response.json();
          if (membershipStatus.isActive) {
            console.log('✅ Membresía activada - deteniendo verificación automática');
            setPaymentVerificationActive(false);
          }
        }
      } catch (error) {
        console.error('Error en verificación automática:', error);
      }
    }, 10000); // Cada 10 segundos

    // Detener verificación después de 5 minutos
    const timeout = setTimeout(() => {
      console.log('⏰ Timeout de verificación automática (5 minutos)');
      setPaymentVerificationActive(false);
    }, 300000); // 5 minutos

    return () => {
      clearInterval(verifyInterval);
      clearTimeout(timeout);
    };
  }, [paymentVerificationActive, queryClient]);

  // WebSocket para datos en tiempo real
  const { isConnected, lastMessage } = useWebSocket(user?.id);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // No redirigir a registro si viene de un pago exitoso
  const urlParams = new URLSearchParams(window.location.search);
  const paymentSuccess = urlParams.get('payment_success');
  
  if (!user.registroCompleto && paymentSuccess !== 'true') {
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

  // Verificar si se puede renovar la membresía (7 días antes del vencimiento)
  const puedeRenovar = () => {
    if (!user.fechaExpiracionMembresia) return false;
    
    const fechaExpiracion = new Date(user.fechaExpiracionMembresia);
    const hoy = new Date();
    const diasParaVencimiento = Math.ceil((fechaExpiracion.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
    
    return diasParaVencimiento <= 7 && diasParaVencimiento >= 0;
  };

  // Calcular días restantes para la expiración
  const getDiasRestantes = () => {
    if (!user.fechaExpiracionMembresia) return 0;
    
    const fechaExpiracion = new Date(user.fechaExpiracionMembresia);
    const hoy = new Date();
    const diasRestantes = Math.ceil((fechaExpiracion.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diasRestantes);
  };

  const tendenciaPeso = getTendenciaPeso();
  const mostrarRenovacion = puedeRenovar();
  const diasRestantes = getDiasRestantes();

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

      <MobileHeader user={user} />

      {/* Banner de Pago Pendiente */}
      {user.estadoPago === "pendiente" && user.planMembresia !== "gratuito" && (
        <div className="px-4 pt-4 relative z-20">
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl p-4 shadow-lg animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 rounded-full p-2">
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-sm">
                    Membresía {user.planMembresia} pendiente
                  </h3>
                  <p className="text-white/90 text-xs">
                    Completa tu pago para acceder a todas las funciones
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                className="bg-white text-orange-600 hover:bg-white/90 font-semibold"
                onClick={() => setLocation(`/pagar-membresia?plan=${user.planMembresia}`)}
              >
                Pagar Ahora
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Botón temporal para activación manual de membresía (en caso de errores de pago) */}
      {user.estadoPago === "pendiente" && user.planMembresia && (
        <div className="px-4 pt-2">
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl p-4 shadow-lg border border-blue-400/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 rounded-full p-2">
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-sm">
                    ¿Realizaste un pago que no se activó?
                  </h3>
                  <p className="text-white/90 text-xs">
                    Si ya pagaste tu membresía {user.planMembresia} pero no se activó, haz clic aquí
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                className="bg-white text-blue-600 hover:bg-white/90 font-semibold"
                onClick={() => manualActivationMutation.mutate()}
                disabled={manualActivationMutation.isPending}
              >
                {manualActivationMutation.isPending ? "Activando..." : "Activar Membresía"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Banner de Renovación de Membresía */}
      {mostrarRenovacion && user.estadoPago === "pagado" && (
        <div className="px-4 pt-4 relative z-20">
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-4 shadow-lg border border-emerald-400/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 rounded-full p-2">
                  <RefreshCw className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-semibold text-sm">
                    ¡Renueva tu membresía {user.planMembresia}!
                  </h3>
                  <p className="text-white/90 text-xs">
                    {diasRestantes === 0 
                      ? "Tu membresía vence hoy"
                      : `Te quedan ${diasRestantes} día${diasRestantes === 1 ? '' : 's'} de membresía`
                    }
                  </p>
                </div>
              </div>
              <Button 
                size="sm" 
                className="bg-white text-emerald-600 hover:bg-white/90 font-semibold"
                onClick={() => setLocation(`/pagar-membresia?plan=${user.planMembresia}&renovacion=true`)}
              >
                Renovar
              </Button>
            </div>
          </div>
        </div>
      )}

      <main className="pb-20 relative z-10">
        {/* Header Principal VIP */}
        <section className="px-4 pt-4 pb-6">
          <div className="bg-gradient-to-br from-purple-600/30 via-purple-700/20 to-purple-800/30 backdrop-blur-xl rounded-3xl p-6 relative overflow-hidden shadow-2xl border border-purple-400/30" style={{
            background: 'linear-gradient(135deg, rgba(147, 51, 234, 0.3) 0%, rgba(126, 34, 206, 0.2) 50%, rgba(88, 28, 135, 0.3) 100%)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)'
          }}>
            {/* Efectos de glassmorphism */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-3xl"></div>
            <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 via-transparent to-cyan-500/10 rounded-3xl"></div>

            {/* Brillo superior */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"></div>

            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1 space-y-3 pr-4">
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-white leading-tight drop-shadow-lg">
                      {getGreeting()}, {user.nombre.split(' ')[0]}! 
                    </h1>
                    {isConnected && (
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shadow-lg shadow-emerald-400/50"></div>
                        <span className="text-emerald-300 text-xs font-medium">En vivo</span>
                      </div>
                    )}
                    <Crown className="w-6 h-6 text-yellow-400 animate-pulse drop-shadow-lg" />
                  </div>
                  <p className="text-white/90 text-sm font-medium leading-relaxed max-w-xs drop-shadow">
                    {getMotivationalMessage()}
                  </p>
                  {metricas.ultimaActividad && (
                    <p className="text-white/70 text-xs">
                      Última actividad: {formatDistanceToNow(metricas.ultimaActividad, { addSuffix: true, locale: es })}
                    </p>
                  )}
                  {/* Indicador de racha VIP */}
                  {realTimeStats.rachaActual > 0 && (
                    <div className="flex items-center gap-2 mt-2 bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-sm rounded-full px-3 py-1 border border-orange-400/30">
                      <Flame className="w-4 h-4 text-orange-400 animate-pulse" />
                      <span className="text-orange-300 text-sm font-medium">
                        Racha de {realTimeStats.rachaActual} día{realTimeStats.rachaActual > 1 ? 's' : ''}
                      </span>
                      <Sparkles className="w-3 h-3 text-yellow-400 animate-spin" />
                    </div>
                  )}
                </div>
                <div className="flex-shrink-0 text-center">
                  <div className="relative">
                    <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-3xl flex items-center justify-center mb-3 shadow-2xl transform rotate-3 hover:rotate-0 transition-all duration-500 mx-auto border border-yellow-400/30 hover:scale-110">
                      <Trophy className="w-9 h-9 text-white drop-shadow-lg animate-pulse" />
                    </div>
                    {/* Anillo de brillo */}
                    <div className="absolute -inset-2 bg-gradient-to-r from-yellow-400/20 via-orange-500/20 to-red-500/20 rounded-3xl blur-md animate-pulse"></div>
                  </div>
                  <div className="text-xs text-white/70 font-medium mb-1">Nivel VIP</div>
                  <div className="text-sm font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
                    {metricas.registrosProgreso > 10 ? "Leyenda" : metricas.registrosProgreso > 5 ? "Élite" : metricas.registrosProgreso > 0 ? "Pro" : "Novato"}
                  </div>
                  <div className="flex justify-center mt-1">
                    {Array.from({ length: Math.min(5, Math.floor(metricas.registrosProgreso / 2) + 1) }).map((_, i) => (
                      <Star key={i} className="w-2 h-2 text-yellow-400 fill-current animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Estado de Membresía - Diseño compacto y profesional */}
              {user.estadoPago === 'pagado' && (() => {
                const membershipInfo = getMembershipInfo(
                  user.planMembresia,
                  user.fechaExpiracionMembresia ? new Date(user.fechaExpiracionMembresia) : null
                );

                return (
                  <div className="mb-6">
                    {/* Contenedor compacto con efectos profesionales */}
                    <div className="bg-gradient-to-br from-white/15 via-white/8 to-white/5 backdrop-blur-xl rounded-2xl p-4 shadow-2xl border border-white/30 hover:shadow-emerald-500/25 transition-all duration-500 hover:scale-[1.02] relative overflow-hidden group membership-card-glow float-gentle-animation">
                      
                      {/* Efectos de glassmorphism mejorados */}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-emerald-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 via-transparent to-purple-500/5 rounded-2xl"></div>
                      
                      {/* Brillo animado */}
                      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      
                      {/* Partículas flotantes */}
                      <div className="absolute top-2 right-2 w-1 h-1 bg-emerald-400/60 rounded-full animate-ping"></div>
                      <div className="absolute bottom-3 left-3 w-1 h-1 bg-purple-400/50 rounded-full animate-pulse"></div>

                      <div className="relative z-10">
                        {/* Header compacto */}
                        <div className="text-center mb-4">
                          <h2 className="text-emerald-300 text-base font-bold drop-shadow-lg">
                            Membresía Activa
                          </h2>
                        </div>
                        
                        {/* Layout horizontal optimizado */}
                        <div className="flex items-center justify-between gap-4">
                          {/* Ícono y texto lado izquierdo */}
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg border border-emerald-300/50 flex-shrink-0 hover:scale-110 hover:rotate-3 transition-all duration-300 group-hover:shadow-emerald-500/50">
                              <CheckCircle2 className="w-6 h-6 text-white drop-shadow-lg" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-white/90 drop-shadow leading-tight">
                                Plan
                              </p>
                              <h3 className="text-lg font-black text-white drop-shadow-lg leading-tight truncate">
                                {user.planMembresia === 'mensual' ? 'Mensual' : 
                                 user.planMembresia === 'trimestral' ? 'Trimestral' : 'Semestral'}
                              </h3>
                              {user.fechaExpiracionMembresia && (
                                <div className="mt-1">
                                  <p className="text-emerald-300 text-xs font-medium drop-shadow">
                                    Válida hasta {new Date(user.fechaExpiracionMembresia).toLocaleDateString('es-MX', {
                                      day: 'numeric',
                                      month: 'numeric',
                                      year: 'numeric'
                                    })}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* Badge lado derecho - una sola columna */}
                          <div className="flex flex-col gap-2 items-center">
                            <div className={`px-4 py-3 rounded-xl font-bold text-white text-center shadow-lg border transition-all duration-300 hover:scale-110 hover:-rotate-1 min-w-[100px] badge-pulse-animation ${
                              membershipInfo.badgeColor === 'green' 
                                ? 'bg-gradient-to-br from-emerald-500 to-green-600 border-emerald-300/60 shadow-emerald-500/40 hover:shadow-emerald-500/60'
                                : membershipInfo.badgeColor === 'orange'
                                ? 'bg-gradient-to-br from-orange-500 to-amber-600 border-orange-300/60 shadow-orange-500/40 hover:shadow-orange-500/60'
                                : 'bg-gradient-to-br from-gray-500 to-gray-600 border-gray-300/60 shadow-gray-500/40'
                            }`}>
                              <div className="text-xl font-black leading-tight drop-shadow-lg">
                                {membershipInfo.daysRemaining}
                              </div>
                              <div className="text-xs font-semibold leading-tight drop-shadow opacity-95">
                                días restantes
                              </div>
                            </div>
                            
                            {/* Botón de renovación */}
                            {membershipInfo.canRenew && (
                              <Button
                                onClick={() => window.location.href = '/payment'}
                                size="sm"
                                className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white font-bold rounded-lg shadow-lg border border-purple-300/50 transition-all duration-300 hover:scale-105 text-xs px-3 py-2 hover:shadow-purple-500/50"
                              >
                                <RefreshCw className="w-3 h-3 mr-1" />
                                Renovar
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Plan pendiente de pago */}
              {user.estadoPago === 'pendiente' && (
                <div className="mb-6">
                  <Card className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl shadow-xl">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                            <Clock className="w-6 h-6 text-white animate-pulse" />
                          </div>
                          <div>
                            <p className="text-white/70 text-sm font-medium">Pago Pendiente</p>
                            <p className="text-lg font-bold text-white drop-shadow">
                              Plan {user.planMembresia === 'mensual' ? 'Mensual' : 
                                   user.planMembresia === 'trimestral' ? 'Trimestral' : 'Semestral'}
                            </p>
                            <p className="text-white/60 text-xs">
                              Completa tu pago para activar tu membresía
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Button 
                            size="sm" 
                            onClick={() => setLocation('/payment')}
                            className="bg-gradient-to-r from-purple-500 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white"
                          >
                            Pagar Ahora
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* KPIs VIP con efectos premium */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-indigo-600/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-4 hover:scale-105 transition-all duration-300 shadow-xl" style={{
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(37, 99, 235, 0.15) 50%, rgba(79, 70, 229, 0.25) 100%)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)'
                }}>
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

                <div className="bg-gradient-to-br from-purple-500/20 via-purple-600/10 to-pink-600/20 backdrop-blur-sm border border-purple-400/30 rounded-2xl p-4 hover:scale-105 transition-all duration-300 shadow-xl" style={{
                  background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.25) 0%, rgba(147, 51, 234, 0.15) 50%, rgba(236, 72, 153, 0.25) 100%)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)'
                }}>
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
                <div className="bg-gradient-to-br from-red-500/20 via-red-600/10 to-orange-600/20 backdrop-blur-sm border border-red-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group" style={{
                  background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(220, 38, 38, 0.15) 50%, rgba(234, 88, 12, 0.25) 100%)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)'
                }}>
                  <div className="w-14 h-14 bg-gradient-to-br from-red-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-red-300/50 group-hover:rotate-12 transition-transform duration-300">
                    <Weight className="w-7 h-7 text-white animate-pulse" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">
                    {metricas.pesoActual ? `${metricas.pesoActual}kg` : '--'}
                  </div>
                  <div className="text-xs text-red-200 font-medium leading-relaxed px-1">Peso Actual</div>
                  <div className="absolute inset-0 bg-gradient-to-br from-red-400/10 to-orange-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div className="bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-cyan-600/20 backdrop-blur-sm border border-blue-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:rotate-1 shadow-xl group" style={{
                  background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(37, 99, 235, 0.15) 50%, rgba(6, 182, 212, 0.25) 100%)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)'
                }}>
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg border border-blue-300/50 group-hover:rotate-12 transition-transform duration-300">
                    <Target className="w-7 h-7 text-white animate-pulse" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2 text-white drop-shadow">{metricas.progressSemanal}</div>
                  <div className="text-xs text-blue-200 font-medium leading-relaxed px-1">Registros Semanales</div>
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-cyan-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <div className="bg-gradient-to-br from-emerald-500/20 via-emerald-600/10 to-green-600/20 backdrop-blur-sm border border-emerald-400/30 rounded-2xl p-4 text-center hover:scale-105 transition-all duration-300 transform hover:-rotate-1 shadow-xl group" style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(5, 150, 105, 0.15) 50%, rgba(34, 197, 94, 0.25) 100%)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)'
                }}>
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

            <div className="bg-gradient-to-br from-slate-900/80 via-purple-900/70 to-slate-800/80 backdrop-blur-xl border border-white/30 shadow-2xl hover:shadow-cyan-500/20 transition-all duration-500 hover:scale-[1.02] rounded-3xl p-6 relative overflow-hidden">
              {/* Efectos de glassmorphism mejorados */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent rounded-3xl"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 via-transparent to-orange-500/20 rounded-3xl"></div>
              
              {/* Brillo superior más visible */}
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"></div>

              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-6">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl border-2 ${
                    tendenciaPeso.tendencia === 'disminucion' ? 'bg-gradient-to-br from-green-400 to-emerald-600 border-green-300/70' :
                    tendenciaPeso.tendencia === 'aumento' ? 'bg-gradient-to-br from-orange-400 to-red-600 border-orange-300/70' :
                    'bg-gradient-to-br from-blue-400 to-cyan-600 border-blue-300/70'
                  } hover:scale-110 transition-transform duration-300`}>
                    {tendenciaPeso.tendencia === 'disminucion' ? <TrendingDown className="w-8 h-8 text-white drop-shadow-lg" /> :
                     tendenciaPeso.tendencia === 'aumento' ? <TrendingUp className="w-8 h-8 text-white drop-shadow-lg" /> :
                     <Minus className="w-8 h-8 text-white drop-shadow-lg" />}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-2xl font-bold text-white drop-shadow-lg mb-1">Cambio de Peso</h4>
                    <p className="text-white/90 text-base font-medium drop-shadow">
                      {tendenciaPeso.tendencia === 'disminucion' ? 'Has perdido' :
                       tendenciaPeso.tendencia === 'aumento' ? 'Has ganado' :
                       'Tu peso se mantiene'} {Math.abs(parseFloat(tendenciaPeso.cambioTotal))}kg
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-4xl font-black drop-shadow-xl mb-1 ${
                      tendenciaPeso.tendencia === 'disminucion' ? 'text-green-300' :
                      tendenciaPeso.tendencia === 'aumento' ? 'text-orange-300' :
                      'text-cyan-300'
                    }`} style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>
                      {tendenciaPeso.tendencia === 'disminucion' ? '-' : tendenciaPeso.tendencia === 'aumento' ? '+' : ''}
                      {tendenciaPeso.cambioTotal}kg
                    </div>
                    <div className="text-sm text-white/80 font-semibold drop-shadow" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      {tendenciaPeso.porcentaje}% cambio
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-slate-800/60 to-slate-700/60 backdrop-blur-sm rounded-2xl p-5 border border-white/40 shadow-xl">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-semibold text-base drop-shadow" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      Progreso desde el primer registro
                    </span>
                    <span className="font-bold text-white text-lg drop-shadow" style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
                      {metricas.registrosProgreso} mediciones realizadas
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Métricas Avanzadas VIP */}
        <section className="px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <Gem className="w-5 h-5 text-purple-400 animate-pulse" />
            <h3 className="text-lg font-bold text-white drop-shadow-lg">Métricas VIP Avanzadas</h3>
            <div className="flex-1 h-px bg-gradient-to-r from-purple-400/50 to-transparent"></div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Distribución */}
            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-xl hover:shadow-blue-500/20 transition-all duration-300 hover:scale-105 vip-card-premium">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-cyan-500 rounded-xl flex items-center justify-center shadow-xl border border-blue-300/50 vip-glow-pulse">
                    <Clock className="w-6 h-6 text-white drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Distribución</span>
                    <p className="text-xs text-blue-200">Entrenamientos vs Dietas</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 bg-white/20 rounded-full h-3 overflow-hidden shadow-inner border border-white/30">
                      <div 
                        className="bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-500 h-3 rounded-full transition-all duration-1000 shadow-lg vip-shimmer"
                        style={{ 
                          width: `${metricas.rutinasActivas > 0 || metricas.dietasActivas > 0 
                            ? (metricas.rutinasActivas / (metricas.rutinasActivas + metricas.dietasActivas)) * 100 
                            : 50}%` 
                        }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-white drop-shadow">
                      {Math.round(metricas.rutinasActivas > 0 || metricas.dietasActivas > 0 
                        ? (metricas.rutinasActivas / (metricas.rutinasActivas + metricas.dietasActivas)) * 100 
                        : 50)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-blue-200 font-medium">
                      <Dumbbell className="w-3 h-3 inline mr-1" />
                      {metricas.rutinasActivas} Entrenamientos
                    </span>
                    <span className="text-purple-200 font-medium">
                      <Apple className="w-3 h-3 inline mr-1" />
                      {metricas.dietasActivas} Dietas
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actividad */}
            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-xl hover:shadow-green-500/20 transition-all duration-300 hover:scale-105 vip-card-premium">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-xl border border-green-300/50 vip-glow-pulse">
                    <Zap className="w-6 h-6 text-white animate-pulse drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Actividad</span>
                    <p className="text-xs text-green-200">Racha y Consistencia</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-white drop-shadow-lg vip-text-glow">
                      {realTimeStats.rachaActual}
                    </p>
                    <p className="text-xs text-green-200 font-medium">
                      {realTimeStats.rachaActual === 1 ? 'día consecutivo' : 
                       realTimeStats.rachaActual > 1 ? 'días consecutivos' : 'sin actividad reciente'}
                    </p>
                  </div>
                  {realTimeStats.rachaActual > 0 && (
                    <div className="flex justify-center">
                      {Array.from({ length: Math.min(5, realTimeStats.rachaActual) }).map((_, i) => (
                        <Flame key={i} className="w-4 h-4 text-orange-400 animate-pulse mx-0.5" style={{ animationDelay: `${i * 0.2}s` }} />
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Planes Activos */}
            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-xl hover:shadow-yellow-500/20 transition-all duration-300 hover:scale-105 vip-card-premium">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center shadow-xl border border-yellow-300/50 vip-glow-pulse">
                    <Star className="w-6 h-6 text-white vip-particle-float drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Planes Activos</span>
                    <p className="text-xs text-yellow-200">Programas Asignados</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-white drop-shadow-lg vip-text-glow">
                      {metricas.rutinasActivas + metricas.dietasActivas}
                    </p>
                    <p className="text-xs text-yellow-200 font-medium">
                      {metricas.rutinasActivas + metricas.dietasActivas > 0 ? 'planes en ejecución' : 'sin asignaciones activas'}
                    </p>
                  </div>
                  {(metricas.rutinasActivas + metricas.dietasActivas) > 0 && (
                    <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 backdrop-blur-sm rounded-lg p-2 border border-yellow-400/30">
                      <div className="flex justify-between text-xs">
                        <span className="text-yellow-200">Estado:</span>
                        <span className="font-bold text-white flex items-center gap-1">
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                          Activo
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Registros de Progreso */}
            <Card className="bg-gradient-to-br from-white/10 via-white/5 to-transparent backdrop-blur-xl border border-white/20 shadow-xl hover:shadow-red-500/20 transition-all duration-300 hover:scale-105 vip-card-premium">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-400 to-pink-500 rounded-xl flex items-center justify-center shadow-xl border border-red-300/50 vip-glow-pulse">
                    <Activity className="w-6 h-6 text-white animate-pulse drop-shadow-lg" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-bold text-white drop-shadow">Registros</span>
                    <p className="text-xs text-red-200">Mediciones Guardadas</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-white drop-shadow-lg vip-text-glow">
                      {metricas.registrosProgreso}
                    </p>
                    <p className="text-xs text-red-200 font-medium">
                      {metricas.registrosProgreso === 1 ? 'medición realizada' :
                       metricas.registrosProgreso > 1 ? 'mediciones realizadas' : 'sin mediciones'}
                    </p>
                  </div>
                  {metricas.registrosProgreso > 0 && (
                    <div className="bg-gradient-to-r from-red-500/20 to-pink-500/20 backdrop-blur-sm rounded-lg p-2 border border-red-400/30">
                      <div className="flex justify-between text-xs">
                        <span className="text-red-200">Frecuencia:</span>
                        <span className="font-bold text-white">
                          {metricas.registrosProgreso > 5 ? 'Alta' : metricas.registrosProgreso > 2 ? 'Media' : 'Baja'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>


      </main>

      <BottomNavigation currentPath="/" />
    </div>
  );
}