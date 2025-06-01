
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
import { 
  Trophy, 
  Target, 
  Calendar, 
  Flame, 
  TrendingUp, 
  Clock,
  Heart,
  Award,
  CheckCircle2,
  Zap,
  Star,
  Dumbbell
} from "lucide-react";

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
          <div className="grid grid-cols-2 gap-4">
            <Button 
              onClick={() => setLocation("/user/routines")}
              className="h-28 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white rounded-3xl shadow-xl hover:shadow-2xl flex flex-col items-center justify-center gap-4 border-0 transform hover:scale-105 transition-all duration-300 relative overflow-hidden p-4"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <Dumbbell className="w-8 h-8 relative z-10" />
              <span className="text-base font-bold relative z-10 leading-tight text-center">Entrenar</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/progress")}
              className="h-28 bg-white border-2 border-purple-200 text-purple-700 rounded-3xl shadow-xl hover:shadow-2xl flex flex-col items-center justify-center gap-4 transform hover:scale-105 transition-all duration-300 hover:border-purple-400 hover:bg-purple-50 p-4"
            >
              <Target className="w-8 h-8" />
              <span className="text-base font-bold leading-tight text-center">Progreso</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/nutrition")}
              className="h-28 bg-white border-2 border-emerald-200 text-emerald-700 rounded-3xl shadow-xl hover:shadow-2xl flex flex-col items-center justify-center gap-4 transform hover:scale-105 transition-all duration-300 hover:border-emerald-400 hover:bg-emerald-50 p-4"
            >
              <Heart className="w-8 h-8" />
              <span className="text-base font-bold leading-tight text-center">Nutrición</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/coach")}
              className="h-28 bg-white border-2 border-orange-200 text-orange-700 rounded-3xl shadow-xl hover:shadow-2xl flex flex-col items-center justify-center gap-4 transform hover:scale-105 transition-all duration-300 hover:border-orange-400 hover:bg-orange-50 p-4"
            >
              <Award className="w-8 h-8" />
              <span className="text-base font-bold leading-tight text-center">Entrenador</span>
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
        
        {/* Mini preview del progreso */}
        {metrics.registrosProgreso > 0 && (
          <section className="px-4 py-4">
            <Card className="bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-5 flex-1 min-w-0">
                    <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0">
                      <TrendingUp className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 min-w-0 py-2">
                      <h4 className="font-bold text-slate-900 text-xl leading-tight mb-2">Tu Progreso</h4>
                      <p className="text-base text-slate-600 font-medium leading-relaxed">
                        {metrics.registrosProgreso} registro{metrics.registrosProgreso !== 1 ? 's' : ''} realizados
                      </p>
                    </div>
                  </div>
                  <Button 
                    onClick={() => setLocation("/user/progress")}
                    className="bg-gradient-to-r from-emerald-600 to-green-700 text-white px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 border-0 flex-shrink-0 ml-4"
                  >
                    <span className="font-semibold text-sm">Ver detalles</span>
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
