import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useRoute } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
import MobileHeader from "@/components/mobile-header";
import TrainerBottomNavigation from "@/components/trainer-bottom-navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  Target,
  Award,
  Activity,
  TrendingUp,
  Clock,
  Apple,
  Dumbbell,
  Eye,
  AlertCircle,
  MessageCircle,
  ChevronRight
} from "lucide-react";
import { es } from "date-fns/locale";
import type { User as UserType } from "../../../shared/schema";

export default function ClientProfilePage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [match, params] = useRoute("/trainer/client/:userId");
  const queryClient = useQueryClient();
  const userId = parseInt(params?.userId || '0');

  console.log("Cliente profile debug:", { match, params, userId });

  if (!user || user.rol !== "entrenador") {
    setLocation("/auth");
    return null;
  }

  // Query para obtener información del cliente
  const { data: cliente, isLoading: loadingCliente } = useQuery<UserType | undefined>({
    queryKey: ["/api/usuarios", userId],
    queryFn: async () => {
      console.log("Buscando usuario con ID:", userId);
      const response = await fetch(`/api/usuarios/${userId}`);
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      const usuario = await response.json() as UserType;
      console.log("Usuario encontrado:", usuario);
      return usuario;
    },
    enabled: !!userId && userId > 0
  });

  // Query para obtener progreso del cliente
  const { data: userProgress = [] } = useQuery<any[]>({
    queryKey: ["/api/progreso", userId],
    enabled: !!userId,
    refetchInterval: 10000,
    queryFn: async () => {
      const response = await fetch(`/api/progreso/${userId}`);
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    }
  });

  // Query para obtener rutinas asignadas (solo activas)
  const { data: userRoutines = [] } = useQuery<any[]>({
    queryKey: ["/api/rutinas/usuario", userId],
    enabled: !!userId,
    refetchInterval: 2000,
    queryFn: async () => {
      const response = await fetch(`/api/rutinas/usuario/${userId}`);
      const data = await response.json();
      console.log("Rutinas raw data:", data);
      // La estructura de datos de la base de datos es diferente: rutina_asignada + rutinas como objetos separados
      const activeRoutines = Array.isArray(data) ? data.filter((item: any) => {
        // item.rutina_asignada.activa debe ser true
        return item.rutina_asignada?.activa === true;
      }).map((item: any) => ({
        // Mapear la estructura para que sea compatible con el frontend
        id: item.rutina_asignada.id,
        usuarioId: item.rutina_asignada.usuarioId,
        rutinaId: item.rutina_asignada.rutinaId,
        entrenadorId: item.rutina_asignada.entrenadorId,
        fechaInicio: item.rutina_asignada.fechaInicio,
        fechaFin: item.rutina_asignada.fechaFin,
        fechaAsignacion: item.rutina_asignada.fechaAsignacion,
        activa: item.rutina_asignada.activa,
        rutina: item.rutinas, // Los datos de la rutina vienen en item.rutinas
      })) : [];
      console.log("Rutinas filtradas y mapeadas:", activeRoutines);
      return activeRoutines;
    }
  });

  // Query para obtener dietas asignadas (solo activas)
  const { data: userDiets = [] } = useQuery<any[]>({
    queryKey: ["/api/dietas/usuario", userId],
    enabled: !!userId,
    refetchInterval: 2000,
    queryFn: async () => {
      const response = await fetch(`/api/dietas/usuario/${userId}`);
      const data = await response.json();
      // Filtrar solo las dietas activas
      const activeDiets = Array.isArray(data) ? data.filter((diet: any) => diet.activa === true) : [];
      return activeDiets;
    }
  });

  // Query para obtener actividad semanal del usuario
  const { data: actividadSemanal } = useQuery<any>({
    queryKey: ["/api/sesiones/semana", userId],
    enabled: !!userId,
    refetchInterval: 30000, // Actualizar cada 30 segundos para datos en tiempo real
    queryFn: async () => {
      const response = await fetch(`/api/sesiones/semana/${userId}`);
      if (!response.ok) {
        throw new Error('Error fetching weekly activity');
      }
      return response.json();
    }
  });

  const handleBack = () => {
    setLocation("/trainer/users");
  };

  if (loadingCliente) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-48 bg-gray-200 rounded"></div>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/users" />
      </div>
    );
  }

  if (!cliente) {
    return (
      <div className="min-h-screen bg-gray-50">
        <MobileHeader user={user} />
        <main className="pb-20 px-4 py-6">
          <div className="text-center py-12">
            <h2 className="text-xl font-bold text-gray-700 mb-2">Cliente no encontrado</h2>
            <p className="text-gray-500 mb-4">No se pudo cargar la información del cliente</p>
            <Button onClick={handleBack} variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Volver a clientes
            </Button>
          </div>
        </main>
        <TrainerBottomNavigation currentPath="/trainer/users" />
      </div>
    );
  }

  // Calcular estadísticas básicas
  const ultimoProgreso = userProgress[userProgress.length - 1];
  const registroCompletado = cliente.registroCompleto;
  const planActivo = userDiets.length > 0 || userRoutines.length > 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <MobileHeader user={user} />

      <main className="pb-20">
        {/* Header del perfil del cliente */}
        <section className="px-4 py-6">
          <div className="bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-3xl p-6 text-white relative overflow-hidden shadow-2xl">
            {/* Efectos de fondo */}
            <div className="absolute inset-0 bg-black bg-opacity-10"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white bg-opacity-10 rounded-full -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-white bg-opacity-5 rounded-full -ml-12 -mb-12"></div>

            <div className="relative z-10">
              {/* Botón de regreso */}
              <div className="flex items-center justify-between mb-6">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleBack}
                  className="text-white hover:bg-white/20 p-2 backdrop-blur-sm rounded-xl transition-all duration-200"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </div>

              {/* Información del cliente */}
              <div className="flex items-start space-x-4 mb-6">
                <Avatar className="w-20 h-20 bg-white/20 border-2 border-white/30">
                  <AvatarFallback className="text-2xl font-bold text-white bg-transparent">
                    {cliente.nombre?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold mb-1 truncate">{cliente.nombre}</h1>
                  <p className="text-blue-100 text-sm mb-2">{cliente.email}</p>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {cliente.edad} años
                    </span>
                    {cliente.telefono && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-4 h-4" />
                        {cliente.telefono}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Estado del registro */}
              <div className="flex items-center justify-between">
                <Badge className={`${
                  registroCompletado 
                    ? 'bg-green-500/20 text-green-100 border-green-400/30' 
                    : 'bg-yellow-500/20 text-yellow-100 border-yellow-400/30'
                }`}>
                  {registroCompletado ? 'Registro Completo' : 'Pendiente de Completar'}
                </Badge>
                <Badge className={`${
                  planActivo 
                    ? 'bg-blue-500/20 text-blue-100 border-blue-400/30' 
                    : 'bg-gray-500/20 text-gray-100 border-gray-400/30'
                }`}>
                  {planActivo ? 'Con Planes Asignados' : 'Sin Planes'}
                </Badge>
              </div>
            </div>
          </div>
        </section>

        {/* Información personal */}
        <section className="px-4 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <User className="w-5 h-5 mr-2 text-blue-600" />
                Información Personal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 block">Peso</span>
                  <span className="font-medium">
                    {ultimoProgreso?.peso ? `${ultimoProgreso.peso} kg` : 'No registrado'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 block">Altura</span>
                  <span className="font-medium">{cliente.altura ? `${cliente.altura} cm` : 'No definido'}</span>
                </div>
                <div>
                  <span className="text-gray-600 block">Nivel de Actividad</span>
                  <span className="font-medium capitalize">{cliente.nivelActividad || 'No definido'}</span>
                </div>
                <div>
                  <span className="text-gray-600 block">Objetivo</span>
                  <span className="font-medium capitalize">{cliente.objetivo?.replace('_', ' ') || 'No definido'}</span>
                </div>
                <div>
                  <span className="text-gray-600 block">Experiencia</span>
                  <span className="font-medium capitalize">{cliente.experiencia || 'No definido'}</span>
                </div>
                <div>
                  <span className="text-gray-600 block">Entrenamientos/Semana</span>
                  <span className="font-medium">{cliente.entrenamientosPorSemana || 'No definido'}</span>
                </div>
              </div>

              {cliente.lesiones && (
                <div className="mt-4 p-3 bg-gradient-to-r from-orange-50 to-red-50 rounded-xl border border-orange-200">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle className="h-4 w-4 text-orange-600" />
                    <span className="text-xs font-medium text-orange-700">Lesiones reportadas</span>
                  </div>
                  <p className="text-xs text-orange-600">{cliente.lesiones}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Planes Nutricionales */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 text-lg flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mr-3">
                    <Apple className="w-4 h-4 text-white" />
                  </div>
                  Planes Nutricionales
                </h3>
                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">
                  {userDiets?.length || 0} activos
                </Badge>
              </div>

              {userDiets && userDiets.length > 0 ? (
                <div className="space-y-4">
                  {userDiets.map((assignment: any) => {
                    const dieta = assignment.dieta || assignment;
                    const comidas = dieta.comidas ? (Array.isArray(dieta.comidas) ? dieta.comidas : JSON.parse(dieta.comidas || '[]')) : [];
                    const totalComidas = comidas.length;

                    // Calcular estadísticas reales de las comidas
                    const totalCalorias = comidas.reduce((sum: number, comida: any) => sum + (comida.calorias || 0), 0);
                    const totalProteinas = comidas.reduce((sum: number, comida: any) => sum + (comida.proteinas || 0), 0);
                    const totalCarbohidratos = comidas.reduce((sum: number, comida: any) => sum + (comida.carbohidratos || 0), 0);
                    const totalGrasas = comidas.reduce((sum: number, comida: any) => sum + (comida.grasas || 0), 0);

                    const diasUnicos = [...new Set(comidas.map((c: any) => c.dia))].length;
                    const comidasPorDia = diasUnicos > 0 ? Math.ceil(totalComidas / diasUnicos) : 0;
                    const caloriasPromedioPorDia = diasUnicos > 0 ? Math.round(totalCalorias / diasUnicos) : 0;

                    // Calcular progreso estimado basado en fechas
                    let progressPercentage = 0;
                    if (assignment.fechaInicio && assignment.fechaFin) {
                      const startDate = new Date(assignment.fechaInicio);
                      const endDate = new Date(assignment.fechaFin);
                      const currentDate = new Date();
                      const totalDuration = endDate.getTime() - startDate.getTime();
                      const elapsed = currentDate.getTime() - startDate.getTime();
                      progressPercentage = Math.max(0, Math.min(100, Math.round((elapsed / totalDuration) * 100)));
                    }

                    const fechaInicio = assignment.fechaInicio ? new Date(assignment.fechaInicio) : null;
                    const fechaFin = assignment.fechaFin ? new Date(assignment.fechaFin) : null;
                    const isActive = assignment.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                    // Calculate remaining days
                    let diasRestantes = 0;
                    if (fechaFin) {
                        const today = new Date();
                        const diff = fechaFin.getTime() - today.getTime();
                        diasRestantes = Math.ceil(diff / (1000 * 3600 * 24));
                    }

                    return (
                      <div 
                        key={assignment.id} 
                        className={`relative overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                          isActive 
                            ? 'border-green-400 bg-gradient-to-br from-green-50 via-white to-emerald-50 shadow-lg' 
                            : 'border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm'
                        }`}
                      >
                        {/* Header con gradiente */}
                        <div className={`p-4 bg-gradient-to-r ${
                          isActive 
                            ? 'from-green-500 to-emerald-600' 
                            : 'from-gray-400 to-gray-500'
                        }`}>
                          <div className="flex items-start justify-between text-white">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-lg mb-1 truncate">
                                {dieta.nombre || 'Plan Nutricional'}
                              </h4>
                              <p className="text-white/90 text-sm mb-2 line-clamp-2">
                                {dieta.descripcion || 'Plan nutricional personalizado diseñado para alcanzar objetivos específicos'}
                              </p>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  {diasUnicos || dieta.duracionDias || 15} días
                                </span>
                                <span className="flex items-center gap-1">
                                  <Target className="w-4 h-4" />
                                  {caloriasPromedioPorDia || dieta.objetivoCaloriasdiarias || 1600} cal/día
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2 flex-shrink-0 ml-4">
                              <Badge className={`text-xs font-semibold ${
                                isActive 
                                  ? 'bg-white/20 text-white border-white/30' 
                                  : 'bg-white/20 text-white border-white/30'
                              }`}>
                                {isActive ? 'ACTIVO' : 'INACTIVO'}
                              </Badge>
                              <Badge className="bg-blue-100 text-blue-800 border-blue-200 px-3 py-2 text-xs font-semibold rounded-[10px] min-w-[50px] h-[50px] flex flex-col items-center justify-center">
                              <div className="text-lg font-bold">
                                {diasRestantes === 0 
                                  ? "0" 
                                  : diasRestantes < 0 
                                    ? Math.abs(diasRestantes)
                                    : diasRestantes
                                }
                              </div>
                              <div className="text-[10px] leading-tight">
                                días restantes
                              </div>
                            </Badge>
                            </div>
                          </div>
                        </div>

                        {/* Estadísticas detalladas */}
                        <div className="p-4">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 text-center border border-blue-200">
                              <div className="text-xl font-bold text-blue-700">
                                {caloriasPromedioPorDia || 0}
                              </div>
                              <div className="text-xs text-blue-600 font-medium">Cal/día real</div>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 text-center border border-green-200">
                              <div className="text-xl font-bold text-green-700">
                                {Math.round(totalProteinas / (diasUnicos || 1))}g
                              </div>
                              <div className="text-xs text-green-600 font-medium">Proteínas/día</div>
                            </div>
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 text-center border border-orange-200">
                              <div className="text-xl font-bold text-orange-700">
                                {Math.round(totalCarbohidratos / (diasUnicos || 1))}g
                              </div>
                              <div className="text-xs text-orange-600 font-medium">Carbos/día</div>
                            </div>
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 text-center border border-purple-200">
                              <div className="text-xl font-bold text-purple-700">
                                {Math.round(totalGrasas / (diasUnicos || 1))}g
                              </div>
                              <div className="text-xs text-purple-600 font-medium">Grasas/día</div>
                            </div>
                          </div>

                          {/* Barra de progreso */}
                          {/* Ocultando la sección de progreso del plan */}
                          {/* <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium text-gray-700">Progreso del plan</span>
                              <span className="text-sm font-bold text-gray-900">{progressPercentage}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full transition-all duration-500 ${
                                  progressPercentage > 80 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
                                  progressPercentage > 50 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                                  'bg-gradient-to-r from-blue-400 to-blue-500'
                                }`}
                                style={{ width: `${progressPercentage}%` }}
                              />
                            </div>
                          </div> */}

                          {/* Fechas y estado */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="w-4 h-4 text-green-500" />
                              <span className="font-medium">Inicio:</span>
                              <span className="text-gray-900">
                                {fechaInicio ? fechaInicio.toLocaleDateString('es-ES', { 
                                  day: 'numeric', 
                                  month: 'short', 
                                  year: 'numeric' 
                                }) : 'No definido'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Clock className="w-4 h-4 text-red-500" />
                              <span className="font-medium">Fin:</span>
                              <span className="text-gray-900">
                                {fechaFin ? fechaFin.toLocaleDateString('es-ES', { 
                                  day: 'numeric', 
                                  month: 'short', 
                                  year: 'numeric' 
                                }) : 'No definido'}
                              </span>
                            </div>
                          </div>

                          {/* Notas adicionales si existen */}
                          {dieta.notasAdicionales && (
                            <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
                              <div className="flex items-start gap-2">
                                <Eye className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                                <div>
                                  <div className="text-xs font-medium text-gray-600 mb-1">Notas del entrenador:</div>
                                  <div className="text-sm text-gray-700">{dieta.notasAdicionales}</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-green-50 rounded-xl border-2 border-dashed border-gray-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Apple className="w-8 h-8 text-green-500" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-700 mb-2">Sin planes nutricionales</h4>
                  <p className="text-gray-500 text-sm max-w-sm mx-auto mb-4">
                    Este usuario no tiene dietas asignadas actualmente. Puedes asignar un plan desde la sección de nutrición.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setLocation("/trainer/nutrition")}
                    className="text-green-600 border-green-200 hover:bg-green-50"
                  >
                    Asignar Plan Nutricional
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Rutinas de Entrenamiento */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm border-l-4 border-l-blue-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 text-lg flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-3">
                    <Dumbbell className="w-4 h-4 text-white" />
                  </div>
                  Rutinas de Entrenamiento
                </h3>
                <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50">
                  {userRoutines?.length || 0} activas
                </Badge>
              </div>

              {userRoutines && userRoutines.length > 0 ? (
                <div className="space-y-4">
                  {userRoutines.map((assignment: any) => {
                    const rutina = assignment.rutina || assignment;
                    const ejercicios = rutina.ejercicios || [];
                    const totalEjercicios = ejercicios.length;

                    // Calcular estadísticas reales de los ejercicios
                    console.log("Ejercicios para estadísticas:", ejercicios);

                    // Obtener grupos musculares únicos desde musculosPrimarios
                    const gruposMusculares = [...new Set(ejercicios.map((ej: any) => {
                      // Buscar en el objeto ejercicio anidado si existe
                      const ejercicioData = ej.ejercicio || ej;
                      return ejercicioData.musculosPrimarios;
                    }).filter(Boolean))];

                    const totalGruposMusculares = gruposMusculares.length;

                    // Calcular ejercicios con multimedia (video o imagen)
                    const ejerciciosConVideo = ejercicios.filter((ej: any) => {
                      const ejercicioData = ej.ejercicio || ej;
                      return ejercicioData.videoUrl || ejercicioData.imagenUrl;
                    }).length;

                    const porcentajeConMedia = totalEjercicios > 0 ? Math.round((ejerciciosConVideo / totalEjercicios) * 100) : 0;

                    // Calcular días de entrenamiento únicos
                    const diasEntrenamiento = [...new Set(ejercicios.map((ej: any) => ej.dia).filter(Boolean))];
                    const totalDiasEntrenamiento = diasEntrenamiento.length;

                    // Calcular series totales
                    const totalSeries = ejercicios.reduce((total: number, ej: any) => {
                      return total + (parseInt(ej.series) || 0);
                    }, 0);

                    // Promedio de repeticiones
                    const totalRepeticiones = ejercicios.reduce((total: number, ej: any) => {
                      return total + (parseInt(ej.repeticiones) || 0);
                    }, 0);
                    const promedioRepeticiones = totalEjercicios > 0 ? Math.round(totalRepeticiones / totalEjercicios) : 0;

                    // Calcular progreso estimado basado en fechas
                    let progressPercentage = 0;
                    if (assignment.fechaInicio && assignment.fechaFin) {
                      const startDate = new Date(assignment.fechaInicio);
                      const endDate = new Date(assignment.fechaFin);
                      const currentDate = new Date();
                      const totalDuration = endDate.getTime() - startDate.getTime();
                      const elapsed = currentDate.getTime() - startDate.getTime();
                      progressPercentage = Math.max(0, Math.min(100, Math.round((elapsed / totalDuration) * 100)));
                    }

                    const fechaInicio = assignment.fechaInicio ? new Date(assignment.fechaInicio) : null;
                    const fechaFin = assignment.fechaFin ? new Date(assignment.fechaFin) : null;
                    const isActive = assignment.activa && fechaInicio && fechaFin && new Date() >= fechaInicio && new Date() <= fechaFin;

                     // Calculate remaining days
                     let diasRestantes = 0;
                     if (fechaFin) {
                         const today = new Date();
                         const diff = fechaFin.getTime() - today.getTime();
                         diasRestantes = Math.ceil(diff / (1000 * 3600 * 24));
                     }

                    // Determinar intensidad basada en dificultad
                    const getDifficultyInfo = (nivel: string) => {
                      switch (nivel) {
                        case 'principiante': return { text: 'Básica', color: 'text-green-700', bg: 'from-green-50 to-green-100', border: 'border-green-200' };
                        case 'intermedio': return { text: 'Media', color: 'text-yellow-700', bg: 'from-yellow-50 to-yellow-100', border: 'border-yellow-200' };
                        case 'avanzado': return { text: 'Alta', color: 'text-red-700', bg: 'from-red-50 to-red-100', border: 'border-red-200' };
                        default: return { text: 'Media', color: 'text-blue-700', bg: 'from-blue-50 to-blue-100', border: 'border-blue-200' };
                      }
                    };

                    const difficultyInfo = getDifficultyInfo(rutina.nivelDificultad);

                    return (
                      <div 
                        key={assignment.id} 
                        className={`relative overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                          isActive 
                            ? 'border-blue-400 bg-gradient-to-br from-blue-50 via-white to-purple-50 shadow-lg' 
                            : 'border-gray-200 bg-gradient-to-br from-gray-50 to-white shadow-sm'
                        }`}
                      >
                        {/* Header con gradiente */}
                        <div className={`p-4 bg-gradient-to-r ${
                          isActive 
                            ? 'from-blue-500 to-purple-600' 
                            : 'from-gray-400 to-gray-500'
                        }`}>
                          <div className="flex items-start justify-between text-white">
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-lg mb-1 truncate">
                                {rutina.nombre || 'Rutina de Entrenamiento'}
                              </h4>
                              <p className="text-white/90 text-sm mb-2 line-clamp-2">
                                {rutina.descripcion || 'Rutina de entrenamiento personalizada para alcanzar objetivos específicos'}
                              </p>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="flex items-center gap-1">
                                  <Activity className="w-4 h-4" />
                                  {totalEjercicios} ejercicios
                                </span>
                                <span className="flex items-center gap-1">
                                  <Award className="w-4 h-4" />
                                  {difficultyInfo.text}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2 flex-shrink-0 ml-4">
                              <Badge className={`text-xs font-semibold ${
                                isActive 
                                  ? 'bg-white/20 text-white border-white/30' 
                                  : 'bg-white/20 text-white border-white/30'
                              }`}>
                                {isActive ? 'ACTIVA' : 'INACTIVA'}
                              </Badge>
                              <Badge className="bg-blue-100 text-blue-800 border-blue-200 px-3 py-2 text-xs font-semibold rounded-[10px] min-w-[50px] h-[50px] flex flex-col items-center justify-center">
                              <div className="text-lg font-bold">
                                {diasRestantes === 0 
                                  ? "0" 
                                  : diasRestantes < 0 
                                    ? Math.abs(diasRestantes)
                                    : diasRestantes
                                }
                              </div>
                              <div className="text-[10px] leading-tight">
                                días restantes
                              </div>
                            </Badge>
                            </div>
                          </div>
                        </div>

                        {/* Estadísticas de la rutina */}
                        <div className="p-4">
                          <div className="grid grid-cols-4 gap-3 mb-4">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 text-center border border-blue-200">
                              <div className="text-xl font-bold text-blue-700">{totalEjercicios}</div>
                              <div className="text-xs text-blue-600 font-medium">Ejercicios</div>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 text-center border border-green-200">
                              <div className="text-xl font-bold text-green-700">{totalDiasEntrenamiento}</div>
                              <div className="text-xs text-green-600 font-medium">Días</div>
                            </div>
                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 text-center border border-orange-200">
                              <div className="text-xl font-bold text-orange-700">{totalSeries}</div>
                              <div className="text-xs text-orange-600 font-medium">Series</div>
                            </div>
                            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 text-center border border-purple-200">
                              <div className="text-xl font-bold text-purple-700">{promedioRepeticiones}</div>
                              <div className="text-xs text-purple-600 font-medium">Rep. prom.</div>
                            </div>
                          </div>

                          {/* Barra de progreso */}
                          {/* Ocultando la sección de progreso del plan */}
                          {/* <div className="mb-4">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium text-gray-700">Progreso de la rutina</span>
                              <span className="text-sm font-bold text-gray-900">{progressPercentage}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full transition-all duration-500 ${
                                  progressPercentage > 80 ? 'bg-gradient-to-r from-blue-500 to-purple-500' :
                                  progressPercentage > 50 ? 'bg-gradient-to-r from-yellow-400 to-orange-500' :
                                  'bg-gradient-to-r from-blue-400 to-blue-500'
                                }`}
                                style={{ width: `${progressPercentage}%` }}
                              />
                            </div>
                          </div> */}

                          {/* Fechas */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="w-4 h-4 text-blue-500" />
                              <span className="font-medium">Inicio:</span>
                              <span className="text-gray-900">
                                {fechaInicio ? fechaInicio.toLocaleDateString('es-ES', {                                   day: 'numeric', 
                                  month: 'short', 
                                  year: 'numeric' 
                                }) : 'No definido'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Clock className="w-4 h-4 text-red-500" />
                              <span className="font-medium">Fin:</span>
                              <span className="text-gray-900">
                                {fechaFin ? fechaFin.toLocaleDateString('es-ES', { 
                                  day: 'numeric', 
                                  month: 'short', 
                                  year: 'numeric' 
                                }) : 'No definido'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-dashed border-gray-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Dumbbell className="w-8 h-8 text-blue-500" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-700 mb-2">Sin rutinas de entrenamiento</h4>
                  <p className="text-gray-500 text-sm max-w-sm mx-auto mb-4">
                    Este usuario no tiene rutinas asignadas actualmente. Puedes asignar una rutina desde la sección de entrenamientos.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setLocation("/trainer/routines")}
                    className="text-blue-600 border-blue-200 hover:bg-blue-50"
                  >
                    Asignar Rutina
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Análisis de Progreso */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm border-l-4 border-l-orange-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 text-lg flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center mr-3">
                    <TrendingUp className="w-4 h-4 text-white" />
                  </div>
                  Análisis de Progreso
                </h3>
                <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
                  {userProgress?.length || 0} registros
                </Badge>
              </div>

              {userProgress && userProgress.length > 0 ? (
                <div className="space-y-4">
                  {/* Resumen del último progreso */}
                  {ultimoProgreso && (
                    <div className="bg-gradient-to-br from-orange-50 via-white to-red-50 rounded-xl border-2 border-orange-200 p-4">
                      <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                        <div className="bg-gradient-to-br from-orange-100 to-orange-50 rounded-lg p-3 text-center border border-orange-200">
                          <div className="text-xl font-bold text-orange-700">{ultimoProgreso.peso} kg</div>
                          <div className="text-xs text-orange-600 font-medium">Peso actual</div>
                        </div>
                        <div className="bg-gradient-to-br from-red-100 to-red-50 rounded-lg p-3 text-center border border-red-200">
                          <div className="text-xl font-bold text-red-700">
                            {new Date(ultimoProgreso.fecha).toLocaleDateString('es-ES', { 
                              day: 'numeric', 
                              month: 'short' 
                            })}
                          </div>
                          <div className="text-xs text-red-600 font-medium">Último registro</div>
                        </div>
                      </div>

                      {(ultimoProgreso.porcentajeGrasa || ultimoProgreso.masaMuscular) && (
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          {ultimoProgreso.porcentajeGrasa && (
                            <div className="bg-yellow-50 rounded-lg p-3 border border-yellow-200">
                              <div className="text-lg font-bold text-yellow-700">{ultimoProgreso.porcentajeGrasa}%</div>
                              <div className="text-xs text-yellow-600 font-medium">Grasa corporal</div>
                            </div>
                          )}
                          {ultimoProgreso.masaMuscular && (
                            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                              <div className="text-lg font-bold text-green-700">{ultimoProgreso.masaMuscular} kg</div>
                              <div className="text-xs text-green-600 font-medium">Masa muscular</div>
                            </div>
                          )}
                        </div>
                      )}

                      {ultimoProgreso.notas && (
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 mb-4">
                          <div className="text-xs font-medium text-gray-600 mb-1">Notas del último registro:</div>
                          <div className="text-sm text-gray-700">{ultimoProgreso.notas}</div>
                        </div>
                      )}

                      {/* Botón de acción principal */}
                      <Button 
                        onClick={() => setLocation("/trainer/progress")}
                        className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-semibold py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                      >
                        <TrendingUp className="w-5 h-5 mr-2" />
                        Ver Análisis Completo de Progreso
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-orange-50 rounded-xl border-2 border-dashed border-gray-300">
                  <div className="w-16 h-16 bg-gradient-to-r from-orange-100 to-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <TrendingUp className="w-8 h-8 text-orange-500" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-700 mb-2">Sin registros de progreso</h4>
                  <p className="text-gray-500 text-sm max-w-sm mx-auto mb-4">
                    Este usuario no ha registrado su progreso aún. Motívalo a que comience a registrar sus mediciones.
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setLocation("/trainer/progress")}
                    className="text-orange-600 border-orange-200 hover:bg-orange-50"
                  >
                    Ir a Progreso de Clientes
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        {/* Actividad Semanal */}
        <section className="px-4 mb-6">
          <Card className="bg-white shadow-sm border-l-4 border-l-indigo-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-900 text-lg flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full flex items-center justify-center mr-3">
                    <Activity className="w-4 h-4 text-white" />
                  </div>
                  Actividad Semanal
                </h3>
                <Badge variant="outline" className="text-indigo-600 border-indigo-200 bg-indigo-50">
                  Tiempo real
                </Badge>
              </div>

              {/* Estadísticas de actividad en tiempo real */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 text-center border border-green-200">
                  <div className="text-xl font-bold text-green-700">{actividadSemanal?.diasActivos || 0}</div>
                  <div className="text-xs text-green-600 font-medium">Días activos</div>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 text-center border border-blue-200">
                  <div className="text-xl font-bold text-blue-700">
                    {actividadSemanal?.ultimaSesion 
                      ? new Date(actividadSemanal.ultimaSesion).toLocaleDateString()
                      : 'N/A'
                    }
                  </div>
                  <div className="text-xs text-blue-600 font-medium">Última conexión</div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 text-center border border-purple-200">
                  <div className="text-xl font-bold text-purple-700">{actividadSemanal?.tiempoTotal || 0}h</div>
                  <div className="text-xs text-purple-600 font-medium">Tiempo total</div>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 text-center border border-orange-200">
                  <div className="text-xl font-bold text-orange-700">{actividadSemanal?.constancia || 0}%</div>
                  <div className="text-xs text-orange-600 font-medium">Constancia</div>
                </div>
              </div>

              {/* Calendario de actividad semanal */}
              <div className="mb-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-gray-700">Actividad de esta semana</span>
                  <span className="text-xs text-gray-500">Lun - Dom</span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((day, index) => {
                    const isActive = actividadSemanal?.actividadPorDia?.[index] || false;
                    const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1; // Ajustar domingo
                    const isToday = index === todayIndex;
                    return (
                      <div key={day} className="text-center">
                        <div className="text-xs font-medium text-gray-600 mb-1">{day}</div>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-200 ${
                          isActive 
                            ? isToday
                              ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white border-indigo-300 shadow-lg scale-110'
                              : 'bg-gradient-to-r from-green-400 to-emerald-500 text-white border-green-300'
                            : 'bg-gray-100 text-gray-400 border-gray-200'
                        }`}>
                          {isActive ? '✓' : '·'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Detalles de sesiones */}
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="flex items-center gap-2 text-gray-600 mb-2">
                      <Clock className="w-4 h-4 text-indigo-500" />
                      <span className="font-medium">Última sesión:</span>
                    </div>
                    <div className="text-gray-900 font-semibold">
                      {new Date().toLocaleDateString('es-ES', { 
                        day: 'numeric', 
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-gray-600 mb-2">
                      <TrendingUp className="w-4 h-4 text-indigo-500" />
                      <span className="font-medium">Promedio semanal:</span>
                    </div>
                    <div className="text-gray-900 font-semibold">30 min/día</div>
                  </div>
                </div>
              </div>

              {/* Indicador de estado */}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-green-700">Usuario activo</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setLocation("/trainer/users")}
                  className="text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                >
                  Ver Todos los Usuarios
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <TrainerBottomNavigation currentPath="/trainer/users" />
    </div>
  );
}