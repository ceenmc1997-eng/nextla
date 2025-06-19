import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  X, 
  Apple, 
  Dumbbell, 
  Clock, 
  Target, 
  Flame, 
  Activity,
  Play,
  Pause,
  ChefHat,
  Utensils,
  Calendar,
  Timer,
  Weight,
  Repeat,
  TrendingUp,
  BookOpen,
  ImageIcon,
  VideoIcon,
  Info,
  Star,
  Crown,
  Award,
  CheckCircle2,
  ArrowRight,
  Zap,
  Heart
} from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface DayDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDay: any;
}

export function DayDetailModal({ 
  open, 
  onOpenChange, 
  selectedDay 
}: DayDetailModalProps) {
  const [activeTab, setActiveTab] = useState("diet");
  const [playingVideos, setPlayingVideos] = useState<{ [key: string]: boolean }>({});
  const videoRefs = useRef<{ [key: string]: HTMLVideoElement | null }>({});

  if (!selectedDay) return null;

  const toggleVideoPlay = (exerciseId: string) => {
    const video = videoRefs.current[exerciseId];
    if (video) {
      if (playingVideos[exerciseId]) {
        video.pause();
      } else {
        video.play();
      }
      setPlayingVideos(prev => ({
        ...prev,
        [exerciseId]: !prev[exerciseId]
      }));
    }
  };

  const getDayOfWeek = (date: Date) => {
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 ? 7 : dayOfWeek;
  };

  const getExercisesForDay = () => {
    if (!selectedDay.routineData?.ejercicios) return [];
    const dayNumber = getDayOfWeek(selectedDay.date);
    return selectedDay.routineData.ejercicios.filter((ejercicio: any) => ejercicio.dia === dayNumber);
  };

  const getMealsForDay = () => {
    if (!selectedDay.dietData?.dieta?.comidas) return [];

    try {
      const comidas = Array.isArray(selectedDay.dietData.dieta.comidas) 
        ? selectedDay.dietData.dieta.comidas 
        : JSON.parse(selectedDay.dietData.dieta.comidas || '[]');

      const dayNumber = getDayOfWeek(selectedDay.date);
      return comidas.filter((comida: any) => comida.dia === dayNumber);
    } catch (error) {
      console.error('Error parsing meals:', error);
      return [];
    }
  };

  const exercisesForDay = getExercisesForDay();
  const mealsForDay = getMealsForDay();

  const renderDietTab = () => (
    <div className="space-y-4 p-3">
      {selectedDay.hasDiet ? (
        <>
          {/* VIP Header with Premium Design */}
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 rounded-3xl p-8 text-white shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-black/20 to-transparent"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-300/20 rounded-full blur-2xl"></div>

            <div className="relative z-10 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-6 shadow-xl">
                <Apple className="w-10 h-10 text-white drop-shadow-lg" />
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                  <Crown className="w-4 h-4 text-white" />
                </div>
              </div>

              <h2 className="text-3xl font-bold mb-3 tracking-wide">
                {selectedDay.dietData?.dieta?.nombre || 'Plan Nutricional Premium'}
              </h2>
              <p className="text-emerald-100 text-lg mb-4">
                {format(selectedDay.date, "EEEE, d 'de' MMMM", { locale: es })}
              </p>

              <div className="flex items-center justify-center gap-3">
                <Badge className="bg-white/20 text-white border-white/30 px-4 py-2 text-sm font-semibold">
                  <Star className="w-4 h-4 mr-2" />
                  Plan VIP
                </Badge>
                <Badge className="bg-white/20 text-white border-white/30 px-4 py-2 text-sm font-semibold">
                  <Award className="w-4 h-4 mr-2" />
                  Premium
                </Badge>
              </div>
            </div>
          </div>

          {/* Premium Stats Cards - Compactos para móvil */}
          <div className="grid grid-cols-2 gap-3 px-4">
            <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-3 border border-emerald-200 shadow-md">
              <div className="absolute top-0 right-0 w-8 h-8 bg-emerald-200/30 rounded-full blur-lg"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center shadow-md">
                    <Flame className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-emerald-600 uppercase tracking-wide truncate">Calorías</p>
                    <p className="text-lg font-bold text-emerald-900">
                      {selectedDay.dietData?.dieta?.caloriasObjetivo || selectedDay.dietData?.dieta?.objetivoCaloriasdiarias || 0}
                    </p>
                  </div>
                </div>
                <div className="flex items-center text-emerald-600">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  <span className="text-xs font-medium">Objetivo</span>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-3 border border-blue-200 shadow-md">
              <div className="absolute top-0 right-0 w-8 h-8 bg-blue-200/30 rounded-full blur-lg"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center shadow-md">
                    <Utensils className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-wide truncate">Comidas</p>
                    <p className="text-lg font-bold text-blue-900">{mealsForDay.length}</p>
                  </div>
                </div>
                <div className="flex items-center text-blue-600">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  <span className="text-xs font-medium">Hoy</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notas Generales del Plan Nutricional */}
          {selectedDay.dietData?.dieta?.notasAdicionales && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200 shadow-md">
              <h4 className="font-bold text-blue-900 mb-3 flex items-center gap-2 text-sm">
                <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">📋</span>
                </div>
                Notas Personalizadas del Plan Nutricional
              </h4>
              <div className="bg-white/80 rounded-lg p-3 border border-blue-200">
                <p className="text-blue-800 text-sm leading-relaxed whitespace-pre-line">
                  {selectedDay.dietData.dieta.notasAdicionales}
                </p>
              </div>
              <div className="mt-2 text-xs text-blue-600 flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span className="font-medium">Indicaciones especiales de tu entrenador para este plan</span>
              </div>
            </div>
          )}

          {/* Premium Meals Section */}
          {mealsForDay.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-2">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center">
                  <ChefHat className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Comidas del Día</h3>
                <div className="flex-1 h-px bg-gradient-to-r from-emerald-200 to-transparent"></div>
              </div>

              <div className="space-y-3">
                {mealsForDay.map((comida: any, index: number) => {
                  const getMealInfo = (nombre: string, horario: string) => {
                    const nombreLower = nombre?.toLowerCase() || '';
                    const horarioLower = horario?.toLowerCase() || '';
                    
                    // Detectar por nombre de comida primero
                    if (nombreLower.includes('desayuno')) return { icon: '🌅', emoji: '🥞', type: 'Desayuno', color: 'from-orange-400 to-amber-400' };
                    if (nombreLower.includes('almuerzo') || nombreLower.includes('comida')) return { icon: '☀️', emoji: '🍽️', type: 'Almuerzo', color: 'from-yellow-400 to-orange-400' };
                    if (nombreLower.includes('cena')) return { icon: '🌙', emoji: '🍽️', type: 'Cena', color: 'from-indigo-400 to-purple-400' };
                    if (nombreLower.includes('snack') || nombreLower.includes('merienda') || nombreLower.includes('colación')) return { icon: '⚡', emoji: '🍎', type: 'Merienda', color: 'from-green-400 to-emerald-400' };
                    
                    // Detectar por horario como respaldo
                    if (horarioLower.includes('desayuno') || horarioLower.includes('7:') || horarioLower.includes('8:') || horarioLower.includes('9:')) return { icon: '🌅', emoji: '🥞', type: 'Desayuno', color: 'from-orange-400 to-amber-400' };
                    if (horarioLower.includes('almuerzo') || horarioLower.includes('comida') || horarioLower.includes('12:') || horarioLower.includes('13:') || horarioLower.includes('14:')) return { icon: '☀️', emoji: '🍽️', type: 'Almuerzo', color: 'from-yellow-400 to-orange-400' };
                    if (horarioLower.includes('cena') || horarioLower.includes('19:') || horarioLower.includes('20:') || horarioLower.includes('21:')) return { icon: '🌙', emoji: '🍽️', type: 'Cena', color: 'from-indigo-400 to-purple-400' };
                    if (horarioLower.includes('snack') || horarioLower.includes('merienda') || horarioLower.includes('colación')) return { icon: '⚡', emoji: '🍎', type: 'Merienda', color: 'from-green-400 to-emerald-400' };
                    
                    return { icon: '🍽️', emoji: '🍽️', type: 'Comida', color: 'from-gray-400 to-slate-400' };
                  };

                  const getMealGradient = (index: number) => {
                    const gradients = [
                      'from-orange-400 to-pink-400',
                      'from-blue-400 to-purple-400', 
                      'from-green-400 to-teal-400',
                      'from-purple-400 to-indigo-400'
                    ];
                    return gradients[index % gradients.length];
                  };

                  const mealInfo = getMealInfo(comida.nombre || '', comida.horario || '');

                return (
                    <Card key={index} className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                      {/* Premium Meal Header - Compacto */}
                      <div className={`bg-gradient-to-r ${mealInfo.color} p-3 relative overflow-hidden`}>
                        <div className="absolute inset-0 bg-black/10"></div>
                        <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full blur-2xl"></div>

                        <div className="relative z-10 flex items-center gap-3">
                          <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg">
                            <div className="flex flex-col items-center">
                              <span className="text-lg">{mealInfo.emoji}</span>
                              <span className="text-xs text-white/90 font-semibold">{mealInfo.type}</span>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className="bg-white/20 text-white border-white/30 px-2 py-0.5 text-xs font-semibold">
                                {mealInfo.icon} {mealInfo.type}
                              </Badge>
                              {comida.horario && (
                                <Badge className="bg-white/20 text-white border-white/30 px-2 py-0.5 text-xs font-semibold">
                                  <Clock className="w-2.5 h-2.5 mr-1" />
                                  {comida.horario}
                                </Badge>
                              )}
                              <Badge className="bg-white/20 text-white border-white/30 px-2 py-0.5 text-xs font-semibold">
                                <Flame className="w-2.5 h-2.5 mr-1" />
                                {comida.calorias || 0} cal
                              </Badge>
                            </div>
                            <h4 className="text-lg font-bold text-white mb-1 truncate">{comida.nombre || 'Comida sin nombre'}</h4>
                            {comida.descripcion && (
                              <p className="text-white/90 text-xs leading-relaxed line-clamp-2">{comida.descripcion}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <CardContent className="p-3 space-y-3">
                        {/* Macronutrients Grid - Compacto */}
                        <div>
                          <h5 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                            <Target className="w-4 h-4 text-emerald-600" />
                            Información Nutricional
                          </h5>
                          <div className="grid grid-cols-2 gap-2">
                            <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-2 border border-orange-200">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-6 h-6 bg-gradient-to-br from-orange-500 to-red-500 rounded flex items-center justify-center">
                                  <Flame className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-xs font-bold text-orange-700 uppercase">Cal</span>
                              </div>
                              <div className="text-lg font-bold text-orange-900">{comida.calorias || 0}</div>
                            </div>

                            <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-lg p-2 border border-red-200">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-6 h-6 bg-gradient-to-br from-red-500 to-pink-500 rounded flex items-center justify-center">
                                  <Zap className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-xs font-bold text-red-700 uppercase">Prot</span>
                              </div>
                              <div className="text-lg font-bold text-red-900">{comida.proteinas || 0}g</div>
                            </div>

                            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-2 border border-blue-200">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded flex items-center justify-center">
                                  <Activity className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-xs font-bold text-blue-700 uppercase">Carb</span>
                              </div>
                              <div className="text-lg font-bold text-blue-900">{comida.carbohidratos || 0}g</div>
                            </div>

                            <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg p-2 border border-yellow-200">
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-6 h-6 bg-gradient-to-br from-yellow-500 to-amber-500 rounded flex items-center justify-center">
                                  <Heart className="w-3 h-3 text-white" />
                                </div>
                                <span className="text-xs font-bold text-yellow-700 uppercase">Gras</span>
                              </div>
                              <div className="text-lg font-bold text-yellow-900">{comida.grasas || 0}g</div>
                            </div>
                          </div>
                        </div>

                        {/* Ingredientes */}
                        {comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0 && (
                          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-3 border border-emerald-200">
                            <h6 className="text-sm font-bold text-emerald-900 mb-2 flex items-center gap-2">
                              <Apple className="w-4 h-4 text-emerald-600" />
                              Ingredientes
                            </h6>
                            <div className="grid grid-cols-1 gap-2">
                              {comida.alimentos.map((alimento: any, idx: number) => (
                                <div key={idx} className="flex items-center gap-2 bg-white/70 rounded-lg p-2 border border-emerald-100">
                                  <div className="w-2 h-2 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full flex-shrink-0"></div>
                                  <span className="font-medium text-emerald-900 text-sm flex-1">{alimento.nombre || alimento}</span>
                                  {alimento.cantidad && (
                                    <Badge variant="outline" className="text-emerald-700 border-emerald-300 text-xs px-2 py-0.5">
                                      {alimento.cantidad}
                                    </Badge>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Ingredientes como string (fallback) */}
                        {comida.ingredientes && typeof comida.ingredientes === 'string' && (
                          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg p-3 border border-emerald-200">
                            <h6 className="text-sm font-bold text-emerald-900 mb-2 flex items-center gap-2">
                              <Apple className="w-4 h-4 text-emerald-600" />
                              Ingredientes
                            </h6>
                            <p className="text-emerald-800 text-sm leading-relaxed whitespace-pre-line">{comida.ingredientes}</p>
                          </div>
                        )}

                        {/* Preparación / Instrucciones */}
                        {(comida.preparacion || comida.instrucciones) && (
                          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-3 border border-purple-200">
                            <h6 className="text-sm font-bold text-purple-900 mb-2 flex items-center gap-2">
                              <ChefHat className="w-4 h-4 text-purple-600" />
                              Instrucciones de Preparación
                            </h6>
                            <p className="text-purple-800 text-sm leading-relaxed whitespace-pre-line">
                              {comida.preparacion || comida.instrucciones}
                            </p>
                          </div>
                        )}

                        {/* Notas del Entrenador */}
                        {(comida.notas || comida.notasEntrenador || comida.observaciones || comida.notasPersonalizadas) && (
                          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-3 border border-amber-200 shadow-sm">
                            <h6 className="text-sm font-bold text-amber-900 mb-2 flex items-center gap-2">
                              <div className="w-5 h-5 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-xs">👨‍🏫</span>
                              </div>
                              Notas Personalizadas del Entrenador
                            </h6>
                            <div className="bg-white/80 rounded-lg p-3 border border-amber-200">
                              <p className="text-amber-800 text-sm leading-relaxed whitespace-pre-line">
                                {comida.notas || comida.notasEntrenador || comida.observaciones || comida.notasPersonalizadas}
                              </p>
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                              <span className="font-medium">Instrucciones especiales de tu entrenador</span>
                            </div>
                          </div>
                        )}

                        {/* Información adicional */}
                        {comida.descripcion && (
                          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-3 border border-blue-200">
                            <h6 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
                              <Info className="w-4 h-4 text-blue-600" />
                              Descripción
                            </h6>
                            <p className="text-blue-800 text-sm leading-relaxed">{comida.descripcion}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-slate-50 rounded-3xl border-2 border-dashed border-gray-200">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                <Apple className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-600 mb-3">Sin Comidas Programadas</h3>
              <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
                No hay comidas específicas programadas para este día. Consulta con tu entrenador.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-slate-50 rounded-3xl border-2 border-dashed border-gray-200">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <Apple className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-600 mb-3">Sin Plan Nutricional</h3>
          <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
            No tienes un plan nutricional asignado para este día
          </p>
        </div>
      )}
    </div>
  );

  const renderRoutineTab = () => (
    <div className="space-y-4 p-3">
      {selectedDay.hasRoutine ? (
        <>
          {/* VIP Header with Premium Design */}
          <div className="relative overflow-hidden bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 rounded-3xl p-8 text-white shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-black/20 to-transparent"></div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-300/20 rounded-full blur-2xl"></div>

            <div className="relative z-10 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl mb-6 shadow-xl">
                <Dumbbell className="w-10 h-10 text-white drop-shadow-lg" />
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                  <Crown className="w-4 h-4 text-white" />
                </div>
              </div>

              <h2 className="text-3xl font-bold mb-3 tracking-wide">
                {selectedDay.routineData?.nombre || 'Rutina de Entrenamiento Elite'}
              </h2>
              <p className="text-purple-100 text-lg mb-4">
                {format(selectedDay.date, "EEEE, d 'de' MMMM", { locale: es })}
              </p>

              <div className="flex items-center justify-center gap-3">
                <Badge className="bg-white/20 text-white border-white/30 px-4 py-2 text-sm font-semibold">
                  <Star className="w-4 h-4 mr-2" />
                  Rutina Elite
                </Badge>
                <Badge className="bg-white/20 text-white border-white/30 px-4 py-2 text-sm font-semibold">
                  <Award className="w-4 h-4 mr-2" />
                  Premium
                </Badge>
              </div>
            </div>
          </div>

          {/* Premium Stats Cards - Compactos para móvil */}
          <div className="grid grid-cols-2 gap-3 px-4">
            <div className="relative overflow-hidden bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-3 border border-purple-200 shadow-md">
              <div className="absolute top-0 right-0 w-8 h-8 bg-purple-200/30 rounded-full blur-lg"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center shadow-md">
                    <Dumbbell className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-purple-600 uppercase tracking-wide truncate">Ejercicios</p>
                    <p className="text-lg font-bold text-purple-900">{exercisesForDay.length}</p>
                  </div>
                </div>
                <div className="flex items-center text-purple-600">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  <span className="text-xs font-medium">Hoy</span>
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-3 border border-blue-200 shadow-md">
              <div className="absolute top-0 right-0 w-8 h-8 bg-blue-200/30 rounded-full blur-lg"></div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shadow-md">
                    <Timer className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-blue-600 uppercase tracking-wide truncate">Duración</p>
                    <p className="text-lg font-bold text-blue-900">
                      {selectedDay.routineData?.tiempoEstimado || 45} <span className="text-sm">min</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center text-blue-600">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  <span className="text-xs font-medium">Est.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notas Generales de la Rutina */}
          {selectedDay.routineData?.notasAdicionales && (
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-200 shadow-md">
              <h4 className="font-bold text-purple-900 mb-3 flex items-center gap-2 text-sm">
                <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">💪</span>
                </div>
                Notas Personalizadas de la Rutina
              </h4>
              <div className="bg-white/80 rounded-lg p-3 border border-purple-200">
                <p className="text-purple-800 text-sm leading-relaxed whitespace-pre-line">
                  {selectedDay.routineData.notasAdicionales}
                </p>
              </div>
              <div className="mt-2 text-xs text-purple-600 flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span className="font-medium">Instrucciones especiales de entrenamiento</span>
              </div>
            </div>
          )}

          {/* Premium Exercises Section */}
          {exercisesForDay.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 px-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg flex items-center justify-center">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Ejercicios del Día</h3>
                <div className="flex-1 h-px bg-gradient-to-r from-purple-200 to-transparent"></div>
              </div>

              <div className="space-y-3">
                {exercisesForDay.map((ejercicioRutina: any, index: number) => {
                  const ejercicio = ejercicioRutina.ejercicio || {};
                  const exerciseId = `exercise-${ejercicio?.id || index}`;

                  const getExerciseGradient = (index: number) => {
                    const gradients = [
                      'from-purple-400 to-indigo-400',
                      'from-blue-400 to-cyan-400', 
                      'from-indigo-400 to-purple-400',
                      'from-cyan-400 to-blue-400'
                    ];
                    return gradients[index % gradients.length];
                  };

                  return (
                    <Card key={index} className="overflow-hidden border-0 shadow-lg hover:shadow-xl transition-all duration-300">
                      {/* Premium Exercise Header - Compacto */}
                      <div className={`bg-gradient-to-r ${getExerciseGradient(index)} p-3 relative overflow-hidden`}>
                        <div className="absolute inset-0 bg-black/10"></div>
                        <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full blur-2xl"></div>

                        <div className="relative z-10 flex items-center gap-3">
                          <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-lg font-bold text-white shadow-lg">
                            {index + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-lg font-bold text-white mb-1 truncate">
                              {ejercicio?.nombre || 'Ejercicio sin nombre'}
                            </h4>
                            {ejercicio?.descripcion && (
                              <p className="text-white/90 text-xs leading-relaxed line-clamp-2">{ejercicio.descripcion}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <CardContent className="p-3 space-y-3">
                        {/* Exercise Parameters - Compacto */}
                        <div>
                          <h5 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                            <Target className="w-4 h-4 text-purple-600" />
                            Parámetros
                          </h5>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-2 border border-blue-200 text-center">
                              <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-indigo-500 rounded flex items-center justify-center mx-auto mb-1">
                                <Repeat className="w-3 h-3 text-white" />
                              </div>
                              <div className="text-lg font-bold text-blue-900">
                                {ejercicioRutina.series || 3}
                              </div>
                              <div className="text-xs font-medium text-blue-600">Series</div>
                            </div>

                            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-2 border border-green-200 text-center">
                              <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-500 rounded flex items-center justify-center mx-auto mb-1">
                                <TrendingUp className="w-3 h-3 text-white" />
                              </div>
                              <div className="text-lg font-bold text-green-900">
                                {ejercicioRutina.repeticiones || 12}
                              </div>
                              <div className="text-xs font-medium text-green-600">Reps</div>
                            </div>

                            {ejercicioRutina.peso ? (
                              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-lg p-2 border border-orange-200 text-center">
                                <div className="w-6 h-6 bg-gradient-to-br from-orange-500 to-red-500 rounded flex items-center justify-center mx-auto mb-1">
                                  <Weight className="w-3 h-3 text-white" />
                                </div>
                                <div className="text-lg font-bold text-orange-900">
                                  {ejercicioRutina.peso}
                                </div>
                                <div className="text-xs font-medium text-orange-600">kg</div>
                              </div>
                            ) : ejercicioRutina.duracion ? (
                              <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-2 border border-purple-200 text-center">
                                <div className="w-6 h-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded flex items-center justify-center mx-auto mb-1">
                                  <Timer className="w-3 h-3 text-white" />
                                </div>
                                <div className="text-lg font-bold text-purple-900">
                                  {ejercicioRutina.duracion}
                                </div>
                                <div className="text-xs font-medium text-purple-600">seg</div>
                              </div>
                            ) : (
                              <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-lg p-2 border border-gray-200 text-center">
                                <div className="w-6 h-6 bg-gradient-to-br from-gray-400 to-slate-400 rounded flex items-center justify-center mx-auto mb-1">
                                  <Activity className="w-3 h-3 text-white" />
                                </div>
                                <div className="text-lg font-bold text-gray-900">-</div>
                                <div className="text-xs font-medium text-gray-600">Libre</div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Exercise Badges - Compacto */}
                        <div className="flex flex-wrap gap-1">
                          {ejercicio?.categoria && (
                            <Badge variant="outline" className="px-2 py-0.5 text-xs border-purple-300 text-purple-700 bg-purple-50">
                              {ejercicio.categoria}
                            </Badge>
                          )}
                          {ejercicio?.nivelDificultad && (
                            <Badge variant="secondary" className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700">
                              {ejercicio.nivelDificultad}
                            </Badge>
                          )}
                          {ejercicio?.tipoEjercicio && (
                            <Badge className="px-2 py-0.5 text-xs bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                              {ejercicio.tipoEjercicio}
                            </Badge>
                          )}
                        </div>

                        {/* Notas del Entrenador */}
                        {(ejercicioRutina.notas || ejercicioRutina.notasEntrenador || ejercicioRutina.observaciones || ejercicioRutina.notasPersonalizadas) && (
                          <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-lg p-3 border border-amber-200 shadow-sm">
                            <h6 className="text-sm font-bold text-amber-800 mb-2 flex items-center gap-2">
                              <div className="w-5 h-5 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                                <span className="text-white text-xs">👨‍🏫</span>
                              </div>
                              Notas Personalizadas del Entrenador
                            </h6>
                            <div className="bg-white/80 rounded-lg p-3 border border-amber-200">
                              <p className="text-amber-700 text-sm leading-relaxed whitespace-pre-line">
                                {ejercicioRutina.notas || ejercicioRutina.notasEntrenador || ejercicioRutina.observaciones || ejercicioRutina.notasPersonalizadas}
                              </p>
                            </div>
                            <div className="mt-2 flex items-center gap-2 text-xs text-amber-600">
                              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                              <span className="font-medium">Técnica y consejos especiales</span>
                            </div>
                          </div>
                        )}

                        {/* Instructions - Compacto */}
                        {ejercicio?.instrucciones && (
                          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-lg p-3 border border-purple-200">
                            <h6 className="text-sm font-bold text-purple-900 mb-2 flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-purple-600" />
                              Técnica de Ejecución
                            </h6>
                            <div className="text-purple-800 text-sm leading-relaxed whitespace-pre-line">
                              {ejercicio.instrucciones}
                            </div>
                          </div>
                        )}

                        {/* Multimedia Section - Compacto */}
                        {(ejercicio?.videoUrl || ejercicio?.imagenUrl) && (
                          <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-lg p-3 border border-gray-200">
                            <h6 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                              {ejercicio.videoUrl ? (
                                <VideoIcon className="w-4 h-4 text-purple-600" />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-purple-600" />
                              )}
                              Demostración
                            </h6>

                            {ejercicio.videoUrl ? (
                              <div className="relative bg-black rounded-lg overflow-hidden shadow-md">
                                <video
                                  ref={(el) => { videoRefs.current[exerciseId] = el; }}
                                  src={ejercicio.videoUrl}
                                  className="w-full h-40 object-cover"
                                  onEnded={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: false }))}
                                  onPlay={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: true }))}
                                  onPause={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: false }))}
                                />
                                <button
                                  onClick={() => toggleVideoPlay(exerciseId)}
                                  className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all duration-300 flex items-center justify-center group"
                                >
                                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg">
                                    {playingVideos[exerciseId] ? (
                                      <Pause className="w-6 h-6" />
                                    ) : (
                                      <Play className="w-6 h-6 ml-0.5" />
                                    )}
                                  </div>
                                </button>
                              </div>
                            ) : ejercicio.imagenUrl && (
                              <div className="relative rounded-lg overflow-hidden shadow-md">
                                <img
                                  src={ejercicio.imagenUrl}
                                  alt={ejercicio.nombre}
                                  className="w-full h-40 object-cover"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-slate-50 rounded-3xl border-2 border-dashed border-gray-200">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                <Dumbbell className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-600 mb-3">Sin Ejercicios Programados</h3>
              <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
                No hay ejercicios específicos programados para este día
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-slate-50 rounded-3xl border-2 border-dashed border-gray-200">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <Dumbbell className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-600 mb-3">Sin Rutina Asignada</h3>
          <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
            No tienes una rutina de entrenamiento asignada para este día
          </p>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-white overflow-hidden flex flex-col">
        {/* Premium Header */}
        <DialogHeader className="flex-shrink-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-black/20 to-transparent"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-white/10 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-blue-300/20 to-transparent rounded-full blur-2xl"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-full blur-3xl"></div>

          <div className="relative z-10 px-6 py-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <button
                  onClick={() => onOpenChange(false)}
                  className="w-12 h-12 bg-white/15 hover:bg-white/25 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 backdrop-blur-sm shadow-lg"
                >
                  <X className="w-6 h-6 text-white" />
                </button>
                <div className="flex-1 min-w-0">
                  <DialogTitle className="text-2xl font-bold text-white truncate mb-2">
                    {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
                  </DialogTitle>
                  <p className="text-white/80 text-lg truncate flex items-center gap-2">
                    <Crown className="w-5 h-5 text-yellow-400" />
                    Plan Premium Completo
                  </p>
                </div>
              </div>
            </div>

            {/* Premium Status Indicators */}
            <div className="flex items-center gap-4 justify-center">
              <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl backdrop-blur-sm shadow-lg transition-all duration-300 ${
                selectedDay.hasDiet 
                  ? 'bg-gradient-to-r from-emerald-500/30 to-teal-500/30 border border-emerald-400/40' 
                  : 'bg-white/10 border border-white/20'
              }`}>
                <Apple className="w-6 h-6 text-white" />
                <div>
                  <span className="text-white font-bold text-lg">
                    {selectedDay.hasDiet ? 'Plan Nutricional' : 'Sin Dieta'}
                  </span>
                  <p className="text-white/80 text-sm">
                    {selectedDay.hasDiet ? `${mealsForDay.length} comidas` : 'No disponible'}
                  </p>
                </div>
              </div>

              <div className={`flex items-center gap-3 px-6 py-3 rounded-2xl backdrop-blur-sm shadow-lg transition-all duration-300 ${
                selectedDay.hasRoutine 
                  ? 'bg-gradient-to-r from-purple-500/30 to-indigo-500/30 border border-purple-400/40' 
                  : 'bg-white/10 border border-white/20'
              }`}>
                <Dumbbell className="w-6 h-6 text-white" />
                <div>
                  <span className="text-white font-bold text-lg">
                    {selectedDay.hasRoutine ? 'Rutina Elite' : 'Sin Rutina'}
                  </span>
                  <p className="text-white/80 text-sm">
                    {selectedDay.hasRoutine ? `${exercisesForDay.length} ejercicios` : 'No disponible'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-50 to-slate-50">
          <div className="p-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              {/* Premium Tab Navigation */}
              <TabsList className="grid grid-cols-2 gap-3 p-2 h-auto bg-white/90 backdrop-blur-sm rounded-2xl mb-8 shadow-xl border border-white/50">
                <TabsTrigger
                  value="diet"
                  className={`relative min-h-[80px] rounded-xl transition-all duration-500 shadow-lg border-0 overflow-hidden ${
                    activeTab === "diet"
                      ? "bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-2xl scale-105"
                      : "bg-white hover:bg-gray-50 text-gray-700 shadow-md hover:shadow-lg hover:scale-102"
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10 flex flex-col items-center gap-2 p-4">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 ${
                      activeTab === "diet" ? 'bg-white/20 backdrop-blur-sm' : 'bg-gradient-to-br from-emerald-500 to-teal-500'
                    }`}>
                      <Apple className={`w-6 h-6 ${
                        activeTab === "diet" ? 'text-white' : 'text-white'
                      }`} />
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold leading-tight">
                        Plan Nutricional
                      </div>
                      <div className="text-xs opacity-80">
                        {selectedDay.hasDiet ? `${mealsForDay.length} comidas premium` : 'No disponible'}
                      </div>
                    </div>
                  </div>
                </TabsTrigger>

                <TabsTrigger
                  value="routine"
                  className={`relative min-h-[80px] rounded-xl transition-all duration-500 shadow-lg border-0 overflow-hidden ${
                    activeTab === "routine"
                      ? "bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 text-white shadow-2xl scale-105"
                      : "bg-white hover:bg-gray-50 text-gray-700 shadow-md hover:shadow-lg hover:scale-102"
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative z-10 flex flex-col items-center gap-2 p-4">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 ${
                      activeTab === "routine" ? 'bg-white/20 backdrop-blur-sm' : 'bg-gradient-to-br from-purple-500 to-indigo-500'
                    }`}>
                      <Dumbbell className={`w-6 h-6 ${
                        activeTab === "routine" ? 'text-white' : 'text-white'
                      }`} />
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold leading-tight">
                        Rutina Elite
                      </div>
                      <div className="text-xs opacity-80">
                        {selectedDay.hasRoutine ? `${exercisesForDay.length} ejercicios` : 'No disponible'}
                      </div>
                    </div>
                  </div>
                </TabsTrigger>
              </TabsList>

              {/* Tab Content */}
              <div className="min-h-[500px]">
                <TabsContent value="diet" className="mt-0">
                  {renderDietTab()}
                </TabsContent>

                <TabsContent value="routine" className="mt-0">
                  {renderRoutineTab()}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}