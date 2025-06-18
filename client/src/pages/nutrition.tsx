import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import MobileHeader from "@/components/mobile-header";
import BottomNavigation from "@/components/bottom-navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Apple, 
  Target, 
  Calendar, 
  CheckCircle, 
  Clock, 
  Utensils,
  TrendingUp,
  Award,
  ChevronRight,
  AlertCircle,
  Heart
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Comida {
  nombre: string;
  descripcion?: string;
  calorias: number;
  proteinas: number;
  carbohidratos: number;
  grasas: number;
  horario: string;
  dia?: string;
}

interface Dieta {
  id: number;
  nombre: string;
  descripcion?: string;
  objetivoCaloriasdiarias: number;
  comidas: Comida[];
  creadoPor?: number;
  createdAt?: string;
  duracionDias?: number;
  notasAdicionales?: string;
}

interface DietaAsignada {
  id: number;
  usuarioId: number;
  dietaId: number;
  entrenadorId: number;
  fechaInicio: string;
  fechaFin?: string;
  activa: boolean;
  dieta: Dieta;
}

interface DietaCompletada {
  id: number;
  usuarioId: number;
  dietaAsignadaId: number;
  fecha: string;
  notas?: string;
}

export default function NutritionPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [currentPath] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // Queries
  const { data: dietas = [], isLoading: dietasLoading } = useQuery({
    queryKey: ["/api/dietas/usuario", user.id],
    queryFn: async () => {
      const response = await fetch(`/api/dietas/usuario/${user.id}`, {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Error al cargar dietas");
      return response.json();
    },
    refetchInterval: 10000
  });

  const { data: dietasCompletadas = [] } = useQuery({
    queryKey: ["/api/dietas/completadas", user.id],
    queryFn: async () => {
      const response = await fetch("/api/dietas/completadas", {
        credentials: "include"
      });
      if (!response.ok) return [];
      return response.json();
    }
  });

  // Mutation para completar dieta
  const completarDietaMutation = useMutation({
    mutationFn: async (data: { dietaAsignadaId: number; notas?: string }) => {
      const response = await fetch("/api/dietas/completar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          usuarioId: user.id,
          dietaAsignadaId: data.dietaAsignadaId,
          fecha: new Date().toISOString(),
          notas: data.notas || `Dieta completada el ${new Date().toLocaleDateString('es-ES')}`
        })
      });
      if (!response.ok) throw new Error("Error al completar dieta");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/completadas"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dietas/usuario"] });
      toast({ 
        title: "¡Dieta completada!", 
        description: "Tu progreso nutricional ha sido registrado." 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Error", 
        description: error.message, 
        variant: "destructive" 
      });
    }
  });

  const marcarDietaCompletada = (dietaAsignada: DietaAsignada) => {
    completarDietaMutation.mutate({
      dietaAsignadaId: dietaAsignada.id,
      notas: `Plan ${dietaAsignada.dieta.nombre} completado exitosamente`
    });
  };

  // Calcular estadísticas nutricionales
  const getEstadisticasNutricionales = () => {
    const dietasActivas = dietas.filter((d: DietaAsignada) => d.activa === true);
    const totalComidas = dietasActivas.reduce((total: number, d: DietaAsignada) => {
      return total + (d.dieta.comidas?.length || 0);
    }, 0);

    const caloriasPromedio = dietasActivas.reduce((total: number, d: DietaAsignada) => {
      return total + (d.dieta.objetivoCaloriasdiarias || 0);
    }, 0) / (dietasActivas.length || 1);

    return {
      dietasActivas: dietasActivas.length,
      totalComidas,
      caloriasPromedio: Math.round(caloriasPromedio),
      dietasCompletadasHoy: dietasCompletadas.filter((dc: DietaCompletada) => {
        const hoy = new Date();
        const fechaCompletada = new Date(dc.fecha);
        return fechaCompletada.toDateString() === hoy.toDateString();
      }).length
    };
  };

  const estadisticas = getEstadisticasNutricionales();

  if (dietasLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 pb-20">
        <MobileHeader user={user} />
        <main className="px-4 py-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
              <p className="text-slate-600">Cargando tus planes nutricionales...</p>
            </div>
          </div>
        </main>
        <BottomNavigation currentPath={currentPath} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 pb-20">
      <MobileHeader user={user} />

      <main className="px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Mi Nutrición</h1>
          <p className="text-slate-600">Sigue tu plan nutricional y registra tu progreso</p>
        </div>

        {/* Estadísticas rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-700">{estadisticas.dietasActivas}</div>
              <div className="text-sm text-green-600">Planes Activos</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-700">{estadisticas.caloriasPromedio}</div>
              <div className="text-sm text-blue-600">Cal/día promedio</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-700">{estadisticas.totalComidas}</div>
              <div className="text-sm text-purple-600">Comidas Planificadas</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-700">{dietasCompletadas.length}</div>
              <div className="text-sm text-orange-600">Días Completados</div>
            </CardContent>
          </Card>
        </div>

        {/* Contenido principal */}
        <Tabs defaultValue="activas" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="activas" className="flex items-center gap-2">
              <Apple className="w-4 h-4" />
              Planes Activos
            </TabsTrigger>
            <TabsTrigger value="historial" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Historial
            </TabsTrigger>
          </TabsList>

          {/* Planes activos */}
          <TabsContent value="activas">
            {dietas.filter((d: DietaAsignada) => d.activa).length === 0 ? (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Apple className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin planes nutricionales activos</h3>
                <p className="text-slate-600 mb-4">
                  Tu entrenador te asignará un plan nutricional personalizado pronto.
                </p>
                <Button 
                  onClick={() => setLocation("/user/coach")}
                  className="bg-gradient-to-r from-green-600 to-emerald-600"
                >
                  Contactar Entrenador
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </Card>
            ) : (
              <div className="space-y-6">
                {dietas
                  .filter((dietaAsignada: DietaAsignada) => dietaAsignada.activa)
                  .map((dietaAsignada: DietaAsignada) => {
                    const comidas = dietaAsignada.dieta.comidas || [];
                    const totalCalorias = comidas.reduce((sum: number, comida: Comida) => sum + comida.calorias, 0);
                    const totalProteinas = comidas.reduce((sum: number, comida: Comida) => sum + comida.proteinas, 0);
                    const totalCarbohidratos = comidas.reduce((sum: number, comida: Comida) => sum + comida.carbohidratos, 0);
                    const totalGrasas = comidas.reduce((sum: number, comida: Comida) => sum + comida.grasas, 0);

                    // Calcular días restantes
                    let diasRestantes = 0;
                    if (dietaAsignada.fechaFin) {
                      const today = new Date();
                      const fechaFin = new Date(dietaAsignada.fechaFin);
                      const diff = fechaFin.getTime() - today.getTime();
                      diasRestantes = Math.ceil(diff / (1000 * 3600 * 24));
                    }

                    const progress = dietaAsignada.dieta.objetivoCaloriasdiarias > 0 
                      ? Math.min((totalCalorias / dietaAsignada.dieta.objetivoCaloriasdiarias) * 100, 100)
                      : 0;

                    return (
                      <Card key={dietaAsignada.id} className="overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300">
                        {/* Header del plan */}
                        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 text-white">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-xl font-bold mb-2">{dietaAsignada.dieta.nombre}</h3>
                              <p className="text-green-100 text-sm mb-3">
                                {dietaAsignada.dieta.descripcion || 'Plan nutricional personalizado'}
                              </p>
                              <div className="flex items-center gap-4 text-sm">
                                <span className="flex items-center gap-1">
                                  <Target className="w-4 h-4" />
                                  {dietaAsignada.dieta.objetivoCaloriasdiarias} cal/día
                                </span>
                                <span className="flex items-center gap-1">
                                  <Utensils className="w-4 h-4" />
                                  {comidas.length} comidas
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <Badge className="bg-white/20 text-white border-white/30">
                                ACTIVO
                              </Badge>
                              {diasRestantes > 0 && (
                                <div className="text-center bg-white/20 rounded-lg p-2 min-w-[60px]">
                                  <div className="text-lg font-bold">{diasRestantes}</div>
                                  <div className="text-xs">días restantes</div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <CardContent className="p-6">
                          {/* Resumen nutricional */}
                          <div className="grid grid-cols-4 gap-4 mb-6">
                            <div className="text-center bg-blue-50 rounded-lg p-3 border border-blue-200">
                              <div className="text-lg font-bold text-blue-700">{totalCalorias}</div>
                              <div className="text-xs text-blue-600">Calorías totales</div>
                            </div>
                            <div className="text-center bg-green-50 rounded-lg p-3 border border-green-200">
                              <div className="text-lg font-bold text-green-700">{totalProteinas}g</div>
                              <div className="text-xs text-green-600">Proteínas</div>
                            </div>
                            <div className="text-center bg-orange-50 rounded-lg p-3 border border-orange-200">
                              <div className="text-lg font-bold text-orange-700">{totalCarbohidratos}g</div>
                              <div className="text-xs text-orange-600">Carbohidratos</div>
                            </div>
                            <div className="text-center bg-purple-50 rounded-lg p-3 border border-purple-200">
                              <div className="text-lg font-bold text-purple-700">{totalGrasas}g</div>
                              <div className="text-xs text-purple-600">Grasas</div>
                            </div>
                          </div>

                          {/* Progreso hacia objetivo calórico */}
                          <div className="mb-6">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium text-slate-700">Progreso calórico</span>
                              <span className="text-sm font-bold text-slate-900">{progress.toFixed(0)}%</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                            <div className="flex justify-between text-xs text-slate-500 mt-1">
                              <span>{totalCalorias} cal</span>
                              <span>Objetivo: {dietaAsignada.dieta.objetivoCaloriasdiarias} cal</span>
                            </div>
                          </div>

                          {/* Lista de comidas */}
                          <div className="space-y-3 mb-6">
                            <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                              <Utensils className="w-4 h-4 text-green-600" />
                              Plan de Comidas
                            </h4>
                            {comidas.map((comida: Comida, index: number) => (
                              <div key={index} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <h5 className="font-medium text-slate-900">{comida.nombre}</h5>
                                    {comida.horario && (
                                      <Badge variant="outline" className="text-xs">
                                        <Clock className="w-3 h-3 mr-1" />
                                        {comida.horario}
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="text-sm font-bold text-slate-700">{comida.calorias} cal</span>
                                </div>
                                {comida.descripcion && (
                                  <p className="text-sm text-slate-600 mb-2">{comida.descripcion}</p>
                                )}
                                <div className="flex gap-4 text-xs text-slate-500">
                                  <span>{comida.proteinas}g proteínas</span>
                                  <span>{comida.carbohidratos}g carbohidratos</span>
                                  <span>{comida.grasas}g grasas</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Notas adicionales del entrenador */}
                          {dietaAsignada.dieta.notasAdicionales && (
                            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 mb-6">
                              <div className="flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5" />
                                <div>
                                  <div className="text-sm font-medium text-blue-800 mb-1">Notas del entrenador:</div>
                                  <div className="text-sm text-blue-700">{dietaAsignada.dieta.notasAdicionales}</div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Botón para completar */}
                          <div className="flex justify-end">
                            <Button 
                              onClick={() => marcarDietaCompletada(dietaAsignada)}
                              disabled={completarDietaMutation.isPending}
                              className="bg-gradient-to-r from-green-600 to-emerald-600 text-white"
                            >
                              {completarDietaMutation.isPending ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                  Completando...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Marcar como Completado
                                </>
                              )}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            )}
          </TabsContent>

          {/* Historial */}
          <TabsContent value="historial">
            {dietasCompletadas.length === 0 ? (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-slate-600" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">Sin historial nutricional</h3>
                <p className="text-slate-600">
                  Aquí aparecerán los planes nutricionales que hayas completado.
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {dietasCompletadas.map((completada: DietaCompletada) => (
                  <Card key={completada.id} className="hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-6 h-6 text-white" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900">Plan Nutricional Completado</h4>
                            <p className="text-sm text-slate-600">
                              Completado el {format(new Date(completada.fecha), 'dd/MM/yyyy', { locale: es })}
                            </p>
                            {completada.notas && (
                              <p className="text-sm text-slate-500 mt-1 italic">"{completada.notas}"</p>
                            )}
                          </div>
                        </div>
                        <Badge className="bg-green-100 text-green-800 border-green-200">
                          <Award className="w-3 h-3 mr-1" />
                          Completado
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <BottomNavigation currentPath={currentPath} />
    </div>
  );
}