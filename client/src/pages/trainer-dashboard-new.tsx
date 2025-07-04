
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
  Trash2,
  CreditCard
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { StripeDashboard } from "@/components/stripe-dashboard";
import { StripeIncomeStats } from "@/components/stripe-income-stats";
import { getMembershipStatus } from "@shared/membership-utils";

export default function TrainerDashboardNew() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // Queries para obtener datos con mejor manejo de errores
  const { data: stats, isLoading: loadingStats, error: statsError } = useQuery({
    queryKey: ["/api/trainer/stats"],
    refetchInterval: 30000,
    retry: 2,
    retryDelay: 1000,
    staleTime: 60000,
    onError: (error) => {
      console.error("Error loading trainer stats:", error);
      setError("Error cargando estadísticas del entrenador");
    }
  });

  const { data: usuarios = [], isLoading: loadingUsuarios, error: usuariosError } = useQuery({
    queryKey: ["/api/usuarios"],
    refetchInterval: 30000,
    retry: 2,
    retryDelay: 1000,
    staleTime: 60000,
    onError: (error) => {
      console.error("Error loading usuarios:", error);
      setError("Error cargando lista de usuarios");
    }
  });

  const { data: conversaciones = [], isLoading: loadingConversaciones, error: conversacionesError } = useQuery({
    queryKey: ["/api/conversaciones"],
    refetchInterval: 10000, // Reducido de 5 segundos para evitar sobrecarga
    retry: 2,
    retryDelay: 1000,
    staleTime: 30000,
    onError: (error) => {
      console.error("Error loading conversaciones:", error);
      setError("Error cargando conversaciones");
    }
  });

  const { data: rutinas = [], isLoading: loadingRutinas, error: rutinasError } = useQuery({
    queryKey: ["/api/rutinas"],
    refetchInterval: 30000,
    retry: 2,
    retryDelay: 1000,
    staleTime: 60000,
    onError: (error) => {
      console.error("Error loading rutinas:", error);
      setError("Error cargando rutinas");
    }
  });

  const { data: ejercicios = [], isLoading: loadingEjercicios, error: ejerciciosError } = useQuery({
    queryKey: ["/api/ejercicios"],
    refetchInterval: 30000,
    retry: 2,
    retryDelay: 1000,
    staleTime: 60000,
    onError: (error) => {
      console.error("Error loading ejercicios:", error);
      setError("Error cargando ejercicios");
    }
  });

  const { data: categorias = [], isLoading: loadingCategorias, error: categoriasError } = useQuery({
    queryKey: ["/api/categorias"],
    refetchInterval: 30000,
    retry: 2,
    retryDelay: 1000,
    staleTime: 60000,
    onError: (error) => {
      console.error("Error loading categorias:", error);
      setError("Error cargando categorías");
    }
  });

  // Verificar si hay errores críticos
  const hasErrors = statsError || usuariosError || conversacionesError || rutinasError || ejerciciosError || categoriasError;
  const isLoading = loadingStats || loadingUsuarios || loadingConversaciones || loadingRutinas || loadingEjercicios || loadingCategorias;

  // Mostrar error si hay problemas críticos
  if (hasErrors) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error al cargar el dashboard</h3>
          <p className="text-gray-500 mb-4">{error || "Ha ocurrido un error al cargar los datos"}</p>
          <Button onClick={() => window.location.reload()} className="bg-blue-600 hover:bg-blue-700 text-white">
            Reintentar
          </Button>
        </div>
      </div>
    );
  }

  // Mostrar loading si está cargando datos críticos
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Users className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Cargando Dashboard</h3>
          <p className="text-gray-500">Obteniendo datos del entrenador...</p>
        </div>
      </div>
    );
  }

  // Filtrar y procesar datos de forma segura
  const usuariosClientes = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.rol === "usuario") : [];
  const clientesActivos = usuariosClientes.filter((u: any) => u.registroCompleto);
  const clientesPendientes = usuariosClientes.filter((u: any) => !u.registroCompleto);
  const mensajesNoLeidos = Array.isArray(conversaciones) ? conversaciones.reduce((total: any, conv: any) => total + (conv.mensajesNoLeidos || 0), 0) : 0;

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
        <section className="px-4 py-6">
          <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold mb-2">Panel de Administración</h1>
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
                      <p className="text-xl font-bold">{clientesActivos?.length || 0}</p>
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
                      <p className="text-xl font-bold">{mensajesNoLeidos || 0}</p>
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
                      <p className="text-xl font-bold">{Array.isArray(rutinas) ? rutinas.length : 0}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white bg-opacity-20 rounded-xl p-4 backdrop-blur-sm">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-white bg-opacity-30 rounded-lg flex items-center justify-center">
                      <Target className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm opacity-90">Ejercicios</p>
                      <p className="text-xl font-bold">{Array.isArray(ejercicios) ? ejercicios.length : 0}</p>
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

        {/* Tabs de Navegación */}
        <section className="px-4 mb-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-6 bg-white shadow-sm">
              <TabsTrigger value="overview" className="text-xs">Resumen</TabsTrigger>
              <TabsTrigger value="clients" className="text-xs">Clientes</TabsTrigger>
              <TabsTrigger value="routines" className="text-xs">Rutinas</TabsTrigger>
              <TabsTrigger value="exercises" className="text-xs">Ejercicios</TabsTrigger>
              <TabsTrigger value="messages" className="text-xs">Mensajes</TabsTrigger>
              <TabsTrigger value="stripe" className="text-xs">Ingresos</TabsTrigger>
            </TabsList>

            {/* Tab: Resumen */}
            <TabsContent value="overview" className="space-y-6 mt-6">
              {/* Estadísticas Detalladas */}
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

              {/* Estadísticas de Ingresos - Stripe */}
              <StripeIncomeStats />

              {/* Acciones Rápidas */}
              <Card className="bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Acciones Rápidas</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      className="h-16 flex flex-col items-center justify-center bg-blue-600 hover:bg-blue-700"
                      onClick={() => setActiveTab("clients")}
                    >
                      <UserPlus className="w-5 h-5 mb-1" />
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
                      onClick={() => setActiveTab("messages")}
                    >
                      <MessageCircle className="w-5 h-5 mb-1" />
                      <span className="text-xs">Ver Mensajes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Actividad Reciente */}
              <Card className="bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Actividad Reciente</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {Array.isArray(conversaciones) && conversaciones.length > 0 ? (
                      conversaciones.slice(0, 3).map((conv: any) => (
                        <div key={conv.conversacionId || conv.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs font-bold">
                              {conv.usuario?.nombre?.charAt(0)?.toUpperCase() || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {conv.usuario?.nombre || 'Usuario'} envió un mensaje
                            </p>
                            <p className="text-xs text-gray-500">
                              {conv.fechaUltimoMensaje ? formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                                addSuffix: true, 
                                locale: es 
                              }) : 'Fecha no disponible'}
                            </p>
                          </div>
                          {(conv.mensajesNoLeidos || 0) > 0 && (
                            <Badge className="bg-red-100 text-red-700">
                              {conv.mensajesNoLeidos}
                            </Badge>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-500 py-4">No hay actividad reciente</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab: Clientes */}
            <TabsContent value="clients" className="space-y-6 mt-6">
              {/* Búsqueda */}
              <Card className="bg-white shadow-sm">
                <CardContent className="p-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      placeholder="Buscar clientes..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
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
                            {(() => {
                              const membershipInfo = getMembershipStatus(cliente);
                              return (
                                <Badge 
                                  variant={membershipInfo.badge.variant}
                                  className={
                                    membershipInfo.badge.color === "green" ? "bg-green-100 text-green-700" :
                                    membershipInfo.badge.color === "red" ? "bg-red-100 text-red-700" :
                                    membershipInfo.badge.color === "orange" ? "bg-orange-100 text-orange-700" :
                                    "bg-blue-100 text-blue-700"
                                  }
                                >
                                  {membershipInfo.badge.text}
                                </Badge>
                              );
                            })()}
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
                              {(() => {
                                const membershipInfo = getMembershipStatus(cliente);
                                if (membershipInfo.status === 'active' && membershipInfo.expirationDate) {
                                  return <span>Vence: {membershipInfo.expirationDate.toLocaleDateString()}</span>;
                                }
                                return null;
                              })()}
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

            {/* Tab: Stripe - Ingresos */}
            <TabsContent value="stripe" className="space-y-6 mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <CreditCard className="w-5 h-5 mr-2 text-purple-600" />
                  Estadísticas de Ingresos - Stripe
                </h3>
                <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                  Tiempo real
                </Badge>
              </div>

              <StripeDashboard />
            </TabsContent>
          </Tabs>
        </section>
      </main>

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}
