import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Dumbbell, Apple, MessageCircle, Calendar, BarChart3, Plus } from "lucide-react";

export default function TrainerDashboardNew() {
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

  // Obtener estadísticas del entrenador
  const { data: stats } = useQuery({
    queryKey: ["/api/trainer/stats"],
  });

  // Obtener lista de usuarios asignados
  const { data: usuarios = [] } = useQuery({
    queryKey: ["/api/usuarios"],
  });

  // Obtener conversaciones recientes
  const { data: conversaciones = [] } = useQuery({
    queryKey: ["/api/conversaciones"],
  });

  const usuariosClientes = usuarios.filter((u: any) => u.rol === "usuario");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header del Entrenador */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Panel del Entrenador</h1>
              <p className="text-gray-600">Bienvenido, {user.nombre}</p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => setLocation("/auth")}
              className="text-gray-600"
            >
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </header>

      <main className="p-6 space-y-6">
        {/* Estadísticas Rápidas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Clientes Activos</p>
                  <p className="text-2xl font-bold text-gray-900">{usuariosClientes.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Dumbbell className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Rutinas Creadas</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.rutinasCreadas || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Apple className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Dietas Creadas</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.dietasCreadas || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <MessageCircle className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Mensajes Hoy</p>
                  <p className="text-2xl font-bold text-gray-900">{stats?.mensajesHoy || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Acciones Principales */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="w-5 h-5" />
                <span>Gestionar Clientes</span>
              </CardTitle>
              <CardDescription>
                Ver lista de clientes y asignar rutinas o dietas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => setLocation("/trainer/users")}
              >
                Ver Clientes
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Dumbbell className="w-5 h-5" />
                <span>Ejercicios y Rutinas</span>
              </CardTitle>
              <CardDescription>
                Gestionar ejercicios, categorías y rutinas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                className="w-full bg-green-600 hover:bg-green-700"
                onClick={() => setLocation("/trainer/exercises")}
              >
                Gestionar Ejercicios
              </Button>
              <Button 
                variant="outline"
                className="w-full"
                onClick={() => setLocation("/trainer/routines")}
              >
                Crear Rutinas
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Apple className="w-5 h-5" />
                <span>Planes Nutricionales</span>
              </CardTitle>
              <CardDescription>
                Crear y asignar dietas personalizadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full bg-orange-600 hover:bg-orange-700"
                onClick={() => setLocation("/trainer/nutrition")}
              >
                Gestionar Dietas
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Clientes Recientes */}
        <Card>
          <CardHeader>
            <CardTitle>Clientes Recientes</CardTitle>
            <CardDescription>
              Últimos clientes que se han registrado o actualizado
            </CardDescription>
          </CardHeader>
          <CardContent>
            {usuariosClientes.length === 0 ? (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No hay clientes registrados aún</p>
                <p className="text-sm text-gray-500 mt-1">
                  Los nuevos clientes aparecerán aquí cuando se registren
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {usuariosClientes.slice(0, 5).map((cliente: any) => (
                  <div key={cliente.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                        {cliente.nombre?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{cliente.nombre}</p>
                        <p className="text-sm text-gray-600">{cliente.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={cliente.registroCompleto ? "default" : "secondary"}>
                        {cliente.registroCompleto ? "Completo" : "Pendiente"}
                      </Badge>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => setLocation("/trainer/users")}
                      >
                        Ver Detalles
                      </Button>
                    </div>
                  </div>
                ))}
                {usuariosClientes.length > 5 && (
                  <Button 
                    variant="ghost" 
                    className="w-full"
                    onClick={() => setLocation("/trainer/users")}
                  >
                    Ver todos los clientes ({usuariosClientes.length})
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Conversaciones Recientes */}
        {conversaciones.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Mensajes Recientes</CardTitle>
              <CardDescription>
                Últimas conversaciones con tus clientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {conversaciones.slice(0, 3).map((conv: any) => (
                  <div key={conv.conversacionId} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    <MessageCircle className="w-5 h-5 text-blue-500" />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{conv.usuario?.nombre}</p>
                      <p className="text-sm text-gray-600">Última actividad en mensajes</p>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setLocation(`/trainer/chat/${conv.conversacionId}`)}
                    >
                      Ver Chat
                    </Button>
                  </div>
                ))}
                <Button 
                  variant="ghost" 
                  className="w-full"
                  onClick={() => setLocation("/trainer/messages")}
                >
                  Ver todos los mensajes
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}