import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useWebSocket } from "@/hooks/use-websocket";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Users, 
  MessageCircle, 
  Plus, 
  Target,
  Award,
  Activity,
  TrendingUp,
  ChevronRight,
  BarChart3,
  Apple
} from "lucide-react";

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

        {/* Acciones Rápidas */}
        <section className="px-4 py-4">
          <h3 className="text-lg font-bold text-foreground mb-4">Acciones Rápidas</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card 
              className="cursor-pointer hover:shadow-md transition-shadow border-green-200 bg-green-50"
              onClick={() => setLocation("/trainer/nutrition")}
            >
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Apple className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-green-900">Nutrición</h4>
                <p className="text-xs text-green-700 mt-1">Gestionar dietas</p>
              </CardContent>
            </Card>

            <Card 
              className="cursor-pointer hover:shadow-md transition-shadow border-blue-200 bg-blue-50"
              onClick={() => setLocation("/trainer/users")}
            >
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-blue-900">Clientes</h4>
                <p className="text-xs text-blue-700 mt-1">Ver usuarios</p>
              </CardContent>
            </Card>
          </div>
        </section>


      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
    </div>
  );
}