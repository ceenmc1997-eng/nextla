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
    <div className="space-y-0 p-0">
      {selectedDay.hasDiet ? (
        <>
          {/* Professional Dark Header matching reference design */}
          <div className="relative overflow-hidden bg-slate-800 px-6 py-8 text-white">
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              <div className="flex items-center justify-center mb-4">
                <div className="w-6 h-6 mr-2">
                  <Crown className="w-6 h-6 text-yellow-400" />
                </div>
                <span className="text-lg font-medium text-white">
                  {selectedDay.dietData?.dieta?.nombre || 'Plan Premium Completo'}
                </span>
              </div>
            </div>
          </div>

          {/* Status Cards - Professional Design */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50">
            {/* Plan Nutricional Card */}
            <div className="bg-emerald-600 rounded-2xl p-4 text-white relative overflow-hidden">
              <div className="absolute top-2 left-2">
                <Apple className="w-6 h-6 text-white" />
              </div>
              <div className="text-center pt-4">
                <h3 className="text-sm font-semibold mb-1">Plan</h3>
                <h3 className="text-sm font-semibold mb-1">Nutricional</h3>
                <p className="text-xs opacity-90">{mealsForDay.length} comidas</p>
              </div>
            </div>

            {/* Sin Rutina Card (if no routine) */}
            <div className="bg-slate-600 rounded-2xl p-4 text-white relative overflow-hidden">
              <div className="absolute top-2 left-2">
                <Dumbbell className="w-6 h-6 text-white opacity-60" />
              </div>
              <div className="text-center pt-4">
                <h3 className="text-sm font-semibold mb-1">
                  {selectedDay.hasRoutine ? 'Con Rutina' : 'Sin Rutina'}
                </h3>
                <p className="text-xs opacity-90">
                  {selectedDay.hasRoutine ? 'disponible' : 'No disponible'}
                </p>
              </div>
            </div>
          </div>

          {/* Main Nutrition Summary - Circular Design */}
          <div className="px-4 pb-4 bg-gray-50">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <div className="text-center">
                <div className="relative inline-flex items-center justify-center w-24 h-24 mb-4">
                  <div className="absolute inset-0 bg-emerald-500 rounded-full"></div>
                  <div className="relative w-20 h-20 bg-white rounded-full flex items-center justify-center">
                    <Apple className="w-10 h-10 text-emerald-600" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">!</span>
                    </div>
                  </div>
                </div>
                
                <h3 className="text-lg font-bold text-gray-900 mb-2">Plan Nutricional</h3>
                <p className="text-sm text-gray-600 mb-4">
                  {selectedDay.dietData?.dieta?.descripcion || 'Alimentación balanceada y personalizada'}
                </p>
                
                {/* Calories Display */}
                <div className="bg-gray-50 rounded-2xl p-4 mb-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900 mb-1">
                      {selectedDay.dietData?.dieta?.caloriasObjetivo || selectedDay.dietData?.dieta?.objetivoCaloriasdiarias || 0}
                    </div>
                    <div className="text-sm text-gray-600">calorías objetivo</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Professional Meals Section */}
          {mealsForDay.length > 0 && (
            <div className="bg-white">
              {mealsForDay.map((comida: any, index: number) => {
                const getMealInfo = (nombre: string, horario: string) => {
                  const nombreLower = nombre?.toLowerCase() || '';
                  const horarioLower = horario?.toLowerCase() || '';
                  
                  if (nombreLower.includes('desayuno')) return { emoji: '🍳', type: 'Desayuno', color: 'bg-orange-100', textColor: 'text-orange-600' };
                  if (nombreLower.includes('almuerzo') || nombreLower.includes('comida')) return { emoji: '🍽️', type: 'Almuerzo', color: 'bg-blue-100', textColor: 'text-blue-600' };
                  if (nombreLower.includes('cena')) return { emoji: '🌙', type: 'Cena', color: 'bg-purple-100', textColor: 'text-purple-600' };
                  if (nombreLower.includes('snack') || nombreLower.includes('merienda') || nombreLower.includes('colación')) return { emoji: '🥨', type: 'Merienda', color: 'bg-green-100', textColor: 'text-green-600' };
                  
                  // Detectar por horario como respaldo
                  if (horarioLower.includes('desayuno') || horarioLower.includes('7:') || horarioLower.includes('8:') || horarioLower.includes('9:')) return { emoji: '🍳', type: 'Desayuno', color: 'bg-orange-100', textColor: 'text-orange-600' };
                  if (horarioLower.includes('almuerzo') || horarioLower.includes('comida') || horarioLower.includes('12:') || horarioLower.includes('13:') || horarioLower.includes('14:')) return { emoji: '🍽️', type: 'Almuerzo', color: 'bg-blue-100', textColor: 'text-blue-600' };
                  if (horarioLower.includes('cena') || horarioLower.includes('19:') || horarioLower.includes('20:') || horarioLower.includes('21:')) return { emoji: '🌙', type: 'Cena', color: 'bg-purple-100', textColor: 'text-purple-600' };
                  
                  return { emoji: '🍽️', type: 'Comida', color: 'bg-gray-100', textColor: 'text-gray-600' };
                };

                const mealInfo = getMealInfo(comida.nombre || '', comida.horario || '');

                return (
                  <div key={index} className="border-b border-gray-100 last:border-b-0">
                    {/* Meal Header */}
                    <div className="px-4 py-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-12 h-12 ${mealInfo.color} rounded-2xl flex items-center justify-center`}>
                          <span className="text-2xl">{mealInfo.emoji}</span>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{mealInfo.type}</h3>
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <span>{comida.nombre || 'Sin nombre'}</span>
                            {comida.calorias && (
                              <span className="text-gray-900 font-medium">{comida.calorias} calorías</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Nutritional Information */}
                      <div className="mb-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Target className="w-4 h-4 text-emerald-600" />
                          <h4 className="font-semibold text-gray-900 text-sm">Información Nutricional</h4>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                            <div className="text-xl font-bold text-blue-600 mb-1">{comida.proteinas || 0}g</div>
                            <div className="text-blue-600 text-xs font-medium">Proteínas</div>
                          </div>
                          <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                            <div className="text-xl font-bold text-green-600 mb-1">{comida.carbohidratos || 0}g</div>
                            <div className="text-green-600 text-xs font-medium">Carbohidratos</div>
                          </div>
                          <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-center">
                            <div className="text-xl font-bold text-orange-600 mb-1">{comida.grasas || 0}g</div>
                            <div className="text-orange-600 text-xs font-medium">Grasas</div>
                          </div>
                        </div>
                      </div>

                      {/* Preparation Instructions */}
                      {comida.instrucciones && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-3">
                            <ChefHat className="w-4 h-4 text-purple-600" />
                            <h4 className="font-semibold text-gray-900 text-sm">Instrucciones de preparación</h4>
                          </div>
                          <div className="bg-purple-50 rounded-xl p-3">
                            <p className="text-purple-800 text-sm leading-relaxed whitespace-pre-line">
                              {comida.instrucciones}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Food/Ingredients */}
                      {((comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0) || 
                        (comida.ingredientes && typeof comida.ingredientes === 'string')) && (
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <Utensils className="w-4 h-4 text-gray-600" />
                            <h4 className="font-semibold text-gray-900 text-sm">Comida</h4>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-3">
                            {comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {comida.alimentos.map((alimento: string, idx: number) => (
                                  <span key={idx} className="bg-white px-3 py-1 rounded-full text-sm text-gray-700 border border-gray-200">
                                    {alimento}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-gray-700 text-sm">{comida.ingredientes}</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Additional Notes */}
          {selectedDay.dietData?.dieta?.notasAdicionales && (
            <div className="bg-white border-t border-gray-100">
              <div className="px-4 py-4">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <h4 className="font-semibold text-gray-900 text-sm">Notas del Plan</h4>
                </div>
                <div className="bg-blue-50 rounded-xl p-3">
                  <p className="text-blue-800 text-sm leading-relaxed whitespace-pre-line">
                    {selectedDay.dietData.dieta.notasAdicionales}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* No Meals Message */}
          {mealsForDay.length === 0 && (
            <div className="bg-white border-t border-gray-100">
              <div className="px-4 py-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Utensils className="w-8 h-8 text-gray-400" />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">No hay comidas programadas</h4>
                <p className="text-gray-600 text-sm">
                  No tienes comidas asignadas para este día
                </p>
              </div>
            </div>
          )}
        </>
      ) : (
        /* No Diet Assigned */
        <div className="space-y-0 p-0">
          {/* Professional Dark Header */}
          <div className="relative overflow-hidden bg-slate-800 px-6 py-8 text-white">
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
            </div>
          </div>

          {/* No Diet Message */}
          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Apple className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Sin plan nutricional</h3>
              <p className="text-gray-600 text-sm mb-4">
                No tienes un plan nutricional asignado para este día
              </p>
              <div className="bg-gray-50 rounded-2xl p-4">
                <p className="text-sm text-gray-600">
                  Contacta con tu entrenador para obtener tu plan personalizado
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderRoutineTab = () => (
    <div className="h-full overflow-y-auto overscroll-y-contain pb-6" style={{ WebkitOverflowScrolling: 'touch' }}>
      {selectedDay.hasRoutine && exercisesForDay.length > 0 ? (
        <>
          {/* Professional Header with Date */}
          <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 to-blue-900/30"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges */}
              <div className="flex items-center justify-center gap-3 mb-4">
                <Badge 
                  variant="secondary" 
                  className={`px-3 py-1 text-sm font-medium ${
                    selectedDay.hasDiet 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                      : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                  }`}
                >
                  {selectedDay.hasDiet ? 'Dieta disponible' : 'Sin dieta'}
                </Badge>
                <Badge 
                  variant="secondary" 
                  className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-3 py-1 text-sm font-medium"
                >
                  Rutina disponible
                </Badge>
              </div>

              {/* Large Routine Icon */}
              <div className="relative mx-auto w-20 h-20 mb-4">
                <div className="w-20 h-20 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center">
                  <Dumbbell className="w-10 h-10 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center">
                  <Zap className="w-3 h-3 text-white" />
                </div>
              </div>
            </div>
          </div>

          {/* Exercise Summary */}
          <div className="bg-gray-50 px-4 py-6">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 mb-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Resumen del entrenamiento</h3>
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border border-purple-200">
                  <div className="text-2xl font-bold text-purple-600 mb-1">{exercisesForDay.length}</div>
                  <div className="text-sm text-purple-700 font-medium">Ejercicios</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl border border-emerald-200">
                  <div className="text-2xl font-bold text-emerald-600 mb-1">
                    {exercisesForDay.reduce((total: number, ex: any) => total + (parseInt(ex.series) || 0), 0)}
                  </div>
                  <div className="text-sm text-emerald-700 font-medium">Series</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border border-orange-200">
                  <div className="text-2xl font-bold text-orange-600 mb-1">45</div>
                  <div className="text-sm text-orange-700 font-medium">Min est.</div>
                </div>
              </div>
            </div>

            {/* Exercise List */}
            <div className="space-y-4">
              {exercisesForDay.map((ejercicio: any, index: number) => (
                <div key={index} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg">
                      <span className="text-white font-bold text-lg">{index + 1}</span>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-bold text-gray-900 text-lg">{ejercicio.nombre}</h4>
                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                          Fuerza
                        </Badge>
                      </div>
                      
                      {ejercicio.descripcion && (
                        <p className="text-gray-600 text-sm mb-4 leading-relaxed">{ejercicio.descripcion}</p>
                      )}

                      {/* Exercise Stats Grid */}
                      <div className="grid grid-cols-4 gap-3 mb-4 bg-gray-50 rounded-2xl p-4">
                        <div className="text-center">
                          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                            <Repeat className="w-4 h-4 text-purple-600" />
                          </div>
                          <div className="font-bold text-purple-600 text-lg">{ejercicio.series}</div>
                          <div className="text-gray-600 text-xs">Series</div>
                        </div>
                        <div className="text-center">
                          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                            <Target className="w-4 h-4 text-emerald-600" />
                          </div>
                          <div className="font-bold text-emerald-600 text-lg">{ejercicio.repeticiones}</div>
                          <div className="text-gray-600 text-xs">Reps</div>
                        </div>
                        <div className="text-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                            <Weight className="w-4 h-4 text-blue-600" />
                          </div>
                          <div className="font-bold text-blue-600 text-lg">{ejercicio.peso || '-'}</div>
                          <div className="text-gray-600 text-xs">Peso</div>
                        </div>
                        <div className="text-center">
                          <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-2">
                            <Timer className="w-4 h-4 text-orange-600" />
                          </div>
                          <div className="font-bold text-orange-600 text-lg">{ejercicio.descanso ? `${ejercicio.descanso}s` : '-'}</div>
                          <div className="text-gray-600 text-xs">Descanso</div>
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Listo para entrenar</span>
                        </div>
                        <Button size="sm" className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl px-4 py-2">
                          <Play className="w-4 h-4 mr-2" />
                          Iniciar
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* No Routine */
        <div className="space-y-0 p-0">
          <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-900/30 to-slate-900/30"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges */}
              <div className="flex items-center justify-center gap-3 mb-4">
                <Badge 
                  variant="secondary" 
                  className={`px-3 py-1 text-sm font-medium ${
                    selectedDay.hasDiet 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                      : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                  }`}
                >
                  {selectedDay.hasDiet ? 'Dieta disponible' : 'Sin dieta'}
                </Badge>
                <Badge 
                  variant="secondary" 
                  className="bg-gray-500/20 text-gray-300 border-gray-500/30 px-3 py-1 text-sm font-medium"
                >
                  Sin rutina
                </Badge>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 text-center">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Dumbbell className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Día de descanso</h3>
              <p className="text-gray-600 text-sm mb-4">
                No tienes entrenamiento programado para este día
              </p>
              <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl p-4 border border-blue-100">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Heart className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">Recuperación activa</span>
                </div>
                <p className="text-sm text-blue-700">
                  Aprovecha para descansar y permitir que tus músculos se recuperen
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-md h-full max-h-[100vh] sm:max-h-[95vh] p-0 gap-0 bg-white overflow-hidden">
        <div className="flex flex-col h-full">
          {/* Professional Header */}
          <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-purple-900/20"></div>
            <div className="relative flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Detalles del día
                  </h2>
                  <p className="text-sm text-white/80">
                    {format(selectedDay.date, "d 'de' MMMM, yyyy", { locale: es })}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-10 w-10 p-0 text-white hover:bg-white/10 rounded-xl"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Professional Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-white shadow-sm">
              <TabsTrigger 
                value="diet" 
                className="rounded-none data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 data-[state=active]:border-b-2 data-[state=active]:border-emerald-500 font-semibold py-3"
              >
                <Apple className="w-4 h-4 mr-2" />
                Dieta
              </TabsTrigger>
              <TabsTrigger 
                value="routine" 
                className="rounded-none data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-500 font-semibold py-3"
              >
                <Dumbbell className="w-4 h-4 mr-2" />
                Rutina
              </TabsTrigger>
            </TabsList>
            
            <div className="flex-1 overflow-y-auto overscroll-y-contain" style={{ WebkitOverflowScrolling: 'touch' }}>
              <TabsContent value="diet" className="m-0 h-full pb-6">
                {renderDietTab()}
              </TabsContent>
              <TabsContent value="routine" className="m-0 h-full pb-6">
                {renderRoutineTab()}
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}