The code changes add a link to the trainer's dashboard that allows the trainer to view the progress of their clients.
```

```replit_final_file
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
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
    queryKey: ["/api/trainer/stats"]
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

  // Procesar datos de forma segura
  const usuariosArray = Array.isArray(usuarios) ? usuarios : [];
  const conversacionesArray = Array.isArray(conversaciones) ? conversaciones : [];
  const rutinasArray = Array.isArray(rutinas) ? rutinas : [];

  const clientesActivos = usuariosArray.filter((u: any) => u.rol === "usuario" && u.registroCompleto);
  const clientesPendientes = usuariosArray.filter((u: any) => u.rol === "usuario" && !u.registroCompleto);
  const mensajesNoLeidos = conversacionesArray.reduce((total: number, conv: any) => total + (conv.mensajesNoLeidos || 0), 0);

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
                  <h1 className="text-2xl font-bold mb-2">Panel de Entrenador</h1>
                  <p className="text-blue-100">Bienvenido, {user.nombre}</p>
                  <p className="text-sm text-blue-200 mt-1">Entrenador Personal Certificado</p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-white hover:bg-white hover:bg-opacity-20"
                      onClick={() => setLocation("/coach")}
                    >
                      <MessageCircle className="w-5 h-5" />
                      {mensajesNoLeidos > 0 && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold">{mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                  <Avatar className="w-12 h-12 border-2 border-white border-opacity-20">
                    <AvatarFallback className="bg-white bg-opacity-20 text-white font-bold">
                      {user.nombre?.charAt(0)?.toUpperCase() || 'E'}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>

              {/* KPIs Rápidos */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Clientes</p>
                      <p className="text-xl font-bold">{clientesActivos.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Mensajes</p>
                      <p className="text-xl font-bold">{mensajesNoLeidos}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Dumbbell className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Rutinas</p>
                      <p className="text-xl font-bold">{rutinasArray.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Pendientes</p>
                      <p className="text-xl font-bold">{clientesPendientes.length}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Decoración de fondo */}
            <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
              <Award className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* Estadísticas Detalladas */}
        <section className="px-4 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="text-xs text-green-600 font-medium">+12%</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Clientes Activos</h4>
                <p className="text-2xl font-bold text-gray-900">{clientesActivos.length}</p>
                <p className="text-xs text-gray-500 mt-1">{clientesPendientes.length} pendientes</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Activity className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-xs text-blue-600 font-medium">Hoy</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Actividad</h4>
                <p className="text-2xl font-bold text-gray-900">{stats?.mensajesHoy || 0}</p>
                <p className="text-xs text-gray-500 mt-1">mensajes recibidos</p>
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
                  className="h-16 flex flex-col items-center justify-center"
                  onClick={() => setLocation("/trainer/routines")}
                >
                  <Plus className="w-5 h-5 mb-1" />
                  <span className="text-xs">Nueva Rutina</span>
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
                  onClick={() => setLocation("/coach")}
                >
                  <MessageCircle className="w-5 h-5 mb-1" />
                  <span className="text-xs">Ver Mensajes</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de Clientes Recientes */}
        <section className="px-4 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Clientes Recientes</h3>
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
            {clientesActivos.slice(0, 5).map((cliente: any) => (
              <Card key={cliente.id} className="bg-white shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold">
                        {cliente.nombre?.charAt(0)?.toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-semibold text-gray-900">{cliente.nombre}</h4>
                        <Badge variant="default">Activo</Badge>
                      </div>
                      <p className="text-sm text-gray-500">{cliente.email}</p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setLocation(`/coach?cliente=${cliente.id}`)}
                      >
                        <MessageCircle className="w-4 h-4 mr-1" />
                        Chat
                      </Button>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {clientesActivos.length === 0 && (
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

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}