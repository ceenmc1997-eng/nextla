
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  Eye,
  Scale,
  Ruler,
  Mail,
  Phone,
  MapPin,
  Award,
  Timer,
  Zap
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";
import type { User as Usuario } from "../../../shared/schema";

interface ProgresoData {
  id: number;
  usuarioId: number;
  peso: number;
  fecha: string;
  notas?: string;
}

interface SesionData {
  fecha: string;
  activo: boolean;
}

export default function TrainerProgress() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<Usuario | null>(null);
  const [showProgressDialog, setShowProgressDialog] = useState(false);

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Obtener usuarios reales de la base de datos
  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery<Usuario[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user
  });

  // Obtener progreso de un usuario específico
  const { data: progresoUsuario = [], isLoading: loadingProgreso } = useQuery<ProgresoData[]>({
    queryKey: [`/api/progreso/${selectedUser?.id}`],
    enabled: !!selectedUser?.id
  });

  // Obtener sesiones de login de la semana del usuario seleccionado
  const { data: sesionesUsuario = [], isLoading: loadingSesiones } = useQuery<SesionData[]>({
    queryKey: [`/api/sesiones/semana/${selectedUser?.id}`],
    enabled: !!selectedUser?.id
  });

  // Filtrar solo usuarios con rol "usuario" y registro completo
  const usuariosClientes = usuarios.filter((u: Usuario) => 
    u.rol === "usuario" && u.registroCompleto
  );
  
  const filteredUsuarios = usuariosClientes.filter((usuario: Usuario) => {
    const matchesSearch = usuario.nombre?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         usuario.email?.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesSearch;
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

  const getObjetivoIcon = (objetivo: string) => {
    switch (objetivo) {
      case "perder_peso":
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      case "ganar_musculo":
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case "mantenimiento":
        return <Minus className="w-4 h-4 text-blue-500" />;
      case "tonificar":
        return <Target className="w-4 h-4 text-purple-500" />;
      default:
        return <Target className="w-4 h-4 text-gray-500" />;
    }
  };

  const getObjetivoColor = (objetivo: string) => {
    switch (objetivo) {
      case "perder_peso":
        return "bg-red-100 text-red-700 border-red-200";
      case "ganar_musculo":
        return "bg-green-100 text-green-700 border-green-200";
      case "mantenimiento":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "tonificar":
        return "bg-purple-100 text-purple-700 border-purple-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const statsProgreso = selectedUser ? calcularEstadisticasProgreso(progresoUsuario) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />
      
      <main className="pb-20">
        {/* Header */}
        <section className="px-3 py-4">
          <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-4 text-white">
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-xl font-bold mb-1">Progreso de Clientes</h1>
                <p className="text-green-100 text-sm">Monitorea el avance de tus usuarios</p>
              </div>
              <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center flex-shrink-0">
                <BarChart3 className="w-6 h-6" />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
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
                    <p className="text-xs opacity-90 leading-tight">Activos</p>
                    <p className="text-lg font-bold leading-tight">{usuariosClientes.filter(u => u.registroCompleto).length}</p>
                  </div>
                </div>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs opacity-90 leading-tight">Días Activos</p>
                    <p className="text-lg font-bold leading-tight">
                      {usuariosClientes.length > 0 
                        ? Math.round(usuariosClientes.reduce((sum, u) => sum + (u.rachaDiasActivos || 0), 0) / usuariosClientes.length)
                        : 0
                      }
                    </p>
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
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por nombre o email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Lista de usuarios */}
        <section className="px-3">
          {loadingUsuarios ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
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
          ) : filteredUsuarios.length > 0 ? (
            <div className="space-y-3">
              {filteredUsuarios.map((usuario: Usuario) => (
                <Card key={usuario.id} className="bg-white shadow-sm hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <Avatar className="w-12 h-12 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-to-r from-blue-500 to-green-500 text-white font-semibold">
                          {usuario.nombre?.charAt(0)?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-2">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate text-sm">{usuario.nombre}</h4>
                            <p className="text-xs text-gray-500 truncate flex items-center">
                              <Mail className="w-3 h-3 mr-1 flex-shrink-0" />
                              {usuario.email}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
                            <Badge className={`text-xs ${getObjetivoColor(usuario.objetivo || '')}`}>
                              {getObjetivoIcon(usuario.objetivo || '')}
                              <span className="ml-1 capitalize">{usuario.objetivo?.replace('_', ' ')}</span>
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs text-gray-600 mb-3">
                          <div className="flex items-center space-x-1">
                            <Weight className="w-3 h-3 flex-shrink-0" />
                            <span>{usuario.peso}kg</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Activity className="w-3 h-3 flex-shrink-0" />
                            <span>Días activos: {usuario.rachaDiasActivos || 0}</span>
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

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewProgress(usuario)}
                          className="w-full text-xs h-8"
                        >
                          <Eye className="w-3 h-3 mr-1" />
                          Ver Progreso Detallado
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {searchQuery ? "No se encontraron clientes" : "No hay clientes registrados"}
                </h3>
                <p className="text-gray-500">
                  {searchQuery 
                    ? "Intenta ajustar los filtros de búsqueda"
                    : "Los clientes aparecerán aquí una vez que se registren"
                  }
                </p>
              </CardContent>
            </Card>
          )}
        </section>
      </main>

      {/* Modal de Progreso Detallado */}
      <Dialog open={showProgressDialog} onOpenChange={setShowProgressDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12">
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-green-500 text-white font-semibold">
                  {selectedUser?.nombre?.charAt(0)?.toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle className="text-lg font-bold">{selectedUser?.nombre}</DialogTitle>
                <DialogDescription className="text-sm text-gray-600">
                  Progreso y estadísticas detalladas
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-6 py-4">
              {/* Información Personal */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  Información Personal
                </h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700 truncate">{selectedUser.email}</span>
                  </div>
                  {selectedUser.telefono && (
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-gray-500" />
                      <span className="text-gray-700">{selectedUser.telefono}</span>
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">{selectedUser.edad} años</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700 capitalize">{selectedUser.experiencia}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Timer className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700">{selectedUser.entrenamientosPorSemana}/semana</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Zap className="w-4 h-4 text-gray-500" />
                    <span className="text-gray-700 capitalize">{selectedUser.nivelActividad?.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>

              {/* Objetivo */}
              <div className="bg-blue-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Target className="w-4 h-4 mr-2" />
                  Objetivo
                </h3>
                <Badge className={`${getObjetivoColor(selectedUser.objetivo || '')} text-sm px-3 py-1`}>
                  {getObjetivoIcon(selectedUser.objetivo || '')}
                  <span className="ml-2 capitalize">{selectedUser.objetivo?.replace('_', ' ')}</span>
                </Badge>
              </div>

              {/* Medidas Actuales */}
              <div className="bg-green-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Scale className="w-4 h-4 mr-2" />
                  Medidas Actuales
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center bg-white rounded-lg p-3">
                    <Weight className="w-6 h-6 text-green-600 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-gray-900">
                      {statsProgreso ? statsProgreso.pesoActual : selectedUser.peso}
                    </p>
                    <p className="text-xs text-gray-600">Peso Actual (kg)</p>
                    {statsProgreso && (
                      <p className="text-xs text-gray-500 mt-1">
                        Inicial: {selectedUser.peso}kg
                      </p>
                    )}
                  </div>
                  <div className="text-center bg-white rounded-lg p-3">
                    <Ruler className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                    <p className="text-2xl font-bold text-gray-900">{selectedUser.altura}</p>
                    <p className="text-xs text-gray-600">Altura (cm)</p>
                    <p className="text-xs text-gray-500 mt-1">Sin cambios</p>
                  </div>
                </div>
                
                {/* Indicador visual del cambio */}
                {statsProgreso && statsProgreso.cambioTotal !== 0 && (
                  <div className="mt-3 text-center">
                    <div className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium ${
                      statsProgreso.cambioTotal > 0 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {statsProgreso.tendencia === 'aumento' && <TrendingUp className="w-3 h-3" />}
                      {statsProgreso.tendencia === 'disminucion' && <TrendingDown className="w-3 h-3" />}
                      <span>
                        {statsProgreso.cambioTotal > 0 ? '+' : ''}{statsProgreso.cambioTotal.toFixed(1)}kg desde el registro inicial
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Progreso de Peso */}
              <div className="bg-purple-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Progreso de Peso
                </h3>
                
                {loadingProgreso ? (
                  <div className="text-center py-4">
                    <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Cargando progreso...</p>
                  </div>
                ) : statsProgreso ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center bg-white rounded-lg p-3">
                        <p className="text-lg font-bold text-gray-900">{statsProgreso.pesoInicial}kg</p>
                        <p className="text-xs text-gray-600">Peso Inicial</p>
                      </div>
                      <div className="text-center bg-white rounded-lg p-3">
                        <p className="text-lg font-bold text-gray-900">{statsProgreso.pesoActual}kg</p>
                        <p className="text-xs text-gray-600">Peso Actual</p>
                      </div>
                      <div className="text-center bg-white rounded-lg p-3">
                        <div className="flex items-center justify-center space-x-1">
                          {statsProgreso.tendencia === 'aumento' && <TrendingUp className="w-4 h-4 text-green-600" />}
                          {statsProgreso.tendencia === 'disminucion' && <TrendingDown className="w-4 h-4 text-red-600" />}
                          {statsProgreso.tendencia === 'mantenimiento' && <Minus className="w-4 h-4 text-blue-600" />}
                          <p className={`text-lg font-bold ${
                            statsProgreso.cambioTotal > 0 ? 'text-green-600' : 
                            statsProgreso.cambioTotal < 0 ? 'text-red-600' : 'text-blue-600'
                          }`}>
                            {statsProgreso.cambioTotal > 0 ? '+' : ''}{statsProgreso.cambioTotal.toFixed(1)}kg
                          </p>
                        </div>
                        <p className="text-xs text-gray-600">Cambio Total</p>
                      </div>
                    </div>
                    
                    <div className="bg-white rounded-lg p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Total de registros:</span>
                        <span className="font-semibold">{statsProgreso.registros}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Última actualización:</span>
                        <span className="font-semibold">
                          {format(new Date(statsProgreso.ultimaActualizacion), 'dd/MM/yyyy', { locale: es })}
                        </span>
                      </div>
                    </div>
                    
                    {/* Notas de progreso de los últimos 15 días */}
                    {(() => {
                      const hace15Dias = new Date();
                      hace15Dias.setDate(hace15Dias.getDate() - 15);
                      
                      const notasRecientes = progresoUsuario
                        .filter(p => p.notas && new Date(p.fecha) >= hace15Dias)
                        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                        .slice(0, 5); // Mostrar máximo 5 notas más recientes
                      
                      return notasRecientes.length > 0 ? (
                        <div className="bg-white rounded-lg p-3 mt-3 border-l-4 border-purple-500">
                          <h4 className="font-semibold text-gray-900 mb-2 text-sm flex items-center">
                            <svg className="w-4 h-4 mr-1 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            Notas de progreso (últimos 15 días)
                          </h4>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {notasRecientes.map((item, index) => (
                              <div key={index} className="bg-purple-50 rounded-lg p-2">
                                <div className="flex items-start justify-between">
                                  <p className="text-xs text-gray-700 leading-relaxed flex-1">
                                    "{item.notas}"
                                  </p>
                                  <div className="ml-2 flex-shrink-0">
                                    <span className="text-xs text-purple-600 font-medium">
                                      {item.peso}kg
                                    </span>
                                  </div>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                  {format(new Date(item.fecha), 'dd/MM/yyyy', { locale: es })}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="bg-gray-50 rounded-lg p-3 mt-3 text-center">
                          <svg className="w-8 h-8 text-gray-300 mx-auto mb-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          <p className="text-xs text-gray-500">Sin notas en los últimos 15 días</p>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Sin registros de progreso</p>
                    <p className="text-xs text-gray-500">El usuario aún no ha registrado su progreso</p>
                  </div>
                )}
              </div>

              {/* Días de Login */}
              <div className="bg-blue-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  Actividad Semanal
                </h3>
                
                {loadingSesiones ? (
                  <div className="text-center py-4">
                    <div className="w-6 h-6 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Cargando actividad...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600 text-center">
                      Últimos 7 días de actividad
                    </p>
                    
                    <div className="flex justify-center space-x-2">
                      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((dia, index) => {
                        const sesionDelDia = sesionesUsuario[index];
                        const isActive = sesionDelDia?.activo || false;
                        const fecha = sesionDelDia?.fecha || '';
                        const fechaObj = fecha ? new Date(fecha) : null;
                        const esHoy = fechaObj ? format(fechaObj, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd') : false;
                        
                        return (
                          <div key={index} className="flex flex-col items-center space-y-1">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                              isActive 
                                ? 'bg-green-500 text-white border-green-600' 
                                : 'bg-red-100 text-red-600 border-red-300'
                            } ${esHoy ? 'ring-2 ring-blue-400 ring-offset-2' : ''}`}>
                              {dia}
                            </div>
                            {fechaObj && (
                              <span className="text-xs text-gray-500">
                                {format(fechaObj, 'd')}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="flex items-center justify-center gap-4 text-xs text-gray-600 mt-4">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span>Activo</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-red-100 border border-red-300 rounded-full"></div>
                        <span>Inactivo</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                        <span>Hoy</span>
                      </div>
                    </div>
                    
                    <div className="text-center pt-2 border-t border-blue-200">
                      <p className="text-sm font-medium text-gray-700">
                        Días activos esta semana: {sesionesUsuario.filter(s => s.activo).length}/7
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Información de Registro */}
              <div className="bg-gray-50 rounded-xl p-4">
                <h3 className="font-semibold text-gray-900 mb-2 flex items-center">
                  <User className="w-4 h-4 mr-2" />
                  Registro
                </h3>
                <p className="text-sm text-gray-600">
                  Miembro desde {formatDistanceToNow(new Date(selectedUser.createdAt), { 
                    addSuffix: true, 
                    locale: es 
                  })}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <BottomNavigation currentPath="/trainer" />
    </div>
  );
}
