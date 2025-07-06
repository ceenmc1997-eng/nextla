import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useWebSocket } from "@/hooks/use-websocket";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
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
  Zap,
  X
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { es } from "date-fns/locale";
import type { User as Usuario } from "../../../shared/schema";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ProgresoData {
  id: number;
  usuarioId: number;
  peso: number;
  fecha: string;
  notas?: string;
  fotos?: string[];
  porcentajeGrasa?: number;
  masaMuscular?: number;
  pecho?: number;
  cintura?: number;
  cadera?: number;
  brazoDerecho?: number;
  brazoIzquierdo?: number;
  piernaDerecha?: number;
  piernaIzquierda?: number;
  cuello?: number;
  muslo?: number;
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
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [showPhotoGallery, setShowPhotoGallery] = useState(false);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const queryClient = useQueryClient();

  // Helper para normalizar URLs de fotos
  const normalizePhotoUrl = (url: string): string => {
    if (!url) return '';
    // Remover comillas si existen y asegurar que empiece con /
    const cleanUrl = url.replace(/^["']|["']$/g, '');
    return cleanUrl.startsWith('/') ? cleanUrl : `/${cleanUrl}`;
  };

  // Manejo de teclas para navegación y cierre
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showPhotoGallery || fullscreenImage) {
        switch (e.key) {
          case 'Escape':
            closeImageModals();
            break;
          case 'ArrowLeft':
            if (showPhotoGallery) {
              e.preventDefault();
              prevPhoto();
            }
            break;
          case 'ArrowRight':
            if (showPhotoGallery) {
              e.preventDefault();
              nextPhoto();
            }
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [showPhotoGallery, fullscreenImage]);

  // Funciones para manejar fotos
  const openPhotoGallery = (photos: string[], index = 0) => {
    setGalleryPhotos(photos);
    setCurrentPhotoIndex(index);
    setShowPhotoGallery(true);
  };

  const openFullscreenImage = (imageUrl: string) => {
    setFullscreenImage(imageUrl);
  };

  const closeImageModals = () => {
    setFullscreenImage(null);
    setShowPhotoGallery(false);
  };

  // Navegación en galería
  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev + 1) % galleryPhotos.length);
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
  };

  // Constantes para detectar swipe
  const minSwipeDistance = 50;

  // Funciones para manejar swipe
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (showPhotoGallery && galleryPhotos.length > 1) {
      if (isLeftSwipe) {
        setSwipeDirection('left');
        setTimeout(() => setSwipeDirection(null), 200);
        nextPhoto();
      }
      if (isRightSwipe) {
        setSwipeDirection('right');
        setTimeout(() => setSwipeDirection(null), 200);
        prevPhoto();
      }
    }
  };

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Eliminamos WebSocket temporalmente para evitar reconexiones constantes
  // const { isConnected } = useWebSocket({...});
  const isConnected = false;

  // Obtener usuarios reales de la base de datos con actualizaciones muy controladas
  const { data: usuarios = [], isLoading: loadingUsuarios } = useQuery<Usuario[]>({
    queryKey: ["/api/usuarios"],
    enabled: !!user,
    refetchInterval: false, // Desactivar refetch automático completamente
    staleTime: 300000, // 5 minutos de cache
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  // Obtener progreso de un usuario específico con actualizaciones más controladas
  const { data: progresoUsuario = [], isLoading: loadingProgreso } = useQuery<ProgresoData[]>({
    queryKey: [`/api/progreso/${selectedUser?.id}`],
    enabled: !!selectedUser?.id,
    refetchInterval: false, // Solo refrescar manualmente o por WebSocket
    staleTime: 300000, // 5 minutos de cache para progreso
    refetchOnWindowFocus: false,
    refetchOnReconnect: false
  });

  // Obtener sesiones de login de la semana del usuario seleccionado
  const { data: sesionesUsuario = [], isLoading: loadingSesiones } = useQuery<SesionData[]>({
    queryKey: [`/api/sesiones/semana/${selectedUser?.id}`],
    enabled: !!selectedUser?.id,
    refetchInterval: 300000, // Refrescar cada 5 minutos para las sesiones
    staleTime: 120000, // 2 minutos de cache
    refetchOnWindowFocus: false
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

  // Eliminamos el efecto del WebSocket para evitar logs innecesarios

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
                <div className="flex items-center space-x-2 mb-1">
                  <h1 className="text-xl font-bold">Progreso de Clientes</h1>
                </div>
                <p className="text-green-100 text-sm">
                  Monitorea el avance de tus usuarios
                </p>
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
        <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-gray-50 overflow-y-auto">
          <DialogHeader className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 border-b border-blue-500/30 sticky top-0 z-30 shadow-sm">
            {/* Contenido principal del header - más compacto */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-white/20 text-white font-semibold text-sm">
                    {selectedUser?.nombre?.charAt(0)?.toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-sm font-semibold text-white leading-tight text-left">
                    {selectedUser?.nombre}
                  </DialogTitle>
                  <DialogDescription className="text-blue-100 text-xs leading-tight text-left">
                    Análisis de progreso
                  </DialogDescription>
                </div>
              </div>

              {/* Botón de cerrar */}
              <button
                onClick={() => setShowProgressDialog(false)}
                className="w-6 h-6 bg-white/15 hover:bg-white/25 rounded-full flex items-center justify-center transition-colors"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 p-4 pb-20">
              {/* Información Básica */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <User className="w-5 h-5 mr-2 text-blue-600" />
                  Información del Usuario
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
              <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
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
              <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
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

              {/* Historial de Progreso */}
                    <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                      <h4 className="font-semibold text-gray-900 mb-4 text-sm flex items-center">
                        <BarChart3 className="w-5 h-5 mr-2 text-green-600" />
                        Historial de Progreso
                      </h4>

                {loadingProgreso ? (
                  <div className="text-center py-4">
                    <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-sm text-gray-600">Cargando progreso...</p>
                  </div>
                ) : statsProgreso ? (
                  <div className="space-y-4">
                    {/* Métricas principales */}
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

                    {/* Datos adicionales del último registro */}
                    {(() => {
                      const ultimoRegistro = progresoUsuario
                        .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0];

                      if (!ultimoRegistro) return null;

                      const hasAdditionalData = ultimoRegistro.porcentajeGrasa || 
                                              ultimoRegistro.masa_muscular || 
                                              ultimoRegistro.medidas;

                      if (!hasAdditionalData) return null;

                      return (
                        <div className="bg-white rounded-lg p-3 border-l-4 border-blue-500">
                          <h4 className="font-semibold text-gray-900 mb-2 text-sm flex items-center">
                            <svg className="w-4 h-4 mr-1 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
                            </svg>
                            Composición Corporal Actual
                            <span className="ml-2 text-xs text-gray-500">
                              ({format(new Date(ultimoRegistro.fecha), 'dd/MM/yyyy', { locale: es })})
                            </span>
                          </h4>

                          <div className="grid grid-cols-2 gap-3">
                            {ultimoRegistro.porcentajeGrasa && (
                              <div className="bg-red-50 rounded-lg p-2 text-center">
                                <p className="text-sm font-bold text-red-700">{ultimoRegistro.porcentajeGrasa}%</p>
                                <p className="text-xs text-red-600">Grasa Corporal</p>
                              </div>
                            )}
                            {ultimoRegistro.masa_muscular && (
                              <div className="bg-green-50 rounded-lg p-2 text-center">
                                <p className="text-sm font-bold text-green-700">{ultimoRegistro.masa_muscular}kg</p>
                                <p className="text-xs text-green-600">Masa Muscular</p>
                              </div>
                            )}
                          </div>

                          {/* Medidas corporales */}
                          {ultimoRegistro.medidas && (
                            <div className="mt-3 pt-3 border-t border-gray-200">
                              <h5 className="text-xs font-medium text-gray-700 mb-2">Medidas Corporales:</h5>
                              <div className="grid grid-cols-3 gap-2 text-xs">
                                {ultimoRegistro.medidas.pecho && (
                                  <div className="bg-gray-50 rounded p-1 text-center">
                                    <span className="text-gray-600">Pecho: </span>
                                    <span className="font-medium">{ultimoRegistro.medidas.pecho}cm</span>
                                  </div>
                                )}
                                {ultimoRegistro.medidas.cintura && (
                                  <div className="bg-gray-50 rounded p-1 text-center">
                                    <span className="text-gray-600">Cintura: </span>
                                    <span className="font-medium">{ultimoRegistro.medidas.cintura}cm</span>
                                  </div>
                                )}
                                {ultimoRegistro.medidas.cadera && (
                                  <div className="bg-gray-50 rounded p-1 text-center">
                                    <span className="text-gray-600">Cadera: </span>
                                    <span className="font-medium">{ultimoRegistro.medidas.cadera}cm</span>
                                  </div>
                                )}
                                {ultimoRegistro.medidas.brazo && (
                                  <div className="bg-gray-50 rounded p-1 text-center">
                                    <span className="text-gray-600">Brazo: </span>
                                    <span className="font-medium">{ultimoRegistro.medidas.brazo}cm</span>
                                  </div>
                                )}
                                {ultimoRegistro.medidas.muslo && (
                                  <div className="bg-gray-50 rounded p-1 text-center">
                                    <span className="text-gray-600">Muslo: </span>
                                    <span className="font-medium">{ultimoRegistro.medidas.muslo}cm</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Gráfica de evolución del peso */}
                    {progresoUsuario.length >= 1 && (
                      <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
                        <h4 className="font-semibold text-gray-900 mb-4 text-sm flex items-center">
                          <svg className="w-5 h-5 mr-2 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                          </svg>
                          Evolución Completa del Progreso
                        </h4>

                        <div className="h-64">
                          {(() => {
                            const sortedData = [...progresoUsuario].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());

                            // Verificar qué tipos de datos están disponibles
                            const hasPeso = sortedData.some(p => p.peso);
                            const hasGrasa = sortedData.some(p => p.porcentajeGrasa);
                            const hasMusculo = sortedData.some(p => p.masa_muscular);
                            const hasMedidas = sortedData.some(p => p.medidas && (p.medidas.pecho || p.medidas.cintura || p.medidas.cadera || p.medidas.brazo || p.medidas.muslo));

                            const datasets = [];

                            // Dataset para peso (siempre presente)
                            if (hasPeso) {
                              datasets.push({
                                label: 'Peso (kg)',
                                data: sortedData.map(p => p.peso ? parseFloat(p.peso.toString()) : null),
                                borderColor: '#3B82F6',
                                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                borderWidth: 3,
                                pointBackgroundColor: '#3B82F6',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 5,
                                pointHoverRadius: 7,
                                tension: 0.4,
                                fill: false,
                                yAxisID: 'y'
                              });
                            }

                            // Dataset para masa muscular
                            if (hasMusculo) {
                              datasets.push({
                                label: 'Masa Muscular (kg)',
                                data: sortedData.map(p => p.masa_muscular ? parseFloat(p.masa_muscular.toString()) : null),
                                borderColor: '#10B981',
                                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                borderWidth: 3,
                                pointBackgroundColor: '#10B981',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 5,
                                pointHoverRadius: 7,
                                tension: 0.4,
                                fill: false,
                                yAxisID: 'y'
                              });
                            }

                            // Dataset para porcentaje de grasa
                            if (hasGrasa) {
                              datasets.push({
                                label: 'Grasa Corporal (%)',
                                data: sortedData.map(p => p.porcentajeGrasa ? parseFloat(p.porcentajeGrasa.toString()) : null),
                                borderColor: '#F59E0B',
                                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                                borderWidth: 3,
                                pointBackgroundColor: '#F59E0B',
                                pointBorderColor: '#FFFFFF',
                                pointBorderWidth: 2,
                                pointRadius: 5,
                                pointHoverRadius: 7,
                                tension: 0.4,
                                fill: false,
                                yAxisID: 'y1'
                              });
                            }

                            // Datasets para medidas corporales principales
                            if (hasMedidas) {
                              const medidaColors = {
                                pecho: '#8B5CF6',
                                cintura: '#EF4444', 
                                cadera: '#F97316',
                                brazo: '#06B6D4',
                                muslo: '#84CC16'
                              };

                              Object.entries(medidaColors).forEach(([medida, color]) => {
                                const hasThisMedida = sortedData.some(p => p.medidas && p.medidas[medida as keyof typeof p.medidas]);
                                if (hasThisMedida) {
                                  datasets.push({
                                    label: `${medida.charAt(0).toUpperCase() + medida.slice(1)} (cm)`,
                                    data: sortedData.map(p => p.medidas && p.medidas[medida as keyof typeof p.medidas] ? 
                                      parseFloat(p.medidas[medida as keyof typeof p.medidas].toString()) : null),
                                    borderColor: color,
                                    backgroundColor: color + '20',
                                    borderWidth: 2,
                                    pointBackgroundColor: color,
                                    pointBorderColor: '#FFFFFF',
                                    pointBorderWidth: 1,
                                    pointRadius: 4,
                                    pointHoverRadius: 6,
                                    tension: 0.4,
                                    fill: false,
                                    yAxisID: 'y2'
                                  });
                                }
                              });
                            }

                            const chartData = {
                              labels: sortedData.map(p => format(new Date(p.fecha), 'dd/MM', { locale: es })),
                              datasets
                            };

                            const chartOptions = {
                              responsive: true,
                              maintainAspectRatio: false,
                              interaction: {
                                mode: 'index' as const,
                                intersect: false,
                              },
                              plugins: {
                                legend: {
                                  display: true,
                                  position: 'top' as const,
                                  labels: {
                                    usePointStyle: true,
                                    padding: 15,
                                    font: {
                                      size: 10
                                    },
                                    filter: function(legendItem: any) {
                                      // Solo mostrar datasets que tienen datos
                                      return legendItem.text !== undefined;
                                    }
                                  }
                                },
                                tooltip: {
                                  backgroundColor: '#1F2937',
                                  titleColor: '#F9FAFB',
                                  bodyColor: '#F9FAFB',
                                  borderColor: '#374151',
                                  borderWidth: 1,
                                  cornerRadius: 8,
                                  displayColors: true,
                                  titleFont: { size: 12 },
                                  bodyFont: { size: 11 },
                                  padding: 12,
                                  callbacks: {
                                    title: function(context: any) {
                                      const index = context[0].dataIndex;
                                      return format(new Date(sortedData[index].fecha), 'dd MMMM yyyy', { locale: es });
                                    },
                                    label: function(context: any) {
                                      const label = context.dataset.label || '';
                                      const value = context.parsed.y;
                                      if (value === null) return null;

                                      if (label.includes('kg')) {
                                        return `${label}: ${value} kg`;
                                      } else if (label.includes('%')) {
                                        return `${label}: ${value}%`;
                                      } else if (label.includes('cm')) {
                                        return `${label}: ${value} cm`;
                                      }
                                      return `${label}: ${value}`;
                                    },
                                    afterBody: function(context: any) {
                                      const index = context[0].dataIndex;
                                      const registro = sortedData[index];
                                      if (registro.notas) {
                                        return [``, `Nota: "${registro.notas}"`];
                                      }
                                      return [];
                                    }
                                  }
                                }
                              },
                              scales: {
                                x: {
                                  grid: { 
                                    display: false 
                                  },
                                  ticks: {
                                    color: '#6B7280',
                                    font: { size: 10 },
                                    padding: 4,
                                    maxTicksLimit: 8
                                  },
                                  border: { display: false }
                                },
                                y: {
                                  type: 'linear' as const,
                                  display: true,
                                  position: 'left' as const,
                                  title: {
                                    display: true,
                                    text: 'Peso / Masa Muscular (kg)',
                                    font: { size: 10 },
                                    color: '#6B7280'
                                  },
                                  grid: {
                                    color: '#E5E7EB',
                                    lineWidth: 1
                                  },
                                  ticks: {
                                    color: '#6B7280',
                                    font: { size: 9 },
                                    padding: 4
                                  },
                                  border: { display: false }
                                },
                                y1: {
                                  type: 'linear' as const,
                                  display: hasGrasa,
                                  position: 'right' as const,
                                  title: {
                                    display: hasGrasa,
                                    text: 'Grasa Corporal (%)',
                                    font: { size: 10 },
                                    color: '#F59E0B'
                                  },
                                  grid: {
                                    drawOnChartArea: false,
                                  },
                                  ticks: {
                                    color: '#F59E0B',
                                    font: { size: 9 },
                                    padding: 4,
                                    callback: function(value: any) {
                                      return value + '%';
                                    }
                                  },
                                  border: { display: false }
                                },
                                y2: {
                                  type: 'linear' as const,
                                  display: false, // Oculto para no saturar, pero los datos se muestran
                                  position: 'right' as const,
                                }
                              }
                            };

                            return <Line data={chartData} options={chartOptions} />;
                          })()}
                        </div>

                        {/* Leyenda personalizada y estadísticas */}
                        <div className="mt-4 space-y-3">
                          <div className="flex flex-wrap gap-2 justify-center text-xs">
                            {(() => {
                              const sortedData = [...progresoUsuario].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                              const indicators = [];

                              if (sortedData.some(p => p.peso)) {
                                indicators.push(
                                  <div key="peso" className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                                    <span className="text-gray-600">Peso</span>
                                  </div>
                                );
                              }

                              if (sortedData.some(p => p.masa_muscular)) {
                                indicators.push(
                                  <div key="musculo" className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                    <span className="text-gray-600">Masa Muscular</span>
                                  </div>
                                );
                              }

                              if (sortedData.some(p => p.porcentajeGrasa)) {
                                indicators.push(
                                  <div key="grasa" className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                                    <span className="text-gray-600">% Grasa</span>
                                  </div>
                                );
                              }

                              const medidas = ['pecho', 'cintura', 'cadera', 'brazo', 'muslo'];
                              const medidaColors = ['bg-purple-500', 'bg-red-500', 'bg-orange-500', 'bg-cyan-500', 'bg-lime-500'];

                              medidas.forEach((medida, index) => {
                                if (sortedData.some(p => p.medidas && p.medidas[medida as keyof typeof p.medidas])) {
                                  indicators.push(
                                    <div key={medida} className="flex items-center space-x-1">
                                      <div className={`w-3 h-3 ${medidaColors[index]} rounded-full`}></div>
                                      <span className="text-gray-600 capitalize">{medida}</span>
                                    </div>
                                  );
                                }
                              });

                              return indicators;
                            })()}
                          </div>

                          <div className="bg-gray-50 rounded-lg p-3 border">
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div className="text-center">
                                <p className="text-gray-500 mb-1">Total de registros</p>
                                <p className="text-lg font-bold text-gray-900">{progresoUsuario.length}</p>
                              </div>
                              <div className="text-center">
                                <p className="text-gray-500 mb-1">Período de seguimiento</p>
                                <p className="text-lg font-bold text-gray-900">
                                  {(() => {
                                    const sorted = [...progresoUsuario].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime());
                                    const firstDate = new Date(sorted[0].fecha);
                                    const lastDate = new Date(sorted[sorted.length - 1].fecha);
                                    const diffTime = Math.abs(lastDate.getTime() - firstDate.getTime());
                                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                    return diffDays > 0 ? `${diffDays} días` : 'Hoy';
                                  })()}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Historial de registros */}
                    <div className="bg-white rounded-lg p-3">
                      <h4 className="font-semibold text-gray-900 mb-2 text-sm flex items-center">
                        <svg className="w-4 h-4 mr-1 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                        Historial Completo ({progresoUsuario.length} registros)
                      </h4>

                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {progresoUsuario
                          .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                          .slice(0, 10) // Mostrar últimos 10 registros
                          .map((registro, index) => (
                            <div key={index} className="bg-purple-50 rounded-lg p-2 border border-purple-200">
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-bold text-purple-700">
                                    {registro.peso}kg
                                  </span>
                                  {registro.porcentajeGrasa && (
                                    <span className="text-xs bg-red-100 text-red-700 px-1 rounded">
                                      {registro.porcentajeGrasa}% grasa
                                    </span>
                                  )}
                                  {registro.masa_muscular && (
                                    <span className="text-xs bg-green-100 text-green-700 px-1 rounded">
                                      {registro.masa_muscular}kg músculo
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs text-purple-600 font-medium">
                                  {format(new Date(registro.fecha), 'dd/MM/yyyy', { locale: es })}
                                </span>
                              </div>

                              {registro.medidas && Object.values(registro.medidas).some(v => v !== null) && (
                                <div className="text-xs text-gray-600 mt-1">
                                  <span className="font-medium">Medidas: </span>
                                  {[
                                    registro.medidas.pecho && `Pecho: ${registro.medidas.pecho}cm`,
                                    registro.medidas.cintura && `Cintura: ${registro.medidas.cintura}cm`,
                                    registro.medidas.cadera && `Cadera: ${registro.medidas.cadera}cm`,
                                    registro.medidas.brazo && `Brazo: ${registro.medidas.brazo}cm`,
                                    registro.medidas.muslo && `Muslo: ${registro.medidas.muslo}cm`
                                  ].filter(Boolean).join(', ')}
                                </div>
                              )}

                              {registro.notas && (
                                <div className="text-xs text-gray-700 italic mt-1 border-t border-purple-200 pt-1">
                                  "{registro.notas}"
                                </div>
                              )}

                              {/* Miniaturas de fotos */}
                              {registro.fotos && registro.fotos.length > 0 && (
                                <div className="mt-2 border-t border-purple-200 pt-2">
                                  <div className="flex items-center gap-1 mb-1">
                                    <svg className="w-3 h-3 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                    </svg>
                                    <span className="text-xs text-purple-600 font-medium">
                                      {registro.fotos.length} foto{registro.fotos.length > 1 ? 's' : ''}
                                    </span>
                                  </div>
                                  <div className="flex gap-1 flex-wrap">
                                    {registro.fotos.slice(0, 4).map((foto: string, fotoIndex: number) => {
                                      const normalizedUrl = normalizePhotoUrl(foto);
                                      const normalizedPhotos = registro.fotos.map(normalizePhotoUrl);
                                      return (
                                        <div
                                          key={fotoIndex}
                                          className="relative w-8 h-8 rounded bg-purple-100 border border-purple-200 overflow-hidden cursor-pointer hover:scale-105 transition-transform"
                                          onClick={() => openPhotoGallery(normalizedPhotos, fotoIndex)}
                                        >
                                          <img
                                            src={normalizedUrl}
                                            alt={`Progreso ${fotoIndex + 1}`}
                                            className="w-full h-full object-cover"
                                            onError={(e) => {
                                              console.log('Error loading image:', normalizedUrl);
                                              e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMCAyNkM5LjUgMjYgMSAyMC41IDEgMTRTOS41IDIgMjAgMlMzOSA3LjUgMzkgMTRTMzAuNSAyNiAyMCAyNloiIGZpbGw9IiM5Q0EzQUYiLz4KPC9zdmc+';
                                            }}
                                          />
                                          {registro.fotos.length > 4 && fotoIndex === 3 && (
                                            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                                              <span className="text-white text-xs font-medium">
                                                +{registro.fotos.length - 4}
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>

                      <div className="mt-3 pt-2 border-t border-purple-200 text-center">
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
                    </div>


                  </div>
                ) : (
                  <div className="text-center py-6">
                    <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Sin registros de progreso</p>
                    <p className="text-xs text-gray-500">El usuario aún no ha registrado su progreso</p>
                  </div>
                )}
              </div>

              {/* Actividad Semanal */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-5 border border-blue-100">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-blue-600" />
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
              <div className="bg-white rounded-xl p-4 border border-gray-200 shadow-sm">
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

      {/* Modal para imagen individual en pantalla completa */}
      {fullscreenImage && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-90 z-[9999] flex items-center justify-center p-4"
          onClick={closeImageModals}
        >
          <div 
            className="relative max-w-full max-h-full"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <img
              src={fullscreenImage}
              alt="Imagen en pantalla completa"
              className="max-w-full max-h-full object-contain"
              onClick={(e) => e.stopPropagation()}
              draggable={false}
            />
            <button
              onClick={closeImageModals}
              className="absolute top-4 right-4 w-10 h-10 bg-black bg-opacity-50 text-white rounded-full flex items-center justify-center hover:bg-opacity-70 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* Modal de galería de fotos */}
      {showPhotoGallery && galleryPhotos.length > 0 && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-95 z-[9999] flex items-center justify-center p-2 sm:p-4"
          onClick={closeImageModals}
        >
          <div className="relative w-full max-w-4xl h-full flex flex-col max-h-screen">
            {/* Header con información */}
            <div className="flex items-center justify-between p-2 sm:p-4 text-white">
              <div className="flex items-center gap-4">
                <span className="text-lg font-semibold">
                  {currentPhotoIndex + 1} de {galleryPhotos.length}
                </span>
                <div className="text-sm opacity-75">
                  Fotos de progreso
                </div>
              </div>
              <button
                onClick={closeImageModals}
                className="w-10 h-10 bg-black bg-opacity-50 text-white rounded-full flex items-center justify-center hover:bg-opacity-70 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Imagen principal */}
            <div 
              className="flex-1 flex items-center justify-center relative min-h-0"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              <img
                src={galleryPhotos[currentPhotoIndex]}
                alt={`Foto de progreso ${currentPhotoIndex + 1}`}
                className="max-w-full max-h-full w-auto h-auto object-contain"
                style={{ maxHeight: 'calc(100vh - 160px)', maxWidth: 'calc(100vw - 20px)' }}
                onClick={(e) => e.stopPropagation()}
                draggable={false}
              />

              {/* Indicador de swipe temporal */}
              {swipeDirection && (
                <div className={`absolute top-1/2 transform -translate-y-1/2 pointer-events-none ${
                  swipeDirection === 'left' ? 'right-8' : 'left-8'
                } text-white text-4xl opacity-80 animate-ping`}>
                  {swipeDirection === 'left' ? '→' : '←'}
                </div>
              )}

              {/* Botones de navegación */}
              {galleryPhotos.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      prevPhoto();
                    }}
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 w-12 h-12 bg-black bg-opacity-50 text-white rounded-full flex items-center justify-center hover:bg-opacity-70 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      nextPhoto();
                    }}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 w-12 h-12 bg-black bg-opacity-50 text-white rounded-full flex items-center justify-center hover:bg-opacity-70 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            {/* Miniaturas en la parte inferior */}
            {galleryPhotos.length > 1 && (
              <div className="p-2 sm:p-4">
                <div className="flex justify-center gap-2 max-w-full overflow-x-auto">
                  {galleryPhotos.map((photo, index) => (
                    <button
                      key={index}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrentPhotoIndex(index);
                      }}
                      className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                        index === currentPhotoIndex 
                          ? 'border-purple-400 scale-110' 
                          : 'border-white border-opacity-30 hover:border-opacity-60'
                      }`}
                    >
                      <img
                        src={photo}
                        alt={`Miniatura ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <TrainerBottomNavigation currentPath="/trainer/progress" />
    </div>
  );
}