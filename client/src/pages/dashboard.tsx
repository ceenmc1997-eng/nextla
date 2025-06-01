
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import DailyMotivation from "@/components/daily-motivation";
import TodaySchedule from "@/components/today-schedule";
import QuickStats from "@/components/quick-stats";
import ActiveWorkout from "@/components/active-workout";
import MyWorkouts from "@/components/my-workouts";
import ProgressChart from "@/components/progress-chart";
import NutritionPlan from "@/components/nutrition-plan";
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
      current: metrics.weekProgress > 0 ? Math.ceil(metrics.weekProgress / 14.3) : 0, // Aproximación de días basada en progreso semanal
      target: 7,
      color: "bg-purple-500"
    });

    return goals.slice(0, 3); // Máximo 3 objetivos
  };

  const weeklyGoals = getWeeklyGoals();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Hero Section Motivacional */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 rounded-3xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold mb-2">
                    {getGreeting()}, {user.nombre.split(' ')[0]}! 
                  </h1>
                  <p className="text-blue-100 text-lg">
                    {getMotivationalMessage()}
                  </p>
                </div>
                <div className="text-right">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-2">
                    <Trophy className="w-8 h-8 text-yellow-300" />
                  </div>
                  <div className="text-xs text-blue-100">Nivel Fitness</div>
                  <div className="text-lg font-bold">
                    {metrics.registrosProgreso > 0 ? "Activo" : "Principiante"}
                  </div>
                </div>
              </div>

              {/* Progreso de la semana */}
              <div className="bg-white/10 rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Progreso Semanal</span>
                  <span className="text-sm">{metrics.weekProgress}%</span>
                </div>
                <div className="w-full h-3 bg-white/20 rounded-full">
                  <div 
                    className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 rounded-full transition-all duration-500"
                    style={{ width: `${metrics.weekProgress}%` }}
                  ></div>
                </div>
              </div>

              {/* Estadísticas rápidas */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/10 rounded-xl p-3 text-center">
                  <div className="w-8 h-8 bg-green-400 rounded-lg flex items-center justify-center mx-auto mb-2">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-xl font-bold">{metrics.rutinasCompletadas}</div>
                  <div className="text-xs text-blue-100">Entrenamientos</div>
                </div>
                
                {metrics.pesoActual && (
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <div className="w-8 h-8 bg-blue-400 rounded-lg flex items-center justify-center mx-auto mb-2">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div className="text-xl font-bold">{metrics.pesoActual}kg</div>
                    <div className="text-xs text-blue-100">
                      {metrics.cambiopeso !== 0 && (
                        <span className={metrics.cambiopeso < 0 ? "text-green-300" : "text-yellow-300"}>
                          {metrics.cambiopeso > 0 ? "+" : ""}{metrics.cambiopeso.toFixed(1)}kg
                        </span>
                      )}
                      {metrics.cambiopeso === 0 && "Peso actual"}
                    </div>
                  </div>
                )}

                <div className="bg-white/10 rounded-xl p-3 text-center">
                  <div className="w-8 h-8 bg-purple-400 rounded-lg flex items-center justify-center mx-auto mb-2">
                    <Star className="w-5 h-5 text-white" />
                  </div>
                  <div className="text-xl font-bold">{metrics.registrosProgreso}</div>
                  <div className="text-xs text-blue-100">Registros</div>
                </div>
              </div>
            </div>
            
            {/* Elementos decorativos */}
            <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
              <div className="w-full h-full bg-gradient-to-br from-white to-transparent rounded-full"></div>
            </div>
          </div>
        </section>

        {/* Objetivos de la Semana */}
        {weeklyGoals.length > 0 && (
          <section className="px-4 py-2">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Target className="w-5 h-5 mr-2 text-purple-600" />
              Objetivos de la Semana
            </h3>
            <div className="space-y-3">
              {weeklyGoals.map((goal, index) => {
                const Icon = goal.icon;
                const progress = Math.min((goal.current / goal.target) * 100, 100);
                const isCompleted = goal.current >= goal.target;
                
                return (
                  <Card key={index} className="border-l-4 border-purple-500 shadow-lg">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 ${goal.color} rounded-xl flex items-center justify-center`}>
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">{goal.title}</h4>
                            <p className="text-sm text-gray-500">
                              {goal.current} de {goal.target}
                            </p>
                          </div>
                        </div>
                        {isCompleted && (
                          <Badge className="bg-green-500 text-white">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Completado
                          </Badge>
                        )}
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded-full">
                        <div 
                          className={`h-full ${goal.color} rounded-full transition-all duration-500`}
                          style={{ width: `${progress}%` }}
                        ></div>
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
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-yellow-600" />
            Acciones Rápidas
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <Button 
              onClick={() => setLocation("/user/routines")}
              className="h-16 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-2xl shadow-lg flex flex-col items-center justify-center space-y-1"
            >
              <Dumbbell className="w-6 h-6" />
              <span className="text-sm font-semibold">Entrenar</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/progress")}
              variant="outline"
              className="h-16 border-2 border-purple-500 text-purple-600 rounded-2xl shadow-lg flex flex-col items-center justify-center space-y-1 bg-white"
            >
              <Target className="w-6 h-6" />
              <span className="text-sm font-semibold">Progreso</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/nutrition")}
              variant="outline"
              className="h-16 border-2 border-green-500 text-green-600 rounded-2xl shadow-lg flex flex-col items-center justify-center space-y-1 bg-white"
            >
              <Heart className="w-6 h-6" />
              <span className="text-sm font-semibold">Nutrición</span>
            </Button>
            
            <Button 
              onClick={() => setLocation("/user/coach")}
              variant="outline"
              className="h-16 border-2 border-orange-500 text-orange-600 rounded-2xl shadow-lg flex flex-col items-center justify-center space-y-1 bg-white"
            >
              <Award className="w-6 h-6" />
              <span className="text-sm font-semibold">Entrenador</span>
            </Button>
          </div>
        </section>

        {/* Componentes existentes */}
        <TodaySchedule userId={user.id} onStartWorkout={() => setActiveWorkout(true)} />
        
        <QuickStats userId={user.id} />
        
        {activeWorkout && (
          <ActiveWorkout 
            onClose={() => setActiveWorkout(false)}
            onPause={() => {}}
          />
        )}
        
        <MyWorkouts userId={user.id} onStartWorkout={() => setActiveWorkout(true)} />
        
        {/* Mini preview del progreso */}
        {metrics.registrosProgreso > 0 && (
          <section className="px-4 py-2">
            <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Tu Progreso</h4>
                      <p className="text-sm text-gray-600">
                        {metrics.registrosProgreso} registro{metrics.registrosProgreso !== 1 ? 's' : ''} realizados
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setLocation("/user/progress")}
                    className="border-green-500 text-green-600 hover:bg-green-500 hover:text-white"
                  >
                    Ver detalles
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
        
        <NutritionPlan userId={user.id} />
      </main>

      <BottomNavigation currentPath="/" />
    </div>
  );
}
