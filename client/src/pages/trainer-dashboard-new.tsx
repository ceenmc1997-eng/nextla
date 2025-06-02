import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Dumbbell, 
  Apple, 
  MessageCircle, 
  Calendar, 
  BarChart3, 
  Plus, 
  Search,
  Filter,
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
  Edit,
  Trash2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import TrainerIntercomChat from "@/components/trainer-intercom-chat";

export default function TrainerDashboardNew() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!user || user.rol !== "entrenador") {
      setLocation("/auth");
    }
  }, [user, setLocation]);

  if (!user || user.rol !== "entrenador") {
    return null;
  }

  // Queries para obtener datos del dashboard
  const { data: usuarios = [], isLoading: loadingUsers, error: usuariosError } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador" && user.registroCompleto,
    retry: 2,
    staleTime: 30000
  });

  const { data: conversaciones = [] } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador" && user.registroCompleto,
    retry: 2,
    staleTime: 30000
  });

  const { data: stats, error: statsError } = useQuery({
    queryKey: ["/api/trainer/stats"],
    enabled: !!user && user.rol === "entrenador" && user.registroCompleto,
    retry: 2,
    staleTime: 30000,
    queryFn: async () => {
      try {
        const response = await fetch("/api/trainer/stats", {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('No stats endpoint');
        return response.json();
      } catch (error) {
        console.error('Error fetching trainer stats:', error);
        // Datos mock mientras se implementa el endpoint
        return {
          rutinasCreadas: 24,
          dietasCreadas: 12,
          mensajesHoy: 32,
          clientesActivos: Array.isArray(usuarios) ? usuarios.filter((u: any) => u.registroCompleto)?.length || 0 : 0
        };
      }
    }
  });

  const { data: rutinas = [], error: rutinasError } = useQuery({
    queryKey: ["/api/rutinas"],
    refetchInterval: 30000,
    retry: false
  });

  const { data: ejercicios = [], error: ejerciciosError } = useQuery({
    queryKey: ["/api/ejercicios"],
    refetchInterval: 30000,
    retry: false
  });

  const { data: categorias = [], error: categoriasError } = useQuery({
    queryKey: ["/api/categorias"],
    refetchInterval: 30000,
    retry: false
  });

  // Manejar errores de carga
  if (statsError || usuariosError || conversacionesError || rutinasError || ejerciciosError || categoriasError) {
    console.error('Dashboard errors:', {
      statsError,
      usuariosError,
      conversacionesError,
      rutinasError,
      ejerciciosError,
      categoriasError
    });
  }

  // Filtrar y procesar datos
  const usuariosClientes = usuarios.filter((u: any) => u.rol === "usuario");
  const clientesActivos = usuariosClientes.filter((u: any) => u.registroCompleto);
  const clientesPendientes = usuariosClientes.filter((u: any) => !u.registroCompleto);
  const mensajesNoLeidos = conversaciones.reduce((total: any, conv: any) => total + (conv.mensajesNoLeidos || 0), 0);

  // Filtros
  const filteredClientes = usuariosClientes.filter((cliente: any) =>
    cliente.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cliente.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header Principal */}
        <section className="px-4 py-4">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-2xl p-4 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold mb-1 truncate">Panel de Administración</h1>
                  <p className="text-blue-100 text-sm truncate">Bienvenido, {user.nombre}</p>
                  <p className="text-xs text-blue-200 mt-1">Entrenador Personal Certificado</p>
                </div>
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <div className="relative">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-white hover:bg-white hover:bg-opacity-20 p-2"
                      onClick={() => setLocation("/coach")}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {mensajesNoLeidos > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold">{mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}</span>
                        </div>
                      )}
                    </Button>
                  </div>
                  <Avatar className="w-10 h-10 border-2 border-white border-opacity-20">
                    <AvatarFallback className="bg-white bg-opacity-20 text-white font-bold text-sm">
                      {user.nombre?.charAt(0)?.toUpperCase() || 'E'}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </div>

              {/* KPIs Rápidos */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white bg-opacity-20 rounded-xl p-3 backdrop-blur-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white bg-opacity-30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs opacity-90 truncate">Clientes</p>
                      <p className="text-lg font-bold">{clientesActivos.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-3 backdrop-blur-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white bg-opacity-30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs opacity-90 truncate">Mensajes</p>
                      <p className="text-lg font-bold">{mensajesNoLeidos}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-3 backdrop-blur-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white bg-opacity-30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Dumbbell className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs opacity-90 truncate">Rutinas</p>
                      <p className="text-lg font-bold">{rutinas.length}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-3 backdrop-blur-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-white bg-opacity-30 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs opacity-90 truncate">Ejercicios</p>
                      <p className="text-lg font-bold">{ejercicios.length}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Decoración de fondo */}
            <div className="absolute top-0 right-0 w-24 h-24 opacity-10">
              <Award className="w-full h-full" />
            </div>
          </div>
        </section>

        {/* Tabs de Navegación */}
        <section className="px-4 mb-4">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-5 bg-white shadow-sm h-10">
              <TabsTrigger value="overview" className="text-xs px-1">Resumen</TabsTrigger>
              <TabsTrigger value="clients" className="text-xs px-1">Clientes</TabsTrigger>
              <TabsTrigger value="routines" className="text-xs px-1">Rutinas</TabsTrigger>
              <TabsTrigger value="exercises" className="text-xs px-1">Ejercicios</TabsTrigger>
              <TabsTrigger value="messages" className="text-xs px-1">Mensajes</TabsTrigger>
            </TabsList>

            {/* Tab: Resumen */}
            <TabsContent value="overview" className="space-y-4 mt-4">
              {/* Estadísticas Detalladas */}
              <div className="grid grid-cols-2 gap-3">
                <Card className="bg-white shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-green-600" />
                      </div>
                      <span className="text-xs text-green-600 font-medium">+12%</span>
                    </div>
                    <h4 className="text-xs text-gray-600 mb-1">Clientes Activos</h4>
                    <p className="text-xl font-bold text-gray-900">{clientesActivos.length}</p>
                    <p className="text-xs text-gray-500">{clientesPendientes.length} pendientes</p>
                  </CardContent>
                </Card>

                <Card className="bg-white shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Activity className="w-4 h-4 text-blue-600" />
                      </div>
                      <span className="text-xs text-blue-600 font-medium">Hoy</span>
                    </div>
                    <h4 className="text-xs text-gray-600 mb-1">Actividad</h4>
                    <p className="text-xl font-bold text-gray-900">{stats?.mensajesHoy || 0}</p>
                    <p className="text-xs text-gray-500">mensajes recibidos</p>
                  </CardContent>
                </Card>
              </div>

              {/* Acciones Rápidas */}
              <Card className="bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Acciones Rápidas</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      className="h-14 flex flex-col items-center justify-center bg-blue-600 hover:bg-blue-700 text-white"
                      onClick={() => setActiveTab("clients")}
                    >
                      <UserPlus className="w-4 h-4 mb-1" />
                      <span className="text-xs leading-tight text-center">Gestionar Clientes</span>
                    </Button>
                    <Button 
                      variant="outline"
                      className="h-14 flex flex-col items-center justify-center"
                      onClick={() => setLocation("/trainer/routines")}
                    >
                      <Plus className="w-4 h-4 mb-1" />
                      <span className="text-xs leading-tight text-center">Nueva Rutina</span>
                    </Button>
                    <Button 
                      variant="outline"
                      className="h-14 flex flex-col items-center justify-center"
                      onClick={() => setLocation("/trainer/exercises")}
                    >
                      <Dumbbell className="w-4 h-4 mb-1" />
                      <span className="text-xs leading-tight text-center">Ejercicios</span>
                    </Button>
                    <Button 
                      variant="outline"
                      className="h-14 flex flex-col items-center justify-center"
                      onClick={() => setActiveTab("messages")}
                    >
                      <MessageCircle className="w-4 h-4 mb-1" />
                      <span className="text-xs leading-tight text-center">Ver Mensajes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Actividad Reciente */}
              <Card className="bg-white shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Actividad Reciente</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    {conversaciones.slice(0, 3).map((conv: any) => (
                      <div key={conv.conversacionId} className="flex items-center space-x-3 p-2 bg-gray-50 rounded-lg">
                        <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                        <Avatar className="w-7 h-7 flex-shrink-0">
                          <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs font-bold">
                            {conv.usuario?.nombre?.charAt(0)?.toUpperCase() || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {conv.usuario?.nombre} envió un mensaje
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {conv.fechaUltimoMensaje ? formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                              addSuffix: true, 
                              locale: es 
                            }) : 'Sin fecha'}
                          </p>
                        </div>
                        {conv.mensajesNoLeidos > 0 && (
                          <Badge className="bg-red-100 text-red-700 text-xs px-2 py-1 flex-shrink-0">
                            {conv.mensajesNoLeidos}
                          </Badge>
                        )}
                      </div>
                    ))}
                    {conversaciones.length === 0 && (
                      <p className="text-center text-gray-500 py-3 text-sm">No hay actividad reciente</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Clientes */}
            <TabsContent value="clients" className="space-y-4 mt-4">
              {/* Búsqueda */}
              <Card className="bg-white shadow-sm">
                <CardContent className="p-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Buscar clientes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 h-10"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Lista de Clientes */}
              <div className="space-y-3">
                {filteredClientes.map((cliente: any) => (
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
                            <Badge variant={cliente.registroCompleto ? "default" : "secondary"}>
                              {cliente.registroCompleto ? "Activo" : "Pendiente"}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                          {cliente.registroCompleto && (
                            <div className="flex items-center space-x-4 mt-1 text-xs text-gray-500">
                              {cliente.objetivo && (
                                <span className="capitalize">{cliente.objetivo.replace('_', ' ')}</span>
                              )}
                              {cliente.experiencia && (
                                <span className="capitalize">{cliente.experiencia}</span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setLocation(`/coach?cliente=${cliente.id}`)}
                          >
                            <MessageCircle className="w-3 h-3 mr-1" />
                            Chat
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => setLocation(`/trainer/users`)}
                          >
                            Ver Perfil
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {filteredClientes.length === 0 && (
                  <Card className="bg-white shadow-sm">
                    <CardContent className="p-8 text-center">
                      <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {searchQuery ? "No se encontraron clientes" : "No tienes clientes aún"}
                      </h3>
                      <p className="text-gray-500">
                        {searchQuery ? "Intenta con otros términos de búsqueda" : "Los usuarios registrados aparecerán aquí"}
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Tab: Rutinas */}
            <TabsContent value="routines" className="space-y-6 mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">Gestión de Rutinas</h3>
                <Button onClick={() => setLocation("/trainer/routines")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Rutina
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {rutinas.slice(0, 5).map((rutina: any) => (
                  <Card key={rutina.id} className="bg-white shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
                            <Dumbbell className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">{rutina.nombre}</h4>
                            <p className="text-sm text-gray-500">{rutina.descripcion}</p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline">{rutina.dificultad}</Badge>
                              <span className="text-xs text-gray-500">{rutina.tiempoEstimado} min</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex space-x-2">
                          <Button size="sm" variant="outline">
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="outline">
                            <Users className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button 
                  variant="ghost" 
                  className="w-full text-blue-600 hover:text-blue-700"
                  onClick={() => setLocation("/trainer/routines")}
                >
                  Ver todas las rutinas ({rutinas.length})
                </Button>
              </div>
            </TabsContent>

            {/* Tab: Ejercicios */}
            <TabsContent value="exercises" className="space-y-6 mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">Ejercicios y Categorías</h3>
                <Button onClick={() => setLocation("/trainer/exercises")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Gestionar
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <Target className="w-5 h-5 mr-2 text-blue-600" />
                      Ejercicios
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-gray-900 mb-2">{ejercicios.length}</p>
                    <p className="text-sm text-gray-500">ejercicios creados</p>
                  </CardContent>
                </Card>

                <Card className="bg-white shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center">
                      <Award className="w-5 h-5 mr-2 text-green-600" />
                      Categorías
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-gray-900 mb-2">{categorias.length}</p>
                    <p className="text-sm text-gray-500">categorías activas</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-white shadow-sm">
                <CardHeader>
                  <CardTitle>Ejercicios Recientes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {ejercicios.slice(0, 3).map((ejercicio: any) => (
                      <div key={ejercicio.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <h4 className="font-medium text-gray-900">{ejercicio.nombre}</h4>
                          <div className="flex items-center space-x-2 mt-1">
                            <Badge variant="outline">{ejercicio.parteCuerpo}</Badge>
                            <Badge variant="outline">{ejercicio.dificultad}</Badge>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Mensajes */}
            <TabsContent value="messages" className="space-y-6 mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900">Centro de Mensajes</h3>
                <Badge variant="secondary">{mensajesNoLeidos} no leídos</Badge>
              </div>

              <div className="space-y-3">
                {conversaciones.map((conv: any) => (
                  <Card 
                    key={conv.conversacionId} 
                    className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setLocation(`/coach?cliente=${conv.usuario.id}`)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="bg-gradient-to-r from-green-500 to-blue-500 text-white font-bold">
                              {conv.usuario.nombre?.charAt(0)?.toUpperCase() || '?'}
                            </AvatarFallback>
                          </Avatar>
                          {conv.mensajesNoLeidos > 0 && (
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-bold">
                                {conv.mensajesNoLeidos > 9 ? '9+' : conv.mensajesNoLeidos}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-semibold text-gray-900">{conv.usuario.nombre}</h4>
                            {conv.mensajesNoLeidos > 0 && (
                              <Badge className="bg-red-100 text-red-700 border-red-200">
                                Nuevo
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 truncate">{conv.ultimoMensaje || 'Sin mensajes'}</p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                              addSuffix: true, 
                              locale: es 
                            })}
                          </p>
                        </div>

                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {conversaciones.length === 0 && (
                  <Card className="bg-white shadow-sm">
                    <CardContent className="p-8 text-center">
                      <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No hay conversaciones
                      </h3>
                      <p className="text-gray-500">
                        Los mensajes de tus clientes aparecerán aquí
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </section>
      </main>

      <BottomNavigation currentPath="/trainer" />
      
      {/* Chat flotante del entrenador - SIEMPRE RENDERIZAR */}
      {user && user.rol === "entrenador" && (
        <TrainerIntercomChat />
      )}
    </div>
  );
}