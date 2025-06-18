import { useState, useRef, useMemo } from "react";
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
  Info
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

  const formatObjective = (objetivo: string) => {
    if (!objetivo) return "No especificado";
    return objetivo.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getDayOfWeek = (date: Date) => {
    const dayOfWeek = date.getDay();
    return dayOfWeek === 0 ? 7 : dayOfWeek; // Convertir domingo de 0 a 7
  };

  // Obtener el día de la semana del día seleccionado
  const selectedDayOfWeek = useMemo(() => {
    if (!selectedDay?.date) return null;
    const dayOfWeek = selectedDay.date.getDay();
    // Convertir a formato que usa el sistema (1 = lunes, 2 = martes, ..., 7 = domingo)
    return dayOfWeek === 0 ? 7 : dayOfWeek;
  }, [selectedDay]);

  // Filtrar ejercicios del día seleccionado específico
  const dayExercises = useMemo(() => {
    if (!selectedDay?.routineData?.ejercicios || !selectedDayOfWeek) return [];

    return selectedDay.routineData.ejercicios.filter((ejercicio: any) => {
      return ejercicio.diaRutina === selectedDayOfWeek;
    });
  }, [selectedDay, selectedDayOfWeek]);

  // Filtrar comidas del día seleccionado específico
  const dayMeals = useMemo(() => {
    if (!selectedDay?.dietData?.dieta?.comidas || !selectedDayOfWeek) return [];

    try {
      const comidas = Array.isArray(selectedDay.dietData.dieta.comidas) ? 
        selectedDay.dietData.dieta.comidas : 
        JSON.parse(selectedDay.dietData.dieta.comidas || '[]');

      return comidas.filter((comida: any) => {
        return comida.dia === selectedDayOfWeek;
      });
    } catch (error) {
      console.error('Error parsing comidas:', error);
      return [];
    }
  }, [selectedDay, selectedDayOfWeek]);

  const renderDietTab = () => (
    <div className="space-y-6 p-1">
      {selectedDay.hasDiet ? (
        <>
          {/* Header de la dieta */}
          <div className="text-center space-y-4">
            <div className="relative inline-flex">
              <div className="w-20 h-20 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg">
                <Apple className="w-10 h-10 text-white drop-shadow-lg" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-orange-400 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
                <ChefHat className="w-4 h-4 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {selectedDay.dietData?.dieta?.nombre || 'Plan Nutricional'}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Plan para {format(selectedDay.date, "EEEE, d 'de' MMMM", { locale: es })}
              </p>
            </div>
          </div>

          {/* Información nutricional del día */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                  <Flame className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-medium text-green-600 uppercase tracking-wide">Calorías</p>
                  <p className="font-bold text-green-900 text-lg">
                    {selectedDay.dietData?.dieta?.caloriasObjetivo || selectedDay.dietData?.dieta?.objetivoCaloriasdiarias || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Utensils className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Comidas</p>
                  <p className="font-bold text-blue-900 text-lg">{dayMeals.length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Lista de comidas del día */}
          {dayMeals.length > 0 ? (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <Utensils className="w-5 h-5 text-emerald-600" />
                Comidas Programadas
              </h4>

              <div className="space-y-3">
                {dayMeals.map((comida: any, index: number) => (
                  <Card key={index} className="border-l-4 border-l-emerald-500">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
                          <ChefHat className="w-6 h-6 text-emerald-600" />
                        </div>
                        <div className="flex-1">
                          <h5 className="font-bold text-gray-900 mb-2">
                            {comida.tipoComida || comida.nombre || `Comida ${index + 1}`}
                          </h5>

                          {comida.descripcion && (
                            <p className="text-sm text-gray-600 mb-3 leading-relaxed">
                              {comida.descripcion}
                            </p>
                          )}

                          {/* Información nutricional */}
                          <div className="grid grid-cols-2 gap-3 mb-3">
                            {comida.calorias && (
                              <div className="flex items-center gap-2">
                                <Flame className="w-4 h-4 text-orange-500" />
                                <span className="text-sm font-medium">{comida.calorias} cal</span>
                              </div>
                            )}
                            {comida.proteinas && (
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                                <span className="text-sm font-medium">{comida.proteinas}g proteína</span>
                              </div>
                            )}
                            {comida.carbohidratos && (
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                                <span className="text-sm font-medium">{comida.carbohidratos}g carbos</span>
                              </div>
                            )}
                            {comida.grasas && (
                              <div className="flex items-center gap-2">
                                <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                                <span className="text-sm font-medium">{comida.grasas}g grasas</span>
                              </div>
                            )}
                          </div>

                          {/* Ingredientes o alimentos */}
                          {comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0 && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs font-medium text-gray-700 mb-2">Alimentos:</p>
                              <div className="space-y-1">
                                {comida.alimentos.map((alimento: any, idx: number) => (
                                  <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                                    <span>{alimento.nombre || alimento}</span>
                                    {alimento.cantidad && (
                                      <span className="text-gray-500">({alimento.cantidad})</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Hora recomendada */}
                          {comida.hora && (
                            <div className="mt-3 flex items-center gap-2 text-sm text-emerald-600">
                              <Clock className="w-4 h-4" />
                              <span className="font-medium">Hora recomendada: {comida.hora}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <ChefHat className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h4 className="font-semibold text-gray-600 mb-2">No hay comidas programadas</h4>
              <p className="text-sm text-gray-500">
                No se encontraron comidas específicas para este día
              </p>
            </div>
          )}

          {/* Información adicional de la dieta */}
          {selectedDay.dietData?.dieta && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
              <h4 className="font-bold text-green-900 mb-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                  <Info className="w-4 h-4 text-white" />
                </div>
                Información del Plan
              </h4>
              <div className="space-y-3">
                {selectedDay.dietData.dieta.descripcion && (
                  <div>
                    <span className="text-sm font-medium text-green-800">Descripción:</span>
                    <p className="text-sm text-green-700 mt-1">{selectedDay.dietData.dieta.descripcion}</p>
                  </div>
                )}
                {selectedDay.dietData.dieta.tipo && (
                  <div>
                    <span className="text-sm font-medium text-green-800">Tipo de dieta:</span>
                    <Badge className="ml-2 capitalize bg-green-600">{formatObjective(selectedDay.dietData.dieta.tipo)}</Badge>
                  </div>
                )}
                <div>
                  <span className="text-sm font-medium text-green-800">Período del plan:</span>
                  <p className="text-sm text-green-700 mt-1">
                    {format(new Date(selectedDay.dietData.fechaInicio), "d MMM", { locale: es })} - {format(new Date(selectedDay.dietData.fechaFin), "d MMM yyyy", { locale: es })}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Apple className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-600 mb-2">Sin plan nutricional</h3>
          <p className="text-gray-500 text-sm max-w-sm mx-auto leading-relaxed">
            No tienes un plan nutricional asignado para este día
          </p>
        </div>
      )}
    </div>
  );

  const renderRoutineTab = () => (
    <div className="space-y-6 p-1">
      {selectedDay.hasRoutine ? (
        <>
          {/* Header de la rutina */}
          <div className="text-center space-y-4">
            <div className="relative inline-flex">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-500 rounded-full flex items-center justify-center shadow-lg">
                <Dumbbell className="w-10 h-10 text-white drop-shadow-lg" />
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-orange-400 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
                <Activity className="w-4 h-4 text-white" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {selectedDay.routineData?.nombre || 'Rutina de Entrenamiento'}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Entrenamiento para {format(selectedDay.date, "EEEE, d 'de' MMMM", { locale: es })}
              </p>
            </div>
          </div>

          {/* Información de la rutina del día */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl p-4 border border-purple-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Dumbbell className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">Ejercicios</p>
                  <p className="font-bold text-purple-900 text-lg">{dayExercises.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-200">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                  <Timer className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">Duración</p>
                  <p className="font-bold text-blue-900 text-lg">
                    {selectedDay.routineData?.tiempoEstimado || 45} min
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Lista de ejercicios del día */}
          {dayExercises.length > 0 ? (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-900 text-lg flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-purple-600" />
                Ejercicios Programados
              </h4>

              <div className="space-y-4">
                {dayExercises.map((ejercicioRutina: any, index: number) => {
                  const ejercicio = ejercicioRutina.ejercicio;
                  const exerciseId = `exercise-${ejercicio?.id || index}`;

                  return (
                    <Card key={index} className="border-l-4 border-l-purple-500">
                      <CardContent className="p-4">
                        <div className="space-y-4">
                          {/* Header del ejercicio */}
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                              <span className="font-bold text-purple-600">{index + 1}</span>
                            </div>
                            <div className="flex-1">
                              <h5 className="font-bold text-gray-900 text-lg mb-2">
                                {ejercicio?.nombre || 'Ejercicio sin nombre'}
                              </h5>

                              {ejercicio?.descripcion && (
                                <p className="text-sm text-gray-600 mb-3 leading-relaxed">
                                  {ejercicio.descripcion}
                                </p>
                              )}

                              {/* Parámetros del ejercicio */}
                              <div className="grid grid-cols-3 gap-3 mb-4">
                                <div className="bg-blue-50 rounded-lg p-3 text-center">
                                  <div className="font-bold text-blue-600 text-lg">
                                    {ejercicioRutina.series || 3}
                                  </div>
                                  <div className="text-xs text-blue-500 font-medium">Series</div>
                                </div>
                                <div className="bg-green-50 rounded-lg p-3 text-center">
                                  <div className="font-bold text-green-600 text-lg">
                                    {ejercicioRutina.repeticiones || 12}
                                  </div>
                                  <div className="text-xs text-green-500 font-medium">Reps</div>
                                </div>
                                {ejercicioRutina.peso && (
                                  <div className="bg-orange-50 rounded-lg p-3 text-center">
                                    <div className="font-bold text-orange-600 text-lg">
                                      {ejercicioRutina.peso}kg
                                    </div>
                                    <div className="text-xs text-orange-500 font-medium">Peso</div>
                                  </div>
                                )}
                                {ejercicioRutina.duracion && (
                                  <div className="bg-purple-50 rounded-lg p-3 text-center">
                                    <div className="font-bold text-purple-600 text-lg">
                                      {ejercicioRutina.duracion}s
                                    </div>
                                    <div className="text-xs text-purple-500 font-medium">Duración</div>
                                  </div>
                                )}
                              </div>

                              {/* Badges informativos */}
                              <div className="flex flex-wrap gap-2 mb-4">
                                {ejercicio?.categoria && (
                                  <Badge variant="outline" className="text-xs capitalize">
                                    {ejercicio.categoria}
                                  </Badge>
                                )}
                                {ejercicio?.nivelDificultad && (
                                  <Badge variant="secondary" className="text-xs capitalize">
                                    {ejercicio.nivelDificultad}
                                  </Badge>
                                )}
                                {ejercicio?.tipoEjercicio && (
                                  <Badge className="text-xs capitalize bg-purple-600">
                                    {ejercicio.tipoEjercicio}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Multimedia del ejercicio */}
                          {(ejercicio?.videoUrl || ejercicio?.imagenUrl) && (
                            <div className="bg-gray-50 rounded-xl p-4">
                              <h6 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                                {ejercicio.videoUrl ? (
                                  <VideoIcon className="w-4 h-4 text-purple-600" />
                                ) : (
                                  <ImageIcon className="w-4 h-4 text-purple-600" />
                                )}
                                Demostración
                              </h6>

                              {ejercicio.videoUrl ? (
                                <div className="relative bg-black rounded-lg overflow-hidden">
                                  <video
                                    ref={(el) => { videoRefs.current[exerciseId] = el; }}
                                    src={ejercicio.videoUrl}
                                    className="w-full h-48 object-cover"
                                    onEnded={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: false }))}
                                    onPlay={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: true }))}
                                    onPause={() => setPlayingVideos(prev => ({ ...prev, [exerciseId]: false }))}
                                  />
                                  <button
                                    onClick={() => toggleVideoPlay(exerciseId)}
                                    className="absolute inset-0 bg-black/20 hover:bg-black/30 text-white transition-all duration-300 flex items-center justify-center"
                                  >
                                    <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                                      {playingVideos[exerciseId] ? (
                                        <Pause className="w-8 h-8" />
                                      ) : (
                                        <Play className="w-8 h-8 ml-1" />
                                      )}
                                    </div>
                                  </button>
                                </div>
                              ) : ejercicio.imagenUrl && (
                                <div className="relative rounded-lg overflow-hidden">
                                  <img
                                    src={ejercicio.imagenUrl}
                                    alt={ejercicio.nombre}
                                    className="w-full h-48 object-cover"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Instrucciones del ejercicio */}
                          {ejercicio?.instrucciones && (
                            <div className="bg-purple-50 rounded-xl p-4">
                              <h6 className="font-semibold text-purple-800 mb-3 flex items-center gap-2">
                                <BookOpen className="w-4 h-4" />
                                Técnica de Ejecución
                              </h6>
                              <div className="text-sm text-purple-700 leading-relaxed whitespace-pre-line">
                                {ejercicio.instrucciones}
                              </div>
                            </div>
                          )}

                          {/* Notas adicionales */}
                          {ejercicioRutina.notas && (
                            <div className="bg-yellow-50 rounded-lg p-3">
                              <p className="text-sm font-medium text-yellow-800 mb-1">Notas del entrenador:</p>
                              <p className="text-sm text-yellow-700">{ejercicioRutina.notas}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Dumbbell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h4 className="font-semibold text-gray-600 mb-2">No hay ejercicios programados</h4>
              <p className="text-sm text-gray-500">
                No se encontraron ejercicios específicos para este día
              </p>
            </div>
          )}

          {/* Información adicional de la rutina */}
          {selectedDay.routineData && (
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-200">
              <h4 className="font-bold text-purple-900 mb-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                  <Info className="w-4 h-4 text-white" />
                </div>
                Información de la Rutina
              </h4>
              <div className="space-y-3">
                {selectedDay.routineData.descripcion && (
                  <div>
                    <span className="text-sm font-medium text-purple-800">Descripción:</span>
                    <p className="text-sm text-purple-700 mt-1">{selectedDay.routineData.descripcion}</p>
                  </div>
                )}
                {selectedDay.routineData.objetivo && (
                  <div>
                    <span className="text-sm font-medium text-purple-800">Objetivo:</span>
                    <Badge className="ml-2 capitalize bg-purple-600">{formatObjective(selectedDay.routineData.objetivo)}</Badge>
                  </div>
                )}
                <div>
                  <span className="text-sm font-medium text-purple-800">Período de la rutina:</span>
                  <p className="text-sm text-purple-700 mt-1">
                    {format(new Date(selectedDay.routineData.rutina_asignada.fechaInicio), "d MMM", { locale: es })} - {format(new Date(selectedDay.routineData.rutina_asignada.fechaFin), "d MMM yyyy", { locale: es })}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Dumbbell className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-600 mb-2">Sin rutina asignada</h3>
          <p className="text-gray-500 text-sm max-w-sm mx-auto leading-relaxed">
            No tienes una rutina de entrenamiento asignada para este día
          </p>
        </div>
      )}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-screen h-screen max-w-none max-h-none m-0 p-0 rounded-none border-0 bg-white overflow-hidden flex flex-col">
        {/* Header profesional */}
        <DialogHeader className="flex-shrink-0 bg-gradient-to-br from-slate-800 via-gray-800 to-slate-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-white/10 to-transparent rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-blue-300/20 to-transparent rounded-full blur-2xl"></div>

          <div className="relative z-10 px-4 py-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => onOpenChange(false)}
                  className="w-10 h-10 bg-white/15 hover:bg-white/25 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 backdrop-blur-sm"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
                <div className="flex-1 min-w-0">
                  <DialogTitle className="text-xl font-bold text-white truncate">
                    {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
                  </DialogTitle>
                  <p className="text-white/80 text-sm mt-1 truncate">
                    Plan completo del día
                  </p>
                </div>
              </div>
            </div>

            {/* Indicadores de disponibilidad */}
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                selectedDay.hasDiet 
                  ? 'bg-green-500/20 border border-green-400/30' 
                  : 'bg-gray-500/20 border border-gray-400/30'
              }`}>
                <Apple className="w-4 h-4 text-white" />
                <span className="text-sm font-medium text-white">
                  {selectedDay.hasDiet ? 'Dieta disponible' : 'Sin dieta'}
                </span>
              </div>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                selectedDay.hasRoutine 
                  ? 'bg-purple-500/20 border border-purple-400/30' 
                  : 'bg-gray-500/20 border border-gray-400/30'
              }`}>
                <Dumbbell className="w-4 h-4 text-white" />
                <span className="text-sm font-medium text-white">
                  {selectedDay.hasRoutine ? 'Rutina disponible' : 'Sin rutina'}
                </span>
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              {/* Tab Navigation */}
              <TabsList className="grid grid-cols-2 gap-2 p-1 h-auto bg-white/90 backdrop-blur-sm rounded-xl mb-6 shadow-lg border border-white/50">
                <TabsTrigger
                  value="diet"
                  className={`relative min-h-[60px] rounded-lg transition-all duration-300 shadow-sm border-0 ${
                    activeTab === "diet"
                      ? "bg-gradient-to-br from-green-500 to-emerald-500 text-white shadow-lg scale-105"
                      : "bg-white hover:bg-gray-50 text-gray-700 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1.5 p-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center shadow-md ${
                      activeTab === "diet" ? 'bg-white/20' : 'bg-gradient-to-br from-green-500 to-emerald-500'
                    }`}>
                      <Apple className={`w-3.5 h-3.5 ${
                        activeTab === "diet" ? 'text-white' : 'text-white'
                      }`} />
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-bold leading-tight">
                        Plan Nutricional
                      </div>
                      <div className="text-xs opacity-75">
                        {selectedDay.hasDiet ? dayMeals.length + ' comidas' : 'No disponible'}
                      </div>
                    </div>
                  </div>
                </TabsTrigger>

                <TabsTrigger
                  value="routine"
                  className={`relative min-h-[60px] rounded-lg transition-all duration-300 shadow-sm border-0 ${
                    activeTab === "routine"
                      ? "bg-gradient-to-br from-purple-500 to-blue-500 text-white shadow-lg scale-105"
                      : "bg-white hover:bg-gray-50 text-gray-700 shadow-sm hover:shadow-md"
                  }`}
                >
                  <div className="flex flex-col items-center gap-1.5 p-2">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center shadow-md ${
                      activeTab === "routine" ? 'bg-white/20' : 'bg-gradient-to-br from-purple-500 to-blue-500'
                    }`}>
                      <Dumbbell className={`w-3.5 h-3.5 ${
                        activeTab === "routine" ? 'text-white' : 'text-white'
                      }`} />
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-bold leading-tight">
                        Rutina de Ejercicio
                      </div>
                      <div className="text-xs opacity-75">
                        {selectedDay.hasRoutine ? dayExercises.length + ' ejercicios' : 'No disponible'}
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