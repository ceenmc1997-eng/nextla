import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Users, 
  Plus, 
  MessageCircle, 
  TrendingUp, 
  Calendar, 
  Award,
  BarChart3,
  Clock,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Dumbbell,
  Apple,
  Target,
  Activity,
  Star,
  Zap
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";



export default function TrainerDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = React.useState('overview');

  if (!user) {
    setLocation("/auth");
    return null;
  }

  if (user.rol !== "entrenador") {
    setLocation("/");
    return null;
  }

  // Queries para obtener datos del dashboard
  const { data: usuarios = [], isLoading: loadingUsers, error: usersError } = useQuery({
    queryKey: ["/api/usuarios"],
    enabled: !!user && user.rol === "entrenador",
    retry: 3,
    staleTime: 30000
  });

  const { data: conversaciones = [], isLoading: loadingChats, error: chatsError } = useQuery({
    queryKey: ["/api/conversaciones"],
    enabled: !!user && user.rol === "entrenador",
    retry: 3,
    staleTime: 30000
  });

    // Obtener ejercicios
  const { data: ejercicios = [] } = useQuery({
    queryKey: ["/api/ejercicios"],
  });

  const { data: stats, error: statsError } = useQuery({
    queryKey: ["/api/trainer/stats"],
    enabled: !!user && user.rol === "entrenador",
    retry: 3,
    staleTime: 30000,
    // Si no existe el endpoint, usar datos mock
    queryFn: async () => {
      try {
        const response = await fetch("/api/trainer/stats", {
          credentials: 'include'
        });
        if (!response.ok) throw new Error('No stats endpoint');
        return response.json();
      } catch {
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

  // Manejar errores de carga
  if (usersError || chatsError || statsError) {
    console.error('Error loading dashboard data:', { usersError, chatsError, statsError });
  }

  const clientesActivos = Array.isArray(usuarios) ? usuarios.filter((u: any) => u.registroCompleto) : [];
  const clientesPendientes = Array.isArray(usuarios) ? usuarios.filter((u: any) => !u.registroCompleto) : [];
  const mensajesNoLeidos = Array.isArray(conversaciones) ? conversaciones.reduce((total: number, conv: any) => total + conv.mensajesNoLeidos, 0) : 0;

  const handleChatAction = () => {
    // Navegar al chat del entrenador
    setLocation("/trainer-chat");
  };

  const handleClientClick = (clienteId: number) => {
    // Navegar al chat con ese cliente específico
    setLocation(`/coach?conversation=${clienteId}-${user.id}`);
  };

  const handleIniciarChat = (clienteId: number, clienteNombre: string) => {
    setLocation(`/coach?conversation=${clienteId}-${user.id}`);
  };

  // Mostrar loading si está cargando datos críticos
  if (loadingUsers && loadingChats) {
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

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header con bienvenida */}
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

        {/* Estadísticas rápidas */}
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
                  <span className="text-xs text-orange-600 font-medium">{clientesPendientes.length > 0 ? `${clientesPendientes.length} pendientes` : '100%'}</span>
                </div>
                <h4 className="text-sm text-gray-600 mb-1">Clientes Activos</h4>
                <p className="text-2xl font-bold text-gray-900">{clientesActivos.length}</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Acciones rápidas */}
        <section className="px-4 mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Acciones Rápidas</h3>
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => setLocation("/trainer/routines")}>
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Plus className="w-6 h-6 text-blue-600" />
                </div>
                <h4 className="font-semibold text-sm mb-1 text-gray-900">Gestionar Rutinas</h4>
                <p className="text-xs text-gray-500">Crear y asignar rutinas</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => setLocation("/nutrition")}>
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Apple className="w-6 h-6 text-green-600" />
                </div>
                <h4 className="font-semibold text-sm mb-1 text-gray-900">Crear Dieta</h4>
                <p className="text-xs text-gray-500">Plan nutricional</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={handleChatAction}>
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-3 relative">
                  <MessageCircle className="w-6 h-6 text-orange-600" />
                  {mensajesNoLeidos > 0 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-xs text-white font-medium">{mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}</span>
                    </div>
                  )}
                </div>
                <h4 className="font-semibold text-sm mb-1 text-gray-900">Mensajes</h4>
                <p className="text-xs text-gray-500">Chat con clientes</p>
              </CardContent>
            </Card>

            <Card className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <CardContent className="p-4 text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <BarChart3 className="w-6 h-6 text-purple-600" />
                </div>
                <h4 className="font-semibold text-sm mb-1 text-gray-900">Estadísticas</h4>
                <p className="text-xs text-gray-500">Progreso de clientes</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Navigation */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="px-6">
          <nav className="flex space-x-8">
            {[
              { key: 'overview', label: 'Resumen', icon: BarChart3 },
              { key: 'clients', label: 'Clientes', icon: Users },
              { key: 'routines', label: 'Rutinas', icon: Target },
              { key: 'exercises', label: 'Ejercicios', icon: Activity },
              { key: 'messages', label: 'Mensajes', icon: MessageCircle },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.key
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <section className="px-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Clientes</h3>

            <div className="space-y-3">
              {/* Clientes activos primero */}
              {clientesActivos.slice(0, 5).map((cliente: any) => (
                    <div 
                      key={cliente.id} 
                      className="flex items-center justify-between p-3 bg-white rounded-lg border hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                            {cliente.nombre?.charAt(0)?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-medium text-gray-900">{cliente.nombre || 'Usuario'}</h4>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleIniciarChat(cliente.id, cliente.nombre)}
                          className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Chat
                        </Button>
                        <Badge variant="default" className="bg-green-100 text-green-700 border-green-200">
                          Activo
                        </Badge>
                      </div>
                    </div>
                  ))}

              {/* Clientes pendientes */}
              {clientesPendientes.slice(0, 2).map((cliente: any) => (
                <Card key={cliente.id} className="bg-white shadow-sm border-orange-200">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-12 h-12">
                          <AvatarFallback className="bg-gray-300 text-gray-700 font-semibold">
                            {cliente.nombre?.charAt(0)?.toUpperCase() || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-gray-900">{cliente.nombre}</h4>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                          <p className="text-xs text-orange-600 font-medium mt-1">Completar registro</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Pendiente
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Clients Tab */}
        {activeTab === 'clients' && (
          <section className="px-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Todos los Clientes</h3>
            {/* Aquí puedes mostrar la lista completa de clientes */}
            <p>Lista completa de clientes aquí...</p>
          </section>
        )}

        {/* Routines Tab */}
        {activeTab === 'routines' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Gestión de Rutinas</h2>
              <Button onClick={() => setLocation("/trainer/routines")} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Nueva Rutina
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Rutinas Activas */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Target className="w-5 h-5 text-green-600" />
                    <span>Rutinas Activas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600 mb-2">12</div>
                  <p className="text-gray-600">En uso por clientes</p>
                </CardContent>
              </Card>

              {/* Rutinas Favoritas */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Star className="w-5 h-5 text-yellow-600" />
                    <span>Más Populares</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-600 mb-2">8</div>
                  <p className="text-gray-600">Con mejores ratings</p>
                </CardContent>
              </Card>

              {/* Total Rutinas */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Activity className="w-5 h-5 text-blue-600" />
                    <span>Total Rutinas</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600 mb-2">24</div>
                  <p className="text-gray-600">Rutinas creadas</p>
                </CardContent>
              </Card>
            </div>

            {/* Lista de Rutinas Recientes */}
            <Card>
              <CardHeader>
                <CardTitle>Rutinas Recientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { name: "Rutina Full Body Principiante", clients: 8, created: "2 días atrás" },
                    { name: "HIIT Cardiovascular", clients: 6, created: "5 días atrás" },
                    { name: "Fuerza Tren Superior", clients: 4, created: "1 semana atrás" },
                  ].map((routine, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <h3 className="font-semibold text-gray-900">{routine.name}</h3>
                        <p className="text-sm text-gray-600">{routine.clients} clientes • {routine.created}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Exercises Tab */}
        {activeTab === 'exercises' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Biblioteca de Ejercicios</h2>
              <Button onClick={() => setLocation("/trainer/exercises")} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="w-4 h-4 mr-2" />
                Nuevo Ejercicio
              </Button>
            </div>

            {/* Estadísticas de Ejercicios */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Dumbbell className="w-5 h-5 text-blue-600" />
                    <span>Total Ejercicios</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {ejercicios?.length || 0}
                  </div>
                  <p className="text-gray-600">En biblioteca</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Target className="w-5 h-5 text-green-600" />
                    <span>Por Grupo Muscular</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600 mb-2">8</div>
                  <p className="text-gray-600">Grupos diferentes</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Zap className="w-5 h-5 text-yellow-600" />
                    <span>Más Usados</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-yellow-600 mb-2">15</div>
                  <p className="text-gray-600">En rutinas activas</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                    <span>Nuevos esta semana</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-purple-600 mb-2">3</div>
                  <p className="text-gray-600">Ejercicios agregados</p>
                </CardContent>
              </Card>
            </div>

            {/* Categorías de Ejercicios */}
            <Card>
              <CardHeader>
                <CardTitle>Ejercicios por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {[
                    { name: "Cardio", count: 8, color: "bg-red-100 text-red-700", icon: "❤️", description: "Ejercicios cardiovasculares" },
                    { name: "Fuerza", count: 15, color: "bg-blue-100 text-blue-700", icon: "💪", description: "Entrenamiento de fuerza" },
                    { name: "Flexibilidad", count: 6, color: "bg-green-100 text-green-700", icon: "🧘", description: "Ejercicios de flexibilidad" },
                    { name: "Resistencia", count: 12, color: "bg-yellow-100 text-yellow-700", icon: "⚡", description: "Entrenamiento de resistencia" },
                    { name: "Equilibrio", count: 5, color: "bg-purple-100 text-purple-700", icon: "⚖️", description: "Ejercicios de equilibrio" },
                    { name: "Funcional", count: 10, color: "bg-orange-100 text-orange-700", icon: "🎯", description: "Entrenamiento funcional" },
                  ].map((category, index) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl">{category.icon}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${category.color}`}>
                          {category.count}
                        </span>
                      </div>
                      <h3 className="font-semibold text-gray-900">{category.name}</h3>
                      <p className="text-xs text-gray-600 mb-1">{category.description}</p>
                      <p className="text-sm text-gray-500">ejercicios</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Ejercicios Recientes */}
            <Card>
              <CardHeader>
                <CardTitle>Ejercicios Más Recientes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {ejercicios?.slice(0, 5).map((ejercicio: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                          <Dumbbell className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{ejercicio.nombre}</h3>
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              ejercicio.dificultad === 'principiante' ? 'bg-green-100 text-green-700' :
                              ejercicio.dificultad === 'intermedio' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {ejercicio.dificultad}
                            </span>
                            <span className="text-sm text-gray-600">{ejercicio.parteCuerpo}</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  )) || (
                    <div className="text-center py-8">
                      <Dumbbell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No hay ejercicios disponibles</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Messages Tab */}
        {activeTab === 'messages' && (
          <section className="px-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Mensajes</h3>
            {/* Aquí puedes mostrar la lista de mensajes */}
            <p>Lista de mensajes aquí...</p>
          </section>
        )}


        {/* Conversaciones recientes */}
        {Array.isArray(conversaciones) && conversaciones.length > 0 && (
          <section className="px-4 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Mensajes Recientes</h3>
              <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-700" onClick={handleChatAction}>
                Ver todos
              </Button>
            </div>

            <div className="space-y-3">
              {Array.isArray(conversaciones) ? conversaciones.slice(0, 3).map((conv: any) => (
                <Card key={conv.id} className="bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => handleClientClick(conv.usuario.id)}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="w-12 h-12">
                            <AvatarFallback className="bg-gradient-to-r from-green-500 to-blue-500 text-white font-semibold">
                              {conv.usuario.nombre?.charAt(0)?.toUpperCase() || '?'}
                            </AvatarFallback>
                          </Avatar>
                          {conv.mensajesNoLeidos > 0 && (
                            <div className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-bold">{conv.mensajesNoLeidos > 9 ? '9+' : conv.mensajesNoLeidos}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 truncate">{conv.usuario.nombre}</h4>
                          <p className="text-sm text-gray-500 truncate">{conv.ultimoMensaje || 'Sin mensajes'}</p>
                          <p className="text-xs text-gray-400">
                            {formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                              addSuffix: true, 
                              locale: es 
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {conv.mensajesNoLeidos > 0 && (
                          <Badge className="bg-red-100 text-red-700 border-red-200">
                            <MessageCircle className="w-3 h-3 mr-1"/><replit_final_file>
                            Nuevo
                          </Badge>
                        )}
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )) : null}
            </div>
          </section>
        )}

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

          {loadingUsers ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="bg-white">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded animate-pulse w-1/2"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : Array.isArray(usuarios) && usuarios.length > 0 ? (
            <div className="space-y-3">
              {/* Clientes activos primero */}
              {clientesActivos.slice(0, 5).map((cliente: any) => (
                    <div 
                      key={cliente.id} 
                      className="flex items-center justify-between p-3 bg-white rounded-lg border hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold">
                            {cliente.nombre?.charAt(0)?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-medium text-gray-900">{cliente.nombre || 'Usuario'}</h4>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleIniciarChat(cliente.id, cliente.nombre)}
                          className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        >
                          <MessageCircle className="w-3 h-3 mr-1" />
                          Chat
                        </Button>
                        <Badge variant="default" className="bg-green-100 text-green-700 border-green-200">
                          Activo
                        </Badge>
                      </div>
                    </div>
                  ))}

              {/* Clientes pendientes */}
              {clientesPendientes.slice(0, 2).map((cliente: any) => (
                <Card key={cliente.id} className="bg-white shadow-sm border-orange-200">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-12 h-12">
                          <AvatarFallback className="bg-gray-300 text-gray-700 font-semibold">
                            {cliente.nombre?.charAt(0)?.toUpperCase() || '?'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-gray-900">{cliente.nombre}</h4>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                          <p className="text-xs text-orange-600 font-medium mt-1">Completar registro</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Pendiente
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-gray-400" />
                </div>
                <h4 className="font-semibold mb-2 text-gray-900">No tienes clientes aún</h4>
                <p className="text-sm text-gray-500 mb-4">
                  Los usuarios que se registren aparecerán aquí
                </p>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Invitar clientes
                </Button>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Resumen de actividad reciente */}
        {Array.isArray(conversaciones) && conversaciones.length > 0 && (
          <section className="px-4 mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Actividad Reciente</h3>
            <Card className="bg-white shadow-sm">
              <CardContent className="p-4">
                <div className="space-y-3">
                  {Array.isArray(conversaciones) ? conversaciones.slice(0, 3).map((conv: any) => (
                    <div key={conv.id} className="flex items-center space-x-3 py-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">
                          Nuevo mensaje de <span className="font-medium">{conv.usuario?.nombre}</span>
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(conv.fechaUltimoMensaje), { 
                            addSuffix: true, 
                            locale: es 
                          })}
                        </p>
                      </div>
                      <Clock className="w-4 h-4 text-gray-400" />
                    </div>
                  )) : null}
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full mt-3 text-blue-600 hover:text-blue-700"
                  onClick={handleChatAction}
                >
                  Ver todos los mensajes
                </Button>
              </CardContent>
            </Card>
          </section>
        )}
      </main>

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}