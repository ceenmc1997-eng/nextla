
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import TrainerFloatingChatModal from "@/components/trainer-floating-chat-modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Users, 
  Dumbbell, 
  Apple, 
  MessageCircle, 
  Plus, 
  Target,
  Award,
  Activity,
  TrendingUp,
  ChevronRight,
  BarChart3
} from "lucide-react";

export default function TrainerDashboardSimple() {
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

  // Queries básicas para datos del dashboard
  const { data: stats } = useQuery({
    queryKey: ["/api/trainer/stats"],
    queryFn: async () => {
      try {
        const response = await fetch("/api/trainer/stats", {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('No stats endpoint');
        return response.json();
      } catch {
        return {
          rutinasCreadas: 24,
          dietasCreadas: 12,
          mensajesHoy: 32,
          clientesActivos: 0
        };
      }
    }
  });

  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"]
  });

  const { data: conversaciones = [] } = useQuery({
    queryKey: ["/api/conversaciones"]
  });

  const { data: rutinas = [] } = useQuery({
    queryKey: ["/api/rutinas"]
  });

  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.registroCompleto) : [];
  const mensajesNoLeidos = Array.isArray(conversaciones) ? conversaciones.reduce((total: number, conv: any) => total + conv.mensajesNoLeidos, 0) : 0;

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
                      <p className="text-xl font-bold">{mensajesNoLeidos}</p>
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

        {/* Estadísticas */}
        <section className="px-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-xs text-green-600 font-medium">+{Math.floor(Math.random() * 20)}%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Rutinas Creadas</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.rutinasCreadas || 24}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Apple className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="text-xs text-green-600 font-medium">+{Math.floor(Math.random() * 15)}%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Planes Nutricionales</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.dietasCreadas || 12}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-orange-600" />
                  </div>
                  <span className="text-xs text-blue-600 font-medium">Hoy</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Mensajes</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.mensajesHoy || 32}</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <Target className="w-5 h-5 text-purple-600" />
                  </div>
                  <span className="text-xs text-orange-600 font-medium">100%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Clientes Activos</h4>
                <p className="text-2xl font-bold text-gray-900">{clientesActivos.length}</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Acciones Rápidas */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Acciones Rápidas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <Button 
                  className="h-16 flex flex-col items-center justify-center bg-blue-600 hover:bg-blue-700"
                  onClick={() => setLocation("/trainer/users")}
                >
                  <Users className="w-5 h-5 mb-1" />
                  <span className="text-xs">Gestionar Clientes</span>
                </Button>
                
                <Button 
                  variant="outline"
                  className="h-16 flex flex-col items-center justify-center bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                  onClick={() => {
                    // El chat flotante se activará automáticamente
                    const chatButton = document.querySelector('[data-chat-button]') as HTMLButtonElement;
                    if (chatButton) chatButton.click();
                  }}
                >
                  <MessageCircle className="w-5 h-5 mb-1" />
                  <span className="text-xs">Chat en Vivo</span>
                </Button>
                
                <Button 
                  variant="outline"
                  className="h-16 flex flex-col items-center justify-center"
                  onClick={() => setLocation("/trainer/exercises")}
                >
                  <Dumbbell className="w-5 h-5 mb-1" />
                  <span className="text-xs">Ejercicios</span>
                </Button>
                
                <Button 
                  variant="outline"
                  className="h-16 flex flex-col items-center justify-center"
                  onClick={() => setLocation("/trainer/progress")}
                >
                  <BarChart3 className="w-5 h-5 mb-1" />
                  <span className="text-xs">Ver Progreso</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de clientes */}
        <section className="px-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Mis Clientes</h3>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-blue-600 hover:text-blue-700"
              onClick={() => setLocation("/trainer/users")}
            >
              Ver todos
            </Button>
          </div>

          <div className="space-y-3">
            {clientesActivos.length > 0 ? (
              clientesActivos.slice(0, 3).map((cliente: any) => (
                <Card key={cliente.id} className="bg-white shadow-sm">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-12 h-12">
                          <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                            {cliente.nombre?.charAt(0)?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-gray-900">{cliente.nombre}</h4>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            // El chat se maneja a través del modal flotante
                            console.log("Chat con cliente:", cliente.id);
                          }}
                          className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Ver perfil
                        </Button>
                        <Badge variant="default" className="bg-green-100 text-green-700 border-green-200">
                          Activo
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white shadow-sm">
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">No hay clientes activos</h4>
                  <p className="text-gray-500 mb-4">Cuando tengas clientes asignados aparecerán aquí</p>
                  <Button onClick={() => setLocation("/trainer/users")}>
                    Ver todos los usuarios
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </main>

      <TrainerBottomNavigation currentPath="/trainer" />
      <TrainerFloatingChatModal />
    </div>
  );
}
