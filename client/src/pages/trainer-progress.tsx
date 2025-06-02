import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Users, 
  Search,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  Calendar,
  Weight,
  Activity,
  BarChart3,
  User,
  Filter,
  Eye,
  ArrowRight
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";

interface Usuario {
  id: number;
  nombre: string;
  email: string;
  registroCompleto: boolean;
  objetivo: string;
  peso: string;
  altura: number;
  createdAt: string;
  rol: string;
}

interface ProgresoData {
  id: number;
  peso: number;
  fecha: string;
  porcentajeGrasaCorporal?: number;
  masaMuscular?: number;
  notas?: string;
}

export default function TrainerProgress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterObjective, setFilterObjective] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
  const [showProgressDialog, setShowProgressDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Query para obtener usuarios
  const { data: usuarios = [], isLoading: loadingUsers } = useQuery<Usuario[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  // Query para obtener progreso del usuario seleccionado
  const { data: progresoUsuario = [], isLoading: loadingProgress } = useQuery<ProgresoData[]>({
    queryKey: ["/api/progreso", selectedUser?.id],
    enabled: !!selectedUser,
    queryFn: async () => {
      const response = await fetch(`/api/progreso/${selectedUser!.id}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener progreso');
      return response.json();
    }
  });

  // Filtrar usuarios, solo mostrar los de rol "usuario"
  const usuariosClientes = usuarios.filter((u: Usuario) => u.rol === "usuario" && u.registroCompleto);

  const filteredUsuarios = usuariosClientes.filter((usuario: Usuario) => {
    const matchesSearch = usuario.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         usuario.email?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesObjective = filterObjective === "all" || usuario.objetivo === filterObjective;

    return matchesSearch && matchesObjective;
  });

  // Calcular estadísticas del progreso
  const calcularEstadisticasProgreso = (progreso: ProgresoData[]) => {
    if (progreso.length === 0) return null;

    const sortedProgress = [...progreso].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
    const pesoInicial = sortedProgress[0]?.peso;
    const pesoActual = sortedProgress[sortedProgress.length - 1]?.peso;
    const cambioTotal = pesoActual - pesoInicial;
    const ultimaActualizacion = sortedProgress[sortedProgress.length - 1]?.fecha;

    return {
      pesoInicial,
      pesoActual,
      cambioTotal,
      registros: progreso.length,
      ultimaActualizacion,
      tendencia: cambioTotal > 0 ? 'aumento' : cambioTotal < 0 ? 'disminucion' : 'mantenimiento'
    };
  };

  const handleViewProgress = (usuario: Usuario) => {
    setSelectedUser(usuario);
    setShowProgressDialog(true);
  };

  const getTendenciaIcon = (tendencia: string) => {
    switch (tendencia) {
      case 'aumento':
        return <TrendingUp className="w-4 h-4 text-orange-500" />;
      case 'disminucion':
        return <TrendingDown className="w-4 h-4 text-green-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getObjetivoColor = (objetivo: string) => {
    switch (objetivo) {
      case 'perder_peso':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'ganar_musculo':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'mantenimiento':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'tonificar':
        return 'bg-purple-100 text-purple-700 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const formatObjetivo = (objetivo: string) => {
    switch (objetivo) {
      case 'perder_peso':
        return 'Perder Peso';
      case 'ganar_musculo':
        return 'Ganar Músculo';
      case 'mantenimiento':
        return 'Mantenimiento';
      case 'tonificar':
        return 'Tonificar';
      default:
        return objetivo;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header */}
        <section className="px-3 py-4">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl p-4 text-white">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-bold mb-1 leading-tight">Progreso de Clientes</h1>
                <p className="text-purple-100 text-sm">Monitorea el progreso de tus usuarios</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center ml-3 flex-shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs opacity-90 leading-tight">Total Clientes</p>
                    <p className="text-lg font-bold leading-tight">{usuariosClientes.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Activity className="w-4 h-4 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs opacity-90 leading-tight">Activos Hoy</p>
                    <p className="text-lg font-bold leading-tight">{usuariosClientes.filter(u => {
                      const today = new Date().toDateString();
                      const userDate = new Date(u.createdAt).toDateString();
                      return userDate === today;
                    }).length}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filtros */}
        <section className="px-3 mb-4">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-3">
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar por nombre o email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 text-sm"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <Select value={filterObjective} onValueChange={setFilterObjective}>
                    <SelectTrigger className="w-full text-sm">
                      <SelectValue placeholder="Filtrar por objetivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los objetivos</SelectItem>
                      <SelectItem value="perder_peso">Perder Peso</SelectItem>
                      <SelectItem value="ganar_musculo">Ganar Músculo</SelectItem>
                      <SelectItem value="mantenimiento">Mantenimiento</SelectItem>
                      <SelectItem value="tonificar">Tonificar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de Usuarios */}
        <section className="px-3 mb-6">
          <div className="space-y-2">
            {loadingUsers ? (
              // Loading skeleton
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="bg-white shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse flex-shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <div className="h-3 bg-gray-200 rounded animate-pulse mb-2"></div>
                        <div className="h-2 bg-gray-200 rounded animate-pulse w-2/3"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : filteredUsuarios.length > 0 ? (
              filteredUsuarios.map((usuario: Usuario) => (
                <Card key={usuario.id} className="bg-white shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-3">
                    <div className="flex items-start space-x-3">
                      <Avatar className="w-10 h-10 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-sm">
                          {usuario.nombre?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col space-y-1 mb-2">
                          <div className="flex items-start justify-between">
                            <h4 className="font-semibold text-gray-900 text-sm leading-tight truncate pr-2">{usuario.nombre}</h4>
                            <Button
                              size="sm"
                              onClick={() => handleViewProgress(usuario)}
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-2 py-1 h-7 flex-shrink-0"
                            >
                              <Eye className="w-3 h-3 mr-1" />
                              Ver
                            </Button>
                          </div>
                          <Badge className={`${getObjetivoColor(usuario.objetivo)} text-xs w-fit`}>
                            {formatObjetivo(usuario.objetivo)}
                          </Badge>
                        </div>

                        <p className="text-xs text-gray-500 truncate mb-2">{usuario.email}</p>

                        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                          <div className="flex items-center space-x-1">
                            <Weight className="w-3 h-3 flex-shrink-0" />
                            <span>{usuario.peso}kg</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Target className="w-3 h-3 flex-shrink-0" />
                            <span>{usuario.altura}cm</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">
                              {formatDistanceToNow(new Date(usuario.createdAt), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white shadow-sm">
                <CardContent className="p-8 text-center">
                  <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {searchQuery || filterObjective !== "all" ? "No se encontraron clientes" : "No hay clientes registrados"}
                  </h3>
                  <p className="text-gray-500">
                    {searchQuery || filterObjective !== "all" 
                      ? "Intenta ajustar los filtros de búsqueda" 
                      : "Los usuarios que se registren aparecerán aquí"
                    }
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* Dialog de Progreso del Usuario */}
        <Dialog open={showProgressDialog} onOpenChange={setShowProgressDialog}>
          <DialogContent className="w-full max-w-md mx-auto max-h-[85vh] p-6 bg-white rounded-xl shadow-lg border">
            <DialogHeader className="pb-4">
              <DialogTitle className="flex items-center space-x-3 text-xl font-semibold text-gray-900">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white font-bold text-sm">
                    {selectedUser?.nombre?.charAt(0)?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">Progreso de {selectedUser?.nombre}</span>
              </DialogTitle>
              <DialogDescription className="text-gray-600">
                Historial de progreso y estadísticas del cliente
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-rounded scrollbar-track-gray-100 scrollbar-thumb-gray-300">
              {loadingProgress ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-20 bg-gray-100 rounded animate-pulse"></div>
                  ))}
                </div>
              ) : progresoUsuario.length > 0 ? (
                <>
                  {/* Estadísticas Resumen */}
                  {(() => {
                    const stats = calcularEstadisticasProgreso(progresoUsuario);
                    return stats ? (
                      <Card className="bg-blue-50 border border-blue-100">
                        <CardContent className="p-4">
                          <div className="grid grid-cols-2 gap-4 text-center">
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-1">Peso Inicial</p>
                              <p className="text-lg font-bold text-blue-900">{stats.pesoInicial} kg</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-1">Peso Actual</p>
                              <p className="text-lg font-bold text-blue-900">{stats.pesoActual} kg</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-1">Cambio Total</p>
                              <div className="flex items-center justify-center space-x-1">
                                {getTendenciaIcon(stats.tendencia)}
                                <span className={`text-lg font-bold ${
                                  stats.cambioTotal > 0 ? 'text-orange-600' : 
                                  stats.cambioTotal < 0 ? 'text-green-600' : 'text-gray-600'
                                }`}>
                                  {stats.cambioTotal > 0 ? '+' : ''}{stats.cambioTotal.toFixed(1)} kg
                                </span>
                              </div>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700 mb-1">Registros</p>
                              <p className="text-lg font-bold text-blue-900">{stats.registros}</p>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-blue-200">
                            <p className="text-sm text-gray-600 text-center leading-tight">
                              Última actualización: {formatDistanceToNow(new Date(stats.ultimaActualizacion), { 
                                addSuffix: true, 
                                locale: es 
                              })}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ) : null;
                  })()}

                  {/* Historial de Progreso */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 flex items-center space-x-2">
                      <Activity className="w-5 h-5 text-gray-500" />
                      <span>Historial de Registros</span>
                    </h4>

                    {progresoUsuario
                      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                      .map((progreso) => (
                        <Card key={progreso.id} className="bg-gray-50 border border-gray-100">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-2">
                                <Weight className="w-4 h-4 text-blue-600 flex-shrink-0" />
                                <span className="font-bold text-gray-900">{progreso.peso} kg</span>
                              </div>
                              <span className="text-sm text-gray-500">
                                {format(new Date(progreso.fecha), 'dd/MM/yyyy', { locale: es })}
                              </span>
                            </div>

                            {progreso.porcentajeGrasaCorporal && (
                              <div className="text-sm text-gray-600 mb-2">
                                <span>Grasa corporal: {progreso.porcentajeGrasaCorporal}%</span>
                              </div>
                            )}

                            {progreso.masaMuscular && (
                              <div className="text-sm text-gray-600 mb-2">
                                <span>Masa muscular: {progreso.masaMuscular} kg</span>
                              </div>
                            )}

                            {progreso.notas && (
                              <div className="mt-3 p-3 bg-gray-100 rounded-md border-l-2 border-blue-300">
                                <p className="text-sm text-gray-600 italic leading-relaxed">"{progreso.notas}"</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-10">
                  <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h4 className="font-semibold text-gray-900 mb-2">Sin registros de progreso</h4>
                  <p className="text-sm text-gray-500">
                    Este cliente aún no ha registrado su progreso
                  </p>
                </div>
              )}
            </div>

            <div className="flex space-x-3 pt-5 border-t border-gray-200">
              <Button
                variant="secondary"
                onClick={() => setShowProgressDialog(false)}
                className="flex-1"
              >
                Cerrar
              </Button>
              <Button
                onClick={() => {
                  setShowProgressDialog(false);
                  setLocation(`/coach?cliente=${selectedUser?.id}`);
                }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                Ir al Chat
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}