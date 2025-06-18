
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
  Bell,
  UserPlus,
  PieChart,
  Zap,
  Star,
  Timer
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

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
    categoriasTotal: 0,
    sesionesCompletadas: 0,
    progresoPromedio: 0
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

  // Queries para datos en tiempo real del dashboard
  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: categorias = [] } = useQuery({
    queryKey: ["/api/categorias"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: dietas = [] } = useQuery({
    queryKey: ["/api/dietas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: rutinasAsignadas = [] } = useQuery({
    queryKey: ["/api/rutinas-asignadas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: dietasAsignadas = [] } = useQuery({
    queryKey: ["/api/dietas-asignadas"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: sesiones = [] } = useQuery({
    queryKey: ["/api/sesiones"],
    refetchInterval: 5000,
    enabled: !!user && user.rol === "entrenador"
  });

  // Calcular datos reales
  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario' && u.registroCompleto) : [];
  const clientesPendientes = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario' && !u.registroCompleto) : [];
  const rutinasActivasAsignadas = Array.isArray(rutinasAsignadas) ? rutinasAsignadas.filter((r: any) => r.activa) : [];
  const dietasActivasAsignadas = Array.isArray(dietasAsignadas) ? dietasAsignadas.filter((d: any) => d.activa) : [];
  const sesionesCompletadas = Array.isArray(sesiones) ? sesiones.filter((s: any) => s.completada) : [];

  // Actualizar estadísticas en tiempo real
  useEffect(() => {
    setRealTimeStats({
      rutinasCreadas: Array.isArray(rutinas) ? rutinas.length : 0,
      dietasCreadas: Array.isArray(dietas) ? dietas.length : 0,
      ejerciciosTotal: Array.isArray(ejercicios) ? ejercicios.length : 0,
      clientesActivos: clientesActivos.length,
      clientesPendientes: clientesPendientes.length,
      rutinasAsignadas: rutinasActivasAsignadas.length,
      dietasAsignadas: dietasActivasAsignadas.length,
      categoriasTotal: Array.isArray(categorias) ? categorias.length : 0,
      sesionesCompletadas: sesionesCompletadas.length,
      progresoPromedio: sesionesCompletadas.length > 0 ? Math.round((sesionesCompletadas.length / (Array.isArray(sesiones) ? sesiones.length : 1)) * 100) : 0
    });
  }, [usuarios, rutinas, ejercicios, categorias, dietas, rutinasAsignadas, dietasAsignadas, sesiones]);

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
                  <div className="relative">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-white hover:bg-white hover:bg-opacity-20"
                    >
                      <Bell className="w-5 h-5" />
                    </Button>
                  </div>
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
                      {realTimeStats.categoriasTotal} categorías
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <Target className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Progreso</p>
                    <p className="text-2xl font-bold text-orange-600">{realTimeStats.progresoPromedio}%</p>
                    <p className="text-xs text-orange-600 flex items-center mt-1">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {realTimeStats.sesionesCompletadas} sesiones
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <BarChart3 className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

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
                  <span className="text-xs text-rose-600 font-medium">Tiempo Real</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Promedio Ejercicios</h4>
                <p className="text-2xl font-bold text-gray-900">
                  {realTimeStats.categoriasTotal > 0 ? 
                    Math.round(realTimeStats.ejerciciosTotal / realTimeStats.categoriasTotal) : 0}
                </p>
                <p className="text-xs text-gray-500 mt-1">por categoría</p>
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
              onClick={() => setLocation("/trainer/dietas")}
            >
              <Apple className="h-6 w-6 text-green-600" />
              <span className="text-sm font-medium">Planes de Nutrición</span>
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

        {/* Resumen de Hoy */}
        <section className="px-4 py-4">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Clock className="w-5 h-5 mr-2 text-blue-600" />
                Resumen de Hoy
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-blue-600">{realTimeStats.rutinasAsignadas}</p>
                  <p className="text-xs text-gray-500">Rutinas Asignadas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{realTimeStats.dietasAsignadas}</p>
                  <p className="text-xs text-gray-500">Dietas Activas</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-purple-600">{realTimeStats.sesionesCompletadas}</p>
                  <p className="text-xs text-gray-500">Sesiones Completadas</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}
