import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowLeft,
  User,
  Mail,
  Phone,
  Target,
  Activity,
  Calendar,
  Clock,
  Apple,
  Dumbbell,
  TrendingUp,
  Eye,
  MessageCircle,
  AlertCircle
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

export default function ClientProfilePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/client-profile/:userId");
  
  const userId = params?.userId ? parseInt(params.userId) : null;

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  if (!match || !userId) {
    setLocation("/trainer-users");
    return null;
  }

  // Obtener datos del usuario
  const { data: clientData, isLoading: loadingClient } = useQuery({
    queryKey: ["/api/usuarios", userId],
    queryFn: async () => {
      const usuarios = await apiRequest("/api/usuarios");
      return usuarios.find((u: any) => u.id === userId);
    },
    enabled: !!userId
  });

  // Obtener dietas asignadas al usuario
  const { data: dietasAsignadas = [], isLoading: loadingDietas } = useQuery({
    queryKey: ["/api/dietas/usuario", userId],
    queryFn: () => apiRequest(`/api/dietas/usuario/${userId}`),
    enabled: !!userId,
    refetchInterval: 5000
  });

  // Obtener rutinas asignadas al usuario
  const { data: rutinasAsignadas = [], isLoading: loadingRutinas } = useQuery({
    queryKey: ["/api/rutinas/usuario", userId],
    queryFn: () => apiRequest(`/api/rutinas/usuario/${userId}`),
    enabled: !!userId,
    refetchInterval: 5000
  });

  // Obtener progreso del usuario
  const { data: progreso = [] } = useQuery({
    queryKey: ["/api/progreso", userId],
    queryFn: () => apiRequest(`/api/progreso/${userId}`),
    enabled: !!userId,
    refetchInterval: 10000
  });

  const handleChatWithUser = () => {
    const conversacionId = `${userId}-${user.id}`;
    setLocation(`/coach?conversacion=${conversacionId}&cliente=${userId}`);
  };

  if (loadingClient) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/client-profile" />
      </div>
    );
  }

  if (!clientData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="text-center py-12">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Cliente no encontrado</h2>
            <p className="text-gray-600 mb-4">El cliente solicitado no existe o no tienes permisos para verlo.</p>
            <Button onClick={() => setLocation("/trainer-users")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver a clientes
            </Button>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/client-profile" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header con información del cliente */}
        <section className="px-4 py-6">
          <div className="flex items-center gap-4 mb-6">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setLocation("/trainer-users")}
              className="p-2"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-2xl font-bold text-gray-900">Perfil del Cliente</h1>
          </div>

          <Card className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white relative overflow-hidden">
            <CardContent className="p-6">
              <div className="absolute inset-0 bg-black bg-opacity-10"></div>
              <div className="relative z-10">
                <div className="flex items-start gap-4 mb-6">
                  <Avatar className="w-16 h-16 border-4 border-white/20">
                    <AvatarFallback className="text-2xl font-bold text-blue-600 bg-white">
                      {clientData.nombre?.charAt(0).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-2xl font-bold mb-1">{clientData.nombre}</h2>
                    <div className="flex items-center gap-2 text-white/90 text-sm mb-2">
                      <Mail className="w-4 h-4" />
                      {clientData.email}
                    </div>
                    {clientData.telefono && (
                      <div className="flex items-center gap-2 text-white/90 text-sm">
                        <Phone className="w-4 h-4" />
                        {clientData.telefono}
                      </div>
                    )}
                  </div>
                  <Button 
                    onClick={handleChatWithUser}
                    className="bg-white/20 hover:bg-white/30 text-white border-white/30"
                    size="sm"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Chat
                  </Button>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="text-lg font-bold">{clientData.edad || '-'}</div>
                    <div className="text-xs opacity-90">Años</div>
                  </div>
                  <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="text-lg font-bold">{clientData.peso || '-'}</div>
                    <div className="text-xs opacity-90">Kg</div>
                  </div>
                  <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="text-lg font-bold">{clientData.altura || '-'}</div>
                    <div className="text-xs opacity-90">cm</div>
                  </div>
                  <div className="bg-white/20 rounded-xl p-3 text-center backdrop-blur-sm">
                    <div className="text-lg font-bold">{clientData.entrenamientosPorSemana || '-'}</div>
                    <div className="text-xs opacity-90">Entrenos/sem</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Información personal */}
        <section className="px-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Información Personal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Objetivo</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Target className="w-4 h-4 text-blue-500" />
                    <span className="capitalize">{clientData.objetivo?.replace('_', ' ') || 'No definido'}</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Nivel de Actividad</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Activity className="w-4 h-4 text-green-500" />
                    <span className="capitalize">{clientData.nivelActividad?.replace('_', ' ') || 'No definido'}</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Experiencia</label>
                  <div className="flex items-center gap-2 mt-1">
                    <TrendingUp className="w-4 h-4 text-purple-500" />
                    <span className="capitalize">{clientData.experiencia || 'No definido'}</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Miembro desde</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="w-4 h-4 text-orange-500" />
                    <span>
                      {formatDistanceToNow(new Date(clientData.createdAt), { 
                        addSuffix: true, 
                        locale: es 
                      })}
                    </span>
                  </div>
                </div>
              </div>
              
              {clientData.lesiones && (
                <div className="mt-4 p-3 bg-orange-50 rounded-lg border border-orange-200">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-orange-800 mb-1">Lesiones reportadas:</div>
                      <div className="text-sm text-orange-700">{clientData.lesiones}</div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Planes Nutricionales */}
        <section className="px-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Apple className="w-5 h-5 text-green-500" />
                  Planes Nutricionales
                </div>
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                  {dietasAsignadas?.length || 0} activos
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingDietas ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : Array.isArray(dietasAsignadas) && dietasAsignadas.length > 0 ? (
                <div className="space-y-4">
                  {dietasAsignadas.map((asignacion: any) => {
                    const dieta = asignacion.dieta || asignacion;
                    const fechaInicio = asignacion.fechaInicio ? new Date(asignacion.fechaInicio) : null;
                    const fechaFin = asignacion.fechaFin ? new Date(asignacion.fechaFin) : null;
                    const isActive = asignacion.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                    return (
                      <div 
                        key={asignacion.id} 
                        className={`rounded-lg border-2 p-4 ${
                          isActive 
                            ? 'border-green-400 bg-green-50' 
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-gray-900">{dieta.nombre}</h4>
                            <p className="text-sm text-gray-600 mt-1">{dieta.descripcion}</p>
                          </div>
                          <Badge className={isActive ? 'bg-green-500' : 'bg-gray-500'}>
                            {isActive ? 'ACTIVO' : 'INACTIVO'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{dieta.objetivoCaloriasdiarias}</div>
                            <div className="text-xs text-gray-600">Cal/día</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-purple-600">{dieta.duracionDias}</div>
                            <div className="text-xs text-gray-600">Días</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">
                              {dieta.comidas ? (Array.isArray(dieta.comidas) ? dieta.comidas.length : JSON.parse(dieta.comidas || '[]').length) : 0}
                            </div>
                            <div className="text-xs text-gray-600">Comidas</div>
                          </div>
                        </div>

                        {fechaInicio && fechaFin && (
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              Inicio: {fechaInicio.toLocaleDateString('es-ES')}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              Fin: {fechaFin.toLocaleDateString('es-ES')}
                            </div>
                          </div>
                        )}

                        {dieta.notasAdicionales && (
                          <div className="mt-3 p-2 bg-gray-100 rounded text-sm text-gray-700">
                            <div className="flex items-start gap-2">
                              <Eye className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <div className="font-medium mb-1">Notas del entrenador:</div>
                                <div>{dieta.notasAdicionales}</div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Apple className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="font-semibold text-gray-700 mb-2">Sin planes nutricionales</h4>
                  <p className="text-gray-500 text-sm">
                    Este cliente no tiene dietas asignadas actualmente.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Rutinas de Entrenamiento */}
        <section className="px-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Dumbbell className="w-5 h-5 text-blue-500" />
                  Rutinas de Entrenamiento
                </div>
                <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
                  {rutinasAsignadas?.length || 0} activas
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingRutinas ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : Array.isArray(rutinasAsignadas) && rutinasAsignadas.length > 0 ? (
                <div className="space-y-4">
                  {rutinasAsignadas.map((asignacion: any) => {
                    const rutina = asignacion.rutinas || asignacion.rutina || asignacion;
                    const fechaInicio = asignacion.fechaInicio ? new Date(asignacion.fechaInicio) : null;
                    const fechaFin = asignacion.fechaFin ? new Date(asignacion.fechaFin) : null;
                    const isActive = asignacion.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                    return (
                      <div 
                        key={asignacion.id} 
                        className={`rounded-lg border-2 p-4 ${
                          isActive 
                            ? 'border-blue-400 bg-blue-50' 
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-gray-900">{rutina.nombre || 'Rutina de Entrenamiento'}</h4>
                            <p className="text-sm text-gray-600 mt-1">{rutina.descripcion || rutina.objetivo || 'Rutina personalizada'}</p>
                          </div>
                          <Badge className={isActive ? 'bg-blue-500' : 'bg-gray-500'}>
                            {isActive ? 'ACTIVO' : 'INACTIVO'}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                          <div className="text-center">
                            <div className="text-lg font-bold text-indigo-600">{rutina.diasPorSemana || 3}</div>
                            <div className="text-xs text-gray-600">Días/sem</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-cyan-600">{rutina.tiempoEstimado || 45}</div>
                            <div className="text-xs text-gray-600">Min/sesión</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-purple-600">{rutina.duracionDias || 30}</div>
                            <div className="text-xs text-gray-600">Días</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">
                              {rutina.ejercicios ? rutina.ejercicios.length : 0}
                            </div>
                            <div className="text-xs text-gray-600">Ejercicios</div>
                          </div>
                        </div>

                        {fechaInicio && fechaFin && (
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              Inicio: {fechaInicio.toLocaleDateString('es-ES')}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              Fin: {fechaFin.toLocaleDateString('es-ES')}
                            </div>
                          </div>
                        )}

                        {rutina.notasAdicionales && (
                          <div className="mt-3 p-2 bg-gray-100 rounded text-sm text-gray-700">
                            <div className="flex items-start gap-2">
                              <Eye className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <div>
                                <div className="font-medium mb-1">Notas del entrenador:</div>
                                <div>{rutina.notasAdicionales}</div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Dumbbell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="font-semibold text-gray-700 mb-2">Sin rutinas de entrenamiento</h4>
                  <p className="text-gray-500 text-sm">
                    Este cliente no tiene rutinas asignadas actualmente.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </main>

      <TrainerBottomNavigation currentPath="/client-profile" />
    </div>
  );
}