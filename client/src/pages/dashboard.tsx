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
  Minus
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
    queryKey: ["/api/dietas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 10000
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas/usuario", user.id],
    enabled: !!user.id,
    refetchInterval: 10000
  });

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
                  {metricas.ultimaActividad && (
                    <p className="text-blue-200/70 text-xs">
                      Última actividad: {formatDistanceToNow(metricas.ultimaActividad, { addSuffix: true, locale: es })}
                    </p>
                  )}
                </div>
                <div className="flex-shrink-0 text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mb-2 shadow-lg transform rotate-3 hover:rotate-0 transition-transform duration-300 mx-auto">
                    <Trophy className="w-8 h-8 text-white drop-shadow-sm" />
                  </div>
                  <div className="text-xs text-blue-200 font-medium mb-1">Nivel</div>
                  <div className="text-sm font-bold text-yellow-300">
                    {metricas.registrosProgreso > 5 ? "Avanzado" : metricas.registrosProgreso > 0 ? "Activo" : "Principiante"}
                  </div>
                </div>
              </div>

              {/* Estadísticas rápidas mejoradas */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 to-green-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Apple className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{metricas.dietasActivas}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Planes Nutricionales</div>
                </div>

                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Dumbbell className="w-6 h-6 text-white" />
                  </div>
                  <div className="text-xl font-bold leading-tight mb-2">{metricas.rutinasActivas}</div>
                  <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Rutinas Activas</div>
                </div>

                {metricas.pesoActual && (
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-violet-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      {metricas.tendenciaPeso === 'aumento' && <ArrowUp className="w-6 h-6 text-white" />}
                      {metricas.tendenciaPeso === 'disminucion' && <ArrowDown className="w-6 h-6 text-white" />}
                      {metricas.tendenciaPeso === 'mantenimiento' && <Minus className="w-6 h-6 text-white" />}
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2">{metricas.pesoActual}kg</div>
                    <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">
                      {metricas.cambiopeso !== 0 && (
                        <span className={metricas.cambiopeso < 0 ? "text-emerald-300" : "text-amber-300"}>
                          {metricas.cambiopeso > 0 ? "+" : ""}{metricas.cambiopeso.toFixed(1)}kg
                        </span>
                      )}
                      {metricas.cambiopeso === 0 && "Peso actual"}
                    </div>
                  </div>
                )}

                {!metricas.pesoActual && (
                  <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-center border border-white/10 hover:bg-white/20 transition-all duration-300 transform hover:scale-105">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-violet-500 rounded-xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                      <Star className="w-6 h-6 text-white" />
                    </div>
                    <div className="text-xl font-bold leading-tight mb-2">{metricas.registrosProgreso}</div>
                    <div className="text-xs text-blue-100 font-medium leading-relaxed px-1">Registros</div>
                  </div>
                )}
              </div>
            </div>

            {/* Elementos decorativos */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-2xl"></div>
            <div className="absolute top-1/2 right-8 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
            <div className="absolute top-1/3 right-16 w-1 h-1 bg-white/50 rounded-full animate-pulse delay-1000"></div>
          </div>
        </section>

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
              onClick={() => setLocation("/user/coach")}
              className="h-20 bg-white border-2 border-orange-200 text-orange-700 rounded-2xl shadow-lg hover:shadow-xl flex flex-col items-center justify-center gap-2 transform hover:scale-105 transition-all duration-300 hover:border-orange-400 hover:bg-orange-50 p-3"
            >
              <Award className="w-6 h-6" />
              <span className="text-sm font-bold leading-tight text-center">Mi Entrenador</span>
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