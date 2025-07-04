
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import MobileHeader from "@/components/mobile-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  Users, 
  Dumbbell, 
  Apple, 
  Calendar, 
  BarChart3, 
  Plus, 
  TrendingUp,
  Clock,
  Target,
  Award,
  Activity,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Settings,
  UserPlus,
  PieChart,
  Zap,
  Star,
  Timer
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { StripeIncomeStats } from "@/components/stripe-income-stats";

export default function TrainerDashboardSimple() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [realTimeStats, setRealTimeStats] = useState({
    rutinasCreadas: 0,
    dietasCreadas: 0,
    ejerciciosTotal: 0,
    clientesActivos: 0,
    clientesPendientes: 0,
    rutinasAsignadas: 0,
    dietasAsignadas: 0,
    categoriasTotal: 0
  });

  // WebSocket para datos en tiempo real
  const { isConnected, lastMessage } = useWebSocket(user?.id);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // Queries para datos en tiempo real del dashboard con manejo de errores
  const { data: usuarios = [], isError: usuariosError, error: usuariosErrorMsg } = useQuery({
    queryKey: ["/api/usuarios"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: rutinas = [], isError: rutinasError, error: rutinasErrorMsg } = useQuery({
    queryKey: ["/api/rutinas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: ejercicios = [], isError: ejerciciosError, error: ejerciciosErrorMsg } = useQuery({
    queryKey: ["/api/ejercicios"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: categorias = [], isError: categoriasError, error: categoriasErrorMsg } = useQuery({
    queryKey: ["/api/categorias"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: dietas = [], isError: dietasError, error: dietasErrorMsg } = useQuery({
    queryKey: ["/api/dietas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: rutinasAsignadas = [], isError: rutinasAsignadasError, error: rutinasAsignadasErrorMsg } = useQuery({
    queryKey: ["/api/rutinas-asignadas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: dietasAsignadas = [], isError: dietasAsignadasError, error: dietasAsignadasErrorMsg } = useQuery({
    queryKey: ["/api/dietas-asignadas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  // Log errors when they occur
  useEffect(() => {
    if (usuariosError) console.error("Error fetching usuarios:", usuariosErrorMsg);
  }, [usuariosError, usuariosErrorMsg]);

  useEffect(() => {
    if (rutinasError) console.error("Error fetching rutinas:", rutinasErrorMsg);
  }, [rutinasError, rutinasErrorMsg]);

  useEffect(() => {
    if (ejerciciosError) console.error("Error fetching ejercicios:", ejerciciosErrorMsg);
  }, [ejerciciosError, ejerciciosErrorMsg]);

  useEffect(() => {
    if (categoriasError) console.error("Error fetching categorias:", categoriasErrorMsg);
  }, [categoriasError, categoriasErrorMsg]);

  useEffect(() => {
    if (dietasError) console.error("Error fetching dietas:", dietasErrorMsg);
  }, [dietasError, dietasErrorMsg]);

  useEffect(() => {
    if (rutinasAsignadasError) console.error("Error fetching rutinas asignadas:", rutinasAsignadasErrorMsg);
  }, [rutinasAsignadasError, rutinasAsignadasErrorMsg]);

  useEffect(() => {
    if (dietasAsignadasError) console.error("Error fetching dietas asignadas:", dietasAsignadasErrorMsg);
  }, [dietasAsignadasError, dietasAsignadasErrorMsg]);

  

  // Calcular datos reales solo con información activa
  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario' && u.registroCompleto) : [];
  
  // Calcular nuevos clientes de las últimas 24 horas
  const ahora = new Date();
  const hace24Horas = new Date(ahora.getTime() - 24 * 60 * 60 * 1000);
  const clientesUltimas24h = Array.isArray(usuarios) ? usuarios.filter((u: any) => {
    if (u.rol !== 'usuario' || !u.createdAt) return false;
    const fechaRegistro = new Date(u.createdAt);
    return fechaRegistro >= hace24Horas;
  }) : [];
  
  // Las asignaciones ya vienen filtradas como activas desde el backend
  const rutinasActivasAsignadas = Array.isArray(rutinasAsignadas) ? rutinasAsignadas : [];
  const dietasActivasAsignadas = Array.isArray(dietasAsignadas) ? dietasAsignadas : [];

  // Actualizar estadísticas en tiempo real solo con datos verificados
  useEffect(() => {
    try {
      // Calcular categorías únicas basándose en ejercicios existentes
      const categoriasUnicas = Array.isArray(ejercicios) ? 
        new Set(ejercicios.filter((ej: any) => ej.categoria && ej.categoria.trim() !== '').map((ej: any) => ej.categoria)).size : 0;
      
      setRealTimeStats({
        rutinasCreadas: Array.isArray(rutinas) ? rutinas.length : 0,
        dietasCreadas: Array.isArray(dietas) ? dietas.length : 0,
        ejerciciosTotal: Array.isArray(ejercicios) ? ejercicios.length : 0,
        clientesActivos: clientesActivos.length,
        clientesPendientes: clientesUltimas24h.length,
        rutinasAsignadas: rutinasActivasAsignadas.length,
        dietasAsignadas: dietasActivasAsignadas.length,
        categoriasTotal: categoriasUnicas > 0 ? categoriasUnicas : (Array.isArray(categorias) ? categorias.length : 0)
      });
    } catch (error) {
      console.error("Error updating real-time stats:", error);
    }
  }, [usuarios, rutinas, ejercicios, categorias, dietas, rutinasAsignadas, dietasAsignadas, clientesActivos.length, clientesUltimas24h.length, rutinasActivasAsignadas.length, dietasActivasAsignadas.length]);

  // Efecto para manejar mensajes del WebSocket
  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage.data);
        if (data.type === 'trainer_stats_update') {
          setRealTimeStats(prev => ({
            ...prev,
            ...data.stats
          }));
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage]);

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header Principal */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold mb-2">¡Hola, Entrenador!</h1>
                  <p className="text-blue-100">Panel de Entrenador Personal</p>
                  <p className="text-sm text-blue-200 mt-1">Bienvenido a tu dashboard profesional</p>
                </div>
                <div className="flex items-center space-x-3">
                  <Avatar className="w-12 h-12 border-2 border-white border-opacity-20">
                    <AvatarFallback className="bg-white bg-opacity-20 text-white font-bold">
                      {user.nombre?.charAt(0)?.toUpperCase() || 'E'}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>

              {/* KPIs Principales */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Clientes Activos</p>
                      <p className="text-xl font-bold">{realTimeStats.clientesActivos}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Nuevos Clientes</p>
                      <p className="text-xl font-bold">{realTimeStats.clientesPendientes}</p>
                      <p className="text-xs opacity-75">últimas 24h</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
              <Award className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* Estadísticas Principales */}
        <section className="px-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Rutinas</p>
                    <p className="text-2xl font-bold text-blue-600">{realTimeStats.rutinasCreadas}</p>
                    <p className="text-xs text-green-600 flex items-center mt-1">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {realTimeStats.rutinasAsignadas} asignadas
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Dumbbell className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Dietas</p>
                    <p className="text-2xl font-bold text-green-600">{realTimeStats.dietasCreadas}</p>
                    <p className="text-xs text-green-600 flex items-center mt-1">
                      <Target className="w-3 h-3 mr-1" />
                      {realTimeStats.dietasAsignadas} activas
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <Apple className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Ejercicios</p>
                    <p className="text-2xl font-bold text-purple-600">{realTimeStats.ejerciciosTotal}</p>
                    <p className="text-xs text-purple-600 flex items-center mt-1">
                      <Activity className="w-3 h-3 mr-1" />
                      biblioteca activa
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Target className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            
          </div>
        </section>

        {/* Estadísticas de Ingresos - Stripe */}
        <StripeIncomeStats />

        {/* Métricas Avanzadas */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Métricas Avanzadas</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                    <PieChart className="w-5 h-5 text-indigo-600" />
                  </div>
                  <span className="text-xs text-indigo-600 font-medium">Distribución</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Rutinas vs Dietas</h4>
                <div className="flex items-center space-x-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-indigo-600 h-2 rounded-full" 
                      style={{ 
                        width: `${realTimeStats.rutinasCreadas + realTimeStats.dietasCreadas > 0 ? 
                          (realTimeStats.rutinasCreadas / (realTimeStats.rutinasCreadas + realTimeStats.dietasCreadas)) * 100 : 50}%` 
                      }}
                    ></div>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {realTimeStats.rutinasCreadas}R / {realTimeStats.dietasCreadas}D
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Star className="w-5 h-5 text-yellow-600" />
                  </div>
                  <span className="text-xs text-yellow-600 font-medium">Eficiencia</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Tasa de Asignación</h4>
                <p className="text-2xl font-bold text-gray-900">
                  {realTimeStats.rutinasCreadas > 0 ? 
                    Math.round((realTimeStats.rutinasAsignadas / realTimeStats.rutinasCreadas) * 100) : 0}%
                </p>
                <p className="text-xs text-gray-500 mt-1">rutinas asignadas</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5 text-emerald-600" />
                  </div>
                  <span className="text-xs text-emerald-600 font-medium">Actividad</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Clientes Activos</h4>
                <p className="text-2xl font-bold text-gray-900">
                  {realTimeStats.clientesActivos + realTimeStats.clientesPendientes > 0 ? 
                    Math.round((realTimeStats.clientesActivos / (realTimeStats.clientesActivos + realTimeStats.clientesPendientes)) * 100) : 0}%
                </p>
                <p className="text-xs text-gray-500 mt-1">registro completo</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-rose-100 rounded-lg flex items-center justify-center">
                    <Timer className="w-5 h-5 text-rose-600" />
                  </div>
                  <span className="text-xs text-rose-600 font-medium">Actividad</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Asignaciones Activas</h4>
                <p className="text-2xl font-bold text-gray-900">
                  {realTimeStats.rutinasAsignadas + realTimeStats.dietasAsignadas}
                </p>
                <p className="text-xs text-gray-500 mt-1">planes activos totales</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Accesos Rápidos */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Accesos Rápidos</h3>
          <div className="grid grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2 bg-white shadow-sm hover:shadow-md transition-all"
              onClick={() => setLocation("/trainer/users")}
            >
              <Users className="h-6 w-6 text-blue-600" />
              <span className="text-sm font-medium">Gestionar Usuarios</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2 bg-white shadow-sm hover:shadow-md transition-all"
              onClick={() => setLocation("/trainer/nutrition")}
            >
              <Apple className="h-6 w-6 text-green-600" />
              <span className="text-sm font-medium">Dietas</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2 bg-white shadow-sm hover:shadow-md transition-all"
              onClick={() => setLocation("/trainer/routines")}
            >
              <Dumbbell className="h-6 w-6 text-purple-600" />
              <span className="text-sm font-medium">Rutinas</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2 bg-white shadow-sm hover:shadow-md transition-all"
              onClick={() => setLocation("/trainer/progress")}
            >
              <BarChart3 className="h-6 w-6 text-orange-600" />
              <span className="text-sm font-medium">Progreso</span>
            </Button>
          </div>
        </section>

        {/* Estado de conexión WebSocket */}
        {isConnected && (
          <section className="px-4 py-2">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-green-700">Conectado en tiempo real</span>
                <Badge variant="outline" className="ml-auto text-xs text-green-700 border-green-300">
                  Datos actualizados
                </Badge>
              </div>
            </div>
          </section>
        )}

        {/* Resumen de Actividad - Estadísticas Reales Activas */}
        <section className="px-4 py-4">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Clock className="w-5 h-5 mr-2 text-blue-600" />
                Resumen de Actividad Real
              </CardTitle>
              <CardDescription className="text-sm text-gray-600">
                Estadísticas en tiempo real de contenido activo asignado
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center justify-center mb-2">
                    <Dumbbell className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{realTimeStats.rutinasAsignadas}</p>
                  <p className="text-xs text-gray-500">Rutinas en Ejecución</p>
                  <p className="text-xs text-blue-600 mt-1">
                    {realTimeStats.clientesActivos > 0 ? 
                      Math.round((realTimeStats.rutinasAsignadas / realTimeStats.clientesActivos) * 100) : 0}% cobertura
                  </p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-center mb-2">
                    <Apple className="w-4 h-4 text-green-600" />
                  </div>
                  <p className="text-2xl font-bold text-green-600">{realTimeStats.dietasAsignadas}</p>
                  <p className="text-xs text-gray-500">Planes Nutricionales Activos</p>
                  <p className="text-xs text-green-600 mt-1">
                    {realTimeStats.clientesActivos > 0 ? 
                      Math.round((realTimeStats.dietasAsignadas / realTimeStats.clientesActivos) * 100) : 0}% cobertura
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
                  <p className="text-lg font-bold text-purple-600">{realTimeStats.clientesActivos}</p>
                  <p className="text-xs text-gray-500">Clientes con Seguimiento</p>
                </div>
                <div className="text-center p-2 bg-orange-50 rounded-lg border border-orange-200">
                  <p className="text-lg font-bold text-orange-600">
                    {realTimeStats.rutinasAsignadas + realTimeStats.dietasAsignadas}
                  </p>
                  <p className="text-xs text-gray-500">Planes Activos Total</p>
                </div>
                <div className="text-center p-2 bg-indigo-50 rounded-lg border border-indigo-200">
                  <p className="text-lg font-bold text-indigo-600">
                    {realTimeStats.clientesActivos > 0 ? 
                      ((realTimeStats.rutinasAsignadas + realTimeStats.dietasAsignadas) / realTimeStats.clientesActivos).toFixed(1) : '0'}
                  </p>
                  <p className="text-xs text-gray-500">Planes por Cliente</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Métricas Detalladas de Contenido */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Análisis de Contenido</h3>
          <div className="space-y-4">
            
            {/* Métricas de Ejercicios Activos */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-md flex items-center">
                  <Target className="w-4 h-4 mr-2 text-purple-600" />
                  Biblioteca de Ejercicios Activos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <p className="text-xl font-bold text-purple-600">{realTimeStats.ejerciciosTotal}</p>
                    <p className="text-xs text-gray-500">Ejercicios Disponibles</p>
                    <p className="text-xs text-purple-600 mt-1">en uso activo</p>
                  </div>
                  <div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <p className="text-xl font-bold text-purple-600">{realTimeStats.categoriasTotal}</p>
                    <p className="text-xs text-gray-500">Categorías con Contenido</p>
                    <p className="text-xs text-purple-600 mt-1">activas</p>
                  </div>
                  <div className="text-center p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <p className="text-xl font-bold text-purple-600">
                      {realTimeStats.rutinasAsignadas > 0 && realTimeStats.ejerciciosTotal > 0 ? 
                        Math.round((realTimeStats.ejerciciosTotal / realTimeStats.rutinasAsignadas) * 10) / 10 : 0}
                    </p>
                    <p className="text-xs text-gray-500">Ejercicios/Rutina</p>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Diversidad de contenido activo</span>
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className="bg-purple-600 h-2 rounded-full" 
                          style={{ 
                            width: `${realTimeStats.categoriasTotal > 0 ? 
                              Math.min(100, (realTimeStats.categoriasTotal / 8) * 100) : 0}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-purple-600 font-medium">
                        {realTimeStats.categoriasTotal > 0 ? 
                          Math.min(100, Math.round((realTimeStats.categoriasTotal / 8) * 100)) : 0}%
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Uso efectivo: {realTimeStats.rutinasAsignadas} rutinas con {realTimeStats.ejerciciosTotal} ejercicios
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Métricas de Gestión Nutricional Activa */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-md flex items-center">
                  <Apple className="w-4 h-4 mr-2 text-green-600" />
                  Gestión Nutricional Activa
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center p-2 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-xl font-bold text-green-600">{realTimeStats.dietasAsignadas}</p>
                    <p className="text-xs text-gray-500">Planes en Ejecución</p>
                    <p className="text-xs text-green-600 mt-1">activos ahora</p>
                  </div>
                  <div className="text-center p-2 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-xl font-bold text-green-600">
                      {realTimeStats.clientesActivos > 0 ? 
                        Math.round((realTimeStats.dietasAsignadas / realTimeStats.clientesActivos) * 100) : 0}%
                    </p>
                    <p className="text-xs text-gray-500">Cobertura Nutricional</p>
                    <p className="text-xs text-green-600 mt-1">clientes activos</p>
                  </div>
                  <div className="text-center p-2 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-xl font-bold text-green-600">
                      {realTimeStats.dietasAsignadas > 0 ? 
                        Math.round((realTimeStats.clientesActivos / realTimeStats.dietasAsignadas) * 10) / 10 : 0}
                    </p>
                    <p className="text-xs text-gray-500">Clientes/Plan</p>
                    <p className="text-xs text-green-600 mt-1">ratio activo</p>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Efectividad del seguimiento</span>
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ 
                            width: `${realTimeStats.clientesActivos > 0 ? 
                              Math.min(100, (realTimeStats.dietasAsignadas / realTimeStats.clientesActivos) * 100) : 0}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-green-600 font-medium">
                        {realTimeStats.clientesActivos > 0 ? 
                          Math.min(100, Math.round((realTimeStats.dietasAsignadas / realTimeStats.clientesActivos) * 100)) : 0}%
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {realTimeStats.dietasAsignadas} planes nutricionales monitoreando {realTimeStats.clientesActivos} clientes
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Indicadores de Rendimiento Activo */}
            <Card className="bg-white shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-md flex items-center">
                  <Award className="w-4 h-4 mr-2 text-orange-600" />
                  Indicadores de Rendimiento Activo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-2 bg-orange-50 rounded-lg border border-orange-200">
                    <div className="flex items-center">
                      <Activity className="w-4 h-4 text-orange-600 mr-2" />
                      <span className="text-sm font-medium text-gray-700">Eficiencia de Asignación</span>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-orange-600">
                        {(realTimeStats.rutinasCreadas + realTimeStats.dietasCreadas) > 0 ? 
                          Math.round(((realTimeStats.rutinasAsignadas + realTimeStats.dietasAsignadas) / 
                            (realTimeStats.rutinasCreadas + realTimeStats.dietasCreadas)) * 100) : 0}%
                      </p>
                      <p className="text-xs text-gray-500">contenido en uso</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center">
                      <TrendingUp className="w-4 h-4 text-blue-600 mr-2" />
                      <span className="text-sm font-medium text-gray-700">Intensidad de Seguimiento</span>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-blue-600">
                        {realTimeStats.clientesActivos > 0 ? 
                          ((realTimeStats.rutinasAsignadas + realTimeStats.dietasAsignadas) / realTimeStats.clientesActivos).toFixed(1) : '0.0'}
                      </p>
                      <p className="text-xs text-gray-500">planes activos/cliente</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-2 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="flex items-center">
                      <Target className="w-4 h-4 text-purple-600 mr-2" />
                      <span className="text-sm font-medium text-gray-700">Factor de Utilización</span>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-purple-600">
                        {realTimeStats.ejerciciosTotal > 0 && realTimeStats.rutinasAsignadas > 0 ? 
                          Math.round((realTimeStats.rutinasAsignadas / (realTimeStats.ejerciciosTotal / 10)) * 100) : 0}%
                      </p>
                      <p className="text-xs text-gray-500">aprovechamiento biblioteca</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}
