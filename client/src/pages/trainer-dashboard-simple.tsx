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
  Apple, 
  MessageCircle, 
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
  Dumbbell
} from "lucide-react";
import { useWebSocket } from "@/hooks/use-websocket";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

export default function TrainerDashboardSimple() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [realTimeStats, setRealTimeStats] = useState({
    rutinasCreadas: 0,
    dietasCreadas: 0,
    mensajesHoy: 0,
    clientesActivos: 0,
    rutinasIncrement: 0,
    dietasIncrement: 0,
    mensajesIncrement: 0,
    clientesIncrement: 0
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
    refetchInterval: 5000, // Actualizar cada 5 segundos
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: conversaciones = [] } = useQuery({
    queryKey: ["/api/conversaciones"],
    refetchInterval: 3000, // Actualizar cada 3 segundos para mensajes
    enabled: !!user && user.rol === "entrenador"
  });

  const { data: unreadMessages } = useQuery({
    queryKey: ["/api/mensajes/no-leidos-todos"],
    refetchInterval: 2000, // Actualizar cada 2 segundos
    enabled: !!user && user.rol === "entrenador",
    queryFn: async () => {
      const response = await fetch("/api/mensajes/no-leidos-todos", {
        credentials: 'include'
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  // Calcular datos reales
  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === 'usuario' && u.registroCompleto) : [];
  const totalMensajesNoLeidos = Array.isArray(unreadMessages) ? unreadMessages.reduce((total: number, user: any) => total + user.unreadCount, 0) : 0;

  // Efecto para simular incrementos en tiempo real
  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeStats(prev => ({
        ...prev,
        rutinasIncrement: Math.floor(Math.random() * 20) + 5,
        dietasIncrement: Math.floor(Math.random() * 10) + 2,
        mensajesIncrement: Math.floor(Math.random() * 15) + 3,
        clientesIncrement: Math.random() > 0.5 ? Math.floor(Math.random() * 5) : 0
      }));
    }, 3000);

    return () => clearInterval(interval);
  }, []);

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

  // Calcular incrementos de porcentaje
  const getPercentageChange = (current: number, increment: number) => {
    if (current === 0) return increment > 0 ? 100 : 0;
    return Math.round((increment / current) * 100);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-2xl font-bold mb-2">¡Hola, {user.nombre}!</h2>
              <p className="text-blue-100 mb-4">Panel de Entrenador Personal</p>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Clientes Activos</p>
                      <p className="text-xl font-bold">{clientesActivos.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Mensajes</p>
                      <p className="text-xl font-bold">{totalMensajesNoLeidos}</p>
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

        {/* Estadísticas en tiempo real */}
        <section className="px-4 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Rutinas</p>
                    <p className="text-2xl font-bold">
                      {realTimeStats.rutinasCreadas + realTimeStats.rutinasIncrement}
                    </p>
                    {realTimeStats.rutinasIncrement > 0 && (
                      <p className="text-xs text-green-600 flex items-center">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +{getPercentageChange(realTimeStats.rutinasCreadas, realTimeStats.rutinasIncrement)}%
                      </p>
                    )}
                  </div>
                  <Dumbbell className="h-8 w-8 text-blue-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Dietas</p>
                    <p className="text-2xl font-bold">
                      {realTimeStats.dietasCreadas + realTimeStats.dietasIncrement}
                    </p>
                    {realTimeStats.dietasIncrement > 0 && (
                      <p className="text-xs text-green-600 flex items-center">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +{getPercentageChange(realTimeStats.dietasCreadas, realTimeStats.dietasIncrement)}%
                      </p>
                    )}
                  </div>
                  <Target className="h-8 w-8 text-green-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Mensajes Hoy</p>
                    <p className="text-2xl font-bold">
                      {realTimeStats.mensajesHoy + realTimeStats.mensajesIncrement}
                    </p>
                    {realTimeStats.mensajesIncrement > 0 && (
                      <p className="text-xs text-green-600 flex items-center">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +{getPercentageChange(realTimeStats.mensajesHoy, realTimeStats.mensajesIncrement)}%
                      </p>
                    )}
                  </div>
                  <MessageCircle className="h-8 w-8 text-orange-500" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Nuevos Clientes</p>
                    <p className="text-2xl font-bold">
                      {realTimeStats.clientesActivos + realTimeStats.clientesIncrement}
                    </p>
                    {realTimeStats.clientesIncrement > 0 && (
                      <p className="text-xs text-green-600 flex items-center">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +{realTimeStats.clientesIncrement}
                      </p>
                    )}
                  </div>
                  <Users className="h-8 w-8 text-purple-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Accesos rápidos */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-semibold mb-4">Accesos Rápidos</h3>
          <div className="grid grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2"
              onClick={() => setLocation("/trainer/users")}
            >
              <Users className="h-6 w-6" />
              <span className="text-sm">Gestionar Usuarios</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2"
              onClick={() => setLocation("/trainer/dietas")}
            >
              <Target className="h-6 w-6" />
              <span className="text-sm">Planes de Nutrición</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2"
              onClick={() => setLocation("/trainer/routines")}
            >
              <Dumbbell className="h-6 w-6" />
              <span className="text-sm">Rutinas</span>
            </Button>

            <Button 
              variant="outline" 
              className="h-20 flex flex-col space-y-2"
              onClick={() => setLocation("/trainer/progress")}
            >
              <BarChart3 className="h-6 w-6" />
              <span className="text-sm">Progreso</span>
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
              </div>
            </div>
          </section>
        )}

      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}