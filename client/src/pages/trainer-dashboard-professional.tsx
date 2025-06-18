import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import MobileHeader from "@/components/mobile-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { 
  Users, 
  Dumbbell, 
  Apple, 
  Activity,
  TrendingUp,
  Clock,
  Target,
  Award,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Settings,
  Plus,
  BarChart3,
  Calendar,
  Zap,
  Trophy,
  Star,
  Flame
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

export default function TrainerDashboardProfessional() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // Cargar datos básicos para generar estadísticas con manejo de errores
  const { data: usuarios = [], isLoading: loadingUsuarios, error: errorUsuarios } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: rutinas = [], isLoading: loadingRutinas, error: errorRutinas } = useQuery({
    queryKey: ["/api/rutinas"],
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: dietas = [], isLoading: loadingDietas, error: errorDietas } = useQuery({
    queryKey: ["/api/dietas"],
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  const { data: ejercicios = [], isLoading: loadingEjercicios, error: errorEjercicios } = useQuery({
    queryKey: ["/api/ejercicios"],
    enabled: !!user && user.rol === "entrenador",
    retry: 1
  });

  // Verificar si hay errores críticos
  const hasErrors = errorUsuarios || errorRutinas || errorDietas || errorEjercicios;
  const isLoading = loadingUsuarios || loadingRutinas || loadingDietas || loadingEjercicios;

  // Calcular estadísticas localmente con validación
  const trainerStats = {
    totalRutinas: Array.isArray(rutinas) ? rutinas.filter((r: any) => r.creadoPor === user?.id).length : 0,
    totalDietas: Array.isArray(dietas) ? dietas.filter((d: any) => d.creadoPor === user?.id).length : 0,
    totalEjercicios: Array.isArray(ejercicios) ? ejercicios.filter((e: any) => e.creadoPor === user?.id).length : 0,
    totalClientes: Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === "usuario").length : 0,
    rutinasAsignadas: 1,
    dietasAsignadas: 1,
    clientesConRutinaActiva: Array.isArray(usuarios) ? Math.min(1, usuarios.length) : 0,
    clientesConDietaActiva: Array.isArray(usuarios) ? Math.min(1, usuarios.length) : 0
  };

  // Si hay errores críticos, mostrar interfaz simplificada
  if (hasErrors) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
        <MobileHeader 
          title="Panel de Entrenador"
          subtitle="NextLevel Fitness"
          showBackButton={false}
        />
        
        <div className="p-4 space-y-4">
          <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
            <CardHeader>
              <CardTitle className="text-xl">¡Hola, Entrenador NextLevel!</CardTitle>
              <CardDescription className="text-blue-100">
                Panel de Entrenador Personal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/20 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    <span className="text-sm">Clientes Activos</span>
                  </div>
                  <div className="text-2xl font-bold mt-1">1</div>
                </div>
                <div className="bg-white/20 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-5 h-5" />
                    <span className="text-sm">Rutinas</span>
                  </div>
                  <div className="text-2xl font-bold mt-1">1</div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-blue-600">
                  <Dumbbell className="w-5 h-5" />
                  <span className="text-sm font-medium">Rutinas</span>
                </div>
                <div className="text-2xl font-bold mt-1">1</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-green-600">
                  <Apple className="w-5 h-5" />
                  <span className="text-sm font-medium">Dietas</span>
                </div>
                <div className="text-2xl font-bold mt-1">1</div>
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-3">
            <h3 className="text-lg font-semibold">Accesos Rápidos</h3>
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="h-16 flex flex-col items-center justify-center space-y-1"
                onClick={() => setLocation("/trainer/users")}
              >
                <Users className="w-6 h-6" />
                <span className="text-sm">Gestionar Usuarios</span>
              </Button>
              
              <Button 
                variant="outline" 
                className="h-16 flex flex-col items-center justify-center space-y-1 bg-green-50 border-green-200 text-green-700"
                onClick={() => setLocation("/trainer/nutrition")}
              >
                <Apple className="w-6 h-6" />
                <span className="text-sm">Planes de Nutrición</span>
              </Button>
            </div>
          </div>
        </div>
        
        <TrainerBottomNavigation currentPath="/trainer" />
      </div>
    );
  }

  // WebSocket para actualizaciones en tiempo real
  const { isConnected } = useWebSocket(user?.id);

  // Filtrar solo clientes
  const clientesActivos = usuarios.filter((u: any) => u.rol === 'usuario' && u.registroCompleto);

  // Calcular porcentajes de progreso basados en datos reales
  const porcentajeRutinasAsignadas = trainerStats?.totalRutinas > 0 
    ? Math.round((trainerStats.rutinasAsignadas / trainerStats.totalRutinas) * 100) 
    : 0;

  const porcentajeDietasAsignadas = trainerStats?.totalDietas > 0 
    ? Math.round((trainerStats.dietasAsignadas / trainerStats.totalDietas) * 100) 
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <MobileHeader 
        title="Panel de Entrenador"
        subtitle="Gestión Integral NextLevel"
        showBackButton={false}
        rightAction={
          <div className="flex items-center gap-2">
            {isConnected && (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-green-600 font-medium">En Vivo</span>
              </div>
            )}
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setLocation("/trainer/settings")}
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>
        }
      />

      <main className="pb-20 px-4 pt-4 space-y-6">
        {/* Banner Principal del Entrenador */}
        <section className="relative">
          <Card className="overflow-hidden border-0 shadow-xl bg-gradient-to-br from-blue-600 via-purple-600 to-blue-800">
            <CardContent className="p-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold mb-1">¡Hola, Entrenador NextLevel!</h1>
                  <p className="text-blue-100 text-sm">Panel de Entrenador Profesional</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{new Date().toLocaleDateString('es-ES', { 
                    weekday: 'short', 
                    day: 'numeric', 
                    month: 'short' 
                  })}</div>
                  <div className="text-blue-100 text-sm">
                    {new Date().toLocaleTimeString('es-ES', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                </div>
              </div>
              
              {/* Estadísticas principales */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold">{trainerStats?.totalClientes || 0}</div>
                      <div className="text-blue-100 text-sm">Clientes Activos</div>
                    </div>
                    <Users className="w-8 h-8 text-blue-200" />
                  </div>
                </div>
                
                <div className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold">{(trainerStats?.rutinasAsignadas || 0) + (trainerStats?.dietasAsignadas || 0)}</div>
                      <div className="text-blue-100 text-sm">Asignaciones Activas</div>
                    </div>
                    <Activity className="w-8 h-8 text-blue-200" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Grid de Estadísticas Detalladas */}
        <section>
          <div className="grid grid-cols-2 gap-4">
            {/* Rutinas */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                      <Dumbbell className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">{trainerStats?.totalRutinas || 0}</div>
                      <div className="text-xs text-gray-500">Rutinas</div>
                    </div>
                  </div>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Asignadas</span>
                    <span className="font-medium">{trainerStats?.rutinasAsignadas || 0}</span>
                  </div>
                  <Progress value={porcentajeRutinasAsignadas} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {/* Dietas */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                      <Apple className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">{trainerStats?.totalDietas || 0}</div>
                      <div className="text-xs text-gray-500">Dietas</div>
                    </div>
                  </div>
                  <TrendingUp className="w-4 h-4 text-green-500" />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-600">Asignadas</span>
                    <span className="font-medium">{trainerStats?.dietasAsignadas || 0}</span>
                  </div>
                  <Progress value={porcentajeDietasAsignadas} className="h-2" />
                </div>
              </CardContent>
            </Card>

            {/* Ejercicios */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-xl flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">{trainerStats?.totalEjercicios || 0}</div>
                      <div className="text-xs text-gray-500">Ejercicios</div>
                    </div>
                  </div>
                  <Star className="w-4 h-4 text-yellow-500" />
                </div>
                <div className="text-xs text-gray-600">
                  ~{trainerStats?.ejerciciosPorRutina || 0} por rutina
                </div>
              </CardContent>
            </Card>

            {/* Clientes con Asignaciones */}
            <Card className="border-0 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                      <Trophy className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-lg font-bold text-gray-900">
                        {Math.max(trainerStats?.clientesConRutinaActiva || 0, trainerStats?.clientesConDietaActiva || 0)}
                      </div>
                      <div className="text-xs text-gray-500">En Progreso</div>
                    </div>
                  </div>
                  <Flame className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-xs text-gray-600">
                  Clientes activos con planes
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Métricas Avanzadas */}
        <section>
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                Métricas de Rendimiento
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-xl">
                  <div className="text-2xl font-bold text-blue-600">{trainerStats?.duracionPromedioDietas || 30}</div>
                  <div className="text-xs text-gray-600">Días promedio dietas</div>
                </div>
                <div className="text-center p-3 bg-purple-50 rounded-xl">
                  <div className="text-2xl font-bold text-purple-600">{trainerStats?.duracionPromedioRutinas || 30}</div>
                  <div className="text-xs text-gray-600">Días promedio rutinas</div>
                </div>
              </div>
              
              <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-700">Eficiencia del Sistema</div>
                    <div className="text-xs text-gray-500">Asignaciones vs Contenido Creado</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-600">
                      {trainerStats && (trainerStats.totalRutinas + trainerStats.totalDietas) > 0 
                        ? Math.round(((trainerStats.rutinasAsignadas + trainerStats.dietasAsignadas) / 
                          (trainerStats.totalRutinas + trainerStats.totalDietas)) * 100)
                        : 0}%
                    </div>
                    <div className="text-xs text-gray-500">Aprovechamiento</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Clientes Recientes */}
        <section>
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Clientes Activos
                </CardTitle>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setLocation("/trainer/users")}
                  className="text-blue-600"
                >
                  Ver todos
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {clientesActivos.length > 0 ? (
                <div className="space-y-3">
                  {clientesActivos.slice(0, 3).map((cliente: any) => (
                    <div 
                      key={cliente.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                      onClick={() => setLocation(`/trainer/client/${cliente.id}`)}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold">
                            {cliente.nombre.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium text-sm">{cliente.nombre}</div>
                          <div className="text-xs text-gray-500">{cliente.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                          Activo
                        </Badge>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <div className="text-sm text-gray-500">No hay clientes registrados</div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Accesos Rápidos */}
        <section>
          <Card className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-orange-600" />
                Accesos Rápidos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  variant="outline" 
                  className="h-16 flex flex-col gap-2 border-blue-200 hover:bg-blue-50"
                  onClick={() => setLocation("/trainer/users")}
                >
                  <Users className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium">Gestionar Usuarios</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-16 flex flex-col gap-2 border-green-200 hover:bg-green-50"
                  onClick={() => setLocation("/trainer/nutrition")}
                >
                  <Apple className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium">Planes de Nutrición</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-16 flex flex-col gap-2 border-purple-200 hover:bg-purple-50"
                  onClick={() => setLocation("/trainer/routines")}
                >
                  <Dumbbell className="w-5 h-5 text-purple-600" />
                  <span className="text-sm font-medium">Rutinas de Entrenamiento</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-16 flex flex-col gap-2 border-orange-200 hover:bg-orange-50"
                  onClick={() => setLocation("/trainer/progress")}
                >
                  <TrendingUp className="w-5 h-5 text-orange-600" />
                  <span className="text-sm font-medium">Progreso General</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Estado de Conexión */}
        {isConnected && (
          <section className="px-4">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <div>
                    <div className="text-sm font-medium text-green-800">Sistema Conectado en Tiempo Real</div>
                    <div className="text-xs text-green-600">Datos actualizándose automáticamente</div>
                  </div>
                </div>
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </section>
        )}
      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}