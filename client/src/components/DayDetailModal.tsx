import { useState, useRef, useEffect } from "react";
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
  Heart,
  Expand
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
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenMedia, setFullscreenMedia] = useState<{type: 'image' | 'video', url: string, title: string} | null>(null);
  const fullscreenVideoRef = useRef<HTMLVideoElement>(null);

  // Real-time clock update
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Fullscreen handlers
  const openFullscreen = (type: 'image' | 'video', url: string, title: string) => {
    setFullscreenMedia({ type, url, title });
    setIsFullscreen(true);
  };

  const closeFullscreen = () => {
    setIsFullscreen(false);
    setFullscreenMedia(null);
    if (fullscreenVideoRef.current) {
      fullscreenVideoRef.current.pause();
    }
  };

  // Handle escape key to close fullscreen
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isFullscreen) {
        closeFullscreen();
      }
    };

    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, [isFullscreen]);

  // Get contextual meal message based on current time
  const getMealTimeMessage = () => {
    const hour = currentTime.getHours();
    
    if (hour >= 6 && hour < 10) {
      return {
        message: "Es hora del desayuno",
        emoji: "🌅",
        color: "from-orange-500 to-yellow-500",
        bgColor: "bg-orange-50",
        textColor: "text-orange-700"
      };
    } else if (hour >= 10 && hour < 12) {
      return {
        message: "Hora de hidratarte",
        emoji: "💧",
        color: "from-blue-500 to-cyan-500",
        bgColor: "bg-blue-50",
        textColor: "text-blue-700"
      };
    } else if (hour >= 12 && hour < 15) {
      return {
        message: "Es hora del almuerzo",
        emoji: "🍽️",
        color: "from-emerald-500 to-green-500",
        bgColor: "bg-emerald-50",
        textColor: "text-emerald-700"
      };
    } else if (hour >= 15 && hour < 18) {
      return {
        message: "Hora de la merienda",
        emoji: "🥨",
        color: "from-purple-500 to-pink-500",
        bgColor: "bg-purple-50",
        textColor: "text-purple-700"
      };
    } else if (hour >= 18 && hour < 22) {
      return {
        message: "Es hora de cenar",
        emoji: "🌙",
        color: "from-indigo-500 to-purple-500",
        bgColor: "bg-indigo-50",
        textColor: "text-indigo-700"
      };
    } else {
      return {
        message: "Hora de descansar",
        emoji: "😴",
        color: "from-slate-500 to-gray-500",
        bgColor: "bg-slate-50",
        textColor: "text-slate-700"
      };
    }
  };

  // Get workout timing message based on current time
  const getWorkoutTimeMessage = () => {
    const hour = currentTime.getHours();
    
    if (hour >= 6 && hour < 9) {
      return {
        message: "Momento perfecto para entrenar",
        emoji: "💪",
        color: "from-orange-500 to-red-500",
        bgColor: "bg-orange-50",
        textColor: "text-orange-700"
      };
    } else if (hour >= 9 && hour < 12) {
      return {
        message: "Sesión de entrenamiento matutina",
        emoji: "🏃",
        color: "from-blue-500 to-cyan-500",
        bgColor: "bg-blue-50",
        textColor: "text-blue-700"
      };
    } else if (hour >= 15 && hour < 18) {
      return {
        message: "Hora ideal para entrenar",
        emoji: "🏋️",
        color: "from-purple-500 to-pink-500",
        bgColor: "bg-purple-50",
        textColor: "text-purple-700"
      };
    } else if (hour >= 18 && hour < 21) {
      return {
        message: "Entrenamiento vespertino",
        emoji: "⚡",
        color: "from-indigo-500 to-purple-500",
        bgColor: "bg-indigo-50",
        textColor: "text-indigo-700"
      };
    } else {
      return {
        message: "Tiempo de recuperación",
        emoji: "🧘",
        color: "from-slate-500 to-gray-500",
        bgColor: "bg-slate-50",
        textColor: "text-slate-700"
      };
    }
  };

  // Get meal timing status based on current time and meal type
  const getMealTimingStatus = (mealType: string) => {
    const hour = currentTime.getHours();
    
    const mealTimes = {
      'Desayuno': { start: 6, end: 10, peak: 8 },
      'Almuerzo': { start: 12, end: 15, peak: 13 },
      'Merienda': { start: 15, end: 18, peak: 16 },
      'Cena': { start: 18, end: 22, peak: 20 }
    };

    const timing = mealTimes[mealType as keyof typeof mealTimes];
    if (!timing) return { status: 'normal', badge: '', color: 'bg-gray-100', textColor: 'text-gray-600' };

    if (hour >= timing.start && hour < timing.end) {
      // During meal time
      if (hour === timing.peak || hour === timing.peak - 1 || hour === timing.peak + 1) {
        return { 
          status: 'optimal', 
          badge: 'Momento ideal', 
          color: 'bg-emerald-100', 
          textColor: 'text-emerald-700' 
        };
      } else {
        return { 
          status: 'active', 
          badge: 'En curso', 
          color: 'bg-blue-100', 
          textColor: 'text-blue-700' 
        };
      }
    } else if (hour < timing.start) {
      // Before meal time
      const hoursUntil = timing.start - hour;
      if (hoursUntil <= 2) {
        return { 
          status: 'upcoming', 
          badge: 'Próxima comida', 
          color: 'bg-yellow-100', 
          textColor: 'text-yellow-700' 
        };
      } else {
        return { 
          status: 'early', 
          badge: 'Muy temprano', 
          color: 'bg-gray-100', 
          textColor: 'text-gray-600' 
        };
      }
    } else {
      // After meal time
      const hoursAfter = hour - timing.end;
      if (hoursAfter <= 1) {
        return { 
          status: 'late', 
          badge: 'Última oportunidad', 
          color: 'bg-orange-100', 
          textColor: 'text-orange-700' 
        };
      } else {
        return { 
          status: 'missed', 
          badge: 'Fuera de tiempo', 
          color: 'bg-red-100', 
          textColor: 'text-red-700' 
        };
      }
    }
  };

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
    if (!selectedDay.routineData?.rutinas?.ejercicios) {
      console.log('No routine data or exercises found:', selectedDay.routineData);
      return [];
    }
    
    // Get weekday number (1=Monday, 2=Tuesday, ..., 7=Sunday)
    const dayOfWeek = getDayOfWeek(selectedDay.date);
    
    // Filter exercises that match this weekday
    const exercises = selectedDay.routineData.rutinas.ejercicios.filter((ejercicio: any) => ejercicio.dia === dayOfWeek);
    console.log('Weekday:', dayOfWeek, 'Exercises for day:', exercises);
    return exercises;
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
          {/* Premium Gradient Header with Status Badges */}
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-700 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-bold mb-4 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges for No Assignments */}
              {(!selectedDay.hasDiet || !selectedDay.hasRoutine) && (
                <div className="flex justify-center gap-3 mb-4">
                  {!selectedDay.hasRoutine && (
                    <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                      <Dumbbell className="w-4 h-4 text-slate-300" />
                      <span className="text-sm font-medium text-slate-200">Sin Rutina</span>
                      <span className="text-xs text-slate-400">no asignada</span>
                    </div>
                  )}
                  {!selectedDay.hasDiet && (
                    <div className="bg-slate-800/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                      <Apple className="w-4 h-4 text-slate-300" />
                      <span className="text-sm font-medium text-slate-200">Sin Dieta</span>
                      <span className="text-xs text-slate-400">no asignada</span>
                    </div>
                  )}
                </div>
              )}
              
              {/* Enhanced Plan Title - Show only when diet exists */}
              {selectedDay.hasDiet && (
                <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4">
                  <div className="flex items-center justify-center gap-3 mb-2">
                    <Crown className="w-6 h-6 text-yellow-400" />
                    <span className="text-xl font-bold text-white">
                      {selectedDay.dietData?.dieta?.nombre || 'Plan Nutricional Balanceado'}
                    </span>
                  </div>
                  <p className="text-emerald-100 text-sm">
                    Alimentación personalizada con ingredientes premium
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Professional Real-Time Clock Header with Meal Context */}
          {(() => {
            const mealTime = getMealTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${mealTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{mealTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {mealTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${mealTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${mealTime.textColor}`}>
                      AHORA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Professional Status Badges with Enhanced Animations */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50">
            {/* Enhanced Diet Status Card with Professional Animations */}
            <div className={`group relative overflow-hidden rounded-2xl p-5 text-white shadow-xl transform transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:-translate-y-1 ${
              selectedDay.hasDiet 
                ? 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700' 
                : 'bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700'
            }`}>
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent group-hover:from-white/30 transition-all duration-500"></div>
              <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Floating Elements Animation */}
              <div className="absolute top-2 right-2 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
              <div className="absolute bottom-3 left-3 w-1 h-1 bg-white/40 rounded-full animate-bounce"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-all duration-500 group-hover:rotate-12 group-hover:scale-110">
                    <Apple className="w-7 h-7 text-white drop-shadow-sm" />
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-sm font-bold mb-1 tracking-wide">Plan</h3>
                  <h3 className="text-sm font-bold mb-2 tracking-wide">Nutricional</h3>
                  <p className={`text-xs font-semibold ${selectedDay.hasDiet ? 'text-emerald-100' : 'text-slate-200'} transition-colors duration-300`}>
                    {selectedDay.hasDiet ? `${mealsForDay.length} comidas` : 'no asignada'}
                  </p>
                </div>
              </div>
            </div>

            {/* Enhanced Routine Status Card with Professional Animations */}
            <div className={`group relative overflow-hidden rounded-2xl p-5 text-white shadow-xl transform transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:-translate-y-1 ${
              selectedDay.hasRoutine 
                ? 'bg-gradient-to-br from-purple-500 via-purple-600 to-purple-700' 
                : 'bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700'
            }`}>
              <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent group-hover:from-white/30 transition-all duration-500"></div>
              <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Floating Elements Animation */}
              <div className="absolute top-2 right-2 w-2 h-2 bg-white/30 rounded-full animate-pulse"></div>
              <div className="absolute bottom-3 left-3 w-1 h-1 bg-white/40 rounded-full animate-bounce"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-all duration-500 group-hover:rotate-12 group-hover:scale-110">
                    <Dumbbell className={`w-7 h-7 text-white drop-shadow-sm ${!selectedDay.hasRoutine ? 'opacity-60' : ''}`} />
                  </div>
                </div>
                <div className="text-center">
                  <h3 className="text-sm font-bold mb-1 tracking-wide">
                    {selectedDay.hasRoutine ? 'Con Rutina' : 'Sin Rutina'}
                  </h3>
                  <p className={`text-xs font-semibold ${selectedDay.hasRoutine ? 'text-purple-100' : 'text-slate-200'} transition-colors duration-300`}>
                    {selectedDay.hasRoutine ? 'disponible' : 'no asignada'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Nutrition Statistics */}
          <div className="px-4 pb-4 bg-gray-50">
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
              <div className="text-center mb-6">
                <div className="relative inline-flex items-center justify-center w-24 h-24 mb-4">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full shadow-lg"></div>
                  <div className="relative w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-inner">
                    <Apple className="w-10 h-10 text-emerald-600" />
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center shadow-sm">
                      <span className="text-white text-xs font-bold">!</span>
                    </div>
                  </div>
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-2">Plan Nutricional</h3>
                <p className="text-sm text-gray-600 mb-4">
                  {selectedDay.dietData?.dieta?.descripcion || 'Alimentación balanceada y personalizada'}
                </p>
              </div>
              
              {/* Enhanced Calorie Progress */}
              <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 rounded-2xl p-6 mb-6 shadow-sm">
                <div className="text-center">
                  <div className="text-4xl font-bold text-emerald-700 mb-2">
                    {mealsForDay.reduce((total: number, meal: any) => total + (meal.calorias || 0), 0)}/{selectedDay.dietData?.dieta?.caloriasObjetivo || selectedDay.dietData?.dieta?.objetivoCaloriasdiarias || 0}
                  </div>
                  <div className="text-sm font-semibold text-emerald-600 uppercase tracking-wide">calorías objetivo diarias</div>
                  <div className="mt-2 text-xs text-emerald-600">
                    {((mealsForDay.reduce((total: number, meal: any) => total + (meal.calorias || 0), 0) / (selectedDay.dietData?.dieta?.caloriasObjetivo || selectedDay.dietData?.dieta?.objetivoCaloriasdiarias || 1)) * 100).toFixed(1)}% completado
                  </div>
                </div>
              </div>

              {/* Enhanced Daily Summary Statistics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-4 text-center">
                  <div className="text-2xl font-bold text-blue-700 mb-1">{mealsForDay.length}</div>
                  <div className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Comidas</div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl p-4 text-center">
                  <div className="text-2xl font-bold text-purple-700 mb-1">
                    {mealsForDay.reduce((total: number, meal: any) => total + (meal.calorias || 0), 0)}
                  </div>
                  <div className="text-xs font-semibold text-purple-600 uppercase tracking-wide">Cal. Totales</div>
                </div>
              </div>
            </div>
          </div>

          {/* Professional Meals Section */}
          {mealsForDay.length > 0 && (
            <div className="bg-white">
              {mealsForDay.map((comida: any, index: number) => {
                const getMealInfo = (nombre: string, horario: string, index: number) => {
                  const nombreLower = nombre?.toLowerCase() || '';
                  const horarioLower = horario?.toLowerCase() || '';
                  
                  // Detectar por nombre primero
                  if (nombreLower.includes('desayuno')) return { emoji: '🍳', type: 'Desayuno', color: 'bg-orange-100', textColor: 'text-orange-600' };
                  if (nombreLower.includes('almuerzo') || nombreLower.includes('comida')) return { emoji: '🍽️', type: 'Almuerzo', color: 'bg-blue-100', textColor: 'text-blue-600' };
                  if (nombreLower.includes('cena')) return { emoji: '🌙', type: 'Cena', color: 'bg-purple-100', textColor: 'text-purple-600' };
                  if (nombreLower.includes('snack') || nombreLower.includes('merienda') || nombreLower.includes('colación')) return { emoji: '🥨', type: 'Merienda', color: 'bg-green-100', textColor: 'text-green-600' };
                  
                  // Detectar por horario como respaldo
                  if (horarioLower.includes('desayuno') || horarioLower.includes('7:') || horarioLower.includes('8:') || horarioLower.includes('9:')) return { emoji: '🍳', type: 'Desayuno', color: 'bg-orange-100', textColor: 'text-orange-600' };
                  if (horarioLower.includes('almuerzo') || horarioLower.includes('comida') || horarioLower.includes('12:') || horarioLower.includes('13:') || horarioLower.includes('14:')) return { emoji: '🍽️', type: 'Almuerzo', color: 'bg-blue-100', textColor: 'text-blue-600' };
                  if (horarioLower.includes('cena') || horarioLower.includes('19:') || horarioLower.includes('20:') || horarioLower.includes('21:')) return { emoji: '🌙', type: 'Cena', color: 'bg-purple-100', textColor: 'text-purple-600' };
                  
                  // Detectar por posición como último recurso - orden correcto: Desayuno, Almuerzo, Merienda, Cena
                  if (index === 0) return { emoji: '🍳', type: 'Desayuno', color: 'bg-orange-100', textColor: 'text-orange-600' };
                  if (index === 1) return { emoji: '🍽️', type: 'Almuerzo', color: 'bg-blue-100', textColor: 'text-blue-600' };
                  if (index === 2) return { emoji: '🥨', type: 'Merienda', color: 'bg-green-100', textColor: 'text-green-600' };
                  if (index === 3) return { emoji: '🌙', type: 'Cena', color: 'bg-purple-100', textColor: 'text-purple-600' };
                  if (index >= 4) return { emoji: '🍎', type: 'Snack', color: 'bg-yellow-100', textColor: 'text-yellow-600' };
                  
                  return { emoji: '🍽️', type: 'Comida', color: 'bg-gray-100', textColor: 'text-gray-600' };
                };

                const mealInfo = getMealInfo(comida.nombre || '', comida.horario || '', index);
                const timingStatus = getMealTimingStatus(mealInfo.type);

                return (
                  <div key={index} className="border-b border-gray-100 last:border-b-0">
                    {/* Meal Header */}
                    <div className="px-4 py-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-12 h-12 ${mealInfo.color} rounded-2xl flex items-center justify-center`}>
                          <span className="text-2xl">{mealInfo.emoji}</span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <h3 className="text-lg font-semibold text-gray-900">{mealInfo.type}</h3>
                            {timingStatus.badge && (
                              <div className={`${timingStatus.color} rounded-full px-3 py-1 border`}>
                                <span className={`text-xs font-semibold ${timingStatus.textColor}`}>
                                  {timingStatus.badge}
                                </span>
                              </div>
                            )}
                          </div>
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

                      {/* Enhanced Ingredients Section */}
                      {((comida.ingredientes && Array.isArray(comida.ingredientes) && comida.ingredientes.length > 0) || 
                        (comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0) || 
                        (comida.ingredientes && typeof comida.ingredientes === 'string' && comida.ingredientes.trim() !== '')) && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Utensils className="w-4 h-4 text-emerald-600" />
                            <h4 className="font-semibold text-gray-900 text-sm">Ingredientes principales</h4>
                          </div>
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                            {comida.ingredientes && Array.isArray(comida.ingredientes) && comida.ingredientes.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {comida.ingredientes.map((ingrediente: string, idx: number) => (
                                  <span key={idx} className="bg-white px-3 py-1.5 rounded-full text-sm text-emerald-700 border border-emerald-200 font-medium">
                                    {ingrediente}
                                  </span>
                                ))}
                              </div>
                            ) : comida.alimentos && Array.isArray(comida.alimentos) && comida.alimentos.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {comida.alimentos.map((alimento: string, idx: number) => (
                                  <span key={idx} className="bg-white px-3 py-1.5 rounded-full text-sm text-emerald-700 border border-emerald-200 font-medium">
                                    {alimento}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-emerald-800 text-sm leading-relaxed">{comida.ingredientes}</p>
                            )}
                          </div>
                        </div>
                      )}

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

                      {/* Additional Notes */}
                      {comida.notas && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Info className="w-4 h-4 text-blue-600" />
                            <h4 className="font-semibold text-gray-900 text-sm">Notas adicionales</h4>
                          </div>
                          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                            <p className="text-blue-800 text-sm leading-relaxed whitespace-pre-line">
                              {comida.notas}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Enhanced Plan Notes - Fixed Mobile Scrolling */}
          {selectedDay.dietData?.dieta?.notasAdicionales && (
            <div className="bg-white border-t border-gray-100 pb-8">
              <div className="px-4 py-6">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  <h4 className="font-bold text-gray-900 text-base">Notas del Plan</h4>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-4 shadow-sm">
                  <p className="text-blue-900 text-sm leading-relaxed whitespace-pre-line font-medium">
                    {selectedDay.dietData.dieta.notasAdicionales}
                  </p>
                </div>
                {/* Extra padding for mobile scrolling */}
                <div className="h-6"></div>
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
        /* No Diet Assigned - Professional State */
        <div className="space-y-0 p-0">
          {/* Professional Dark Header with Status Badges */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-bold mb-4 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges for No Assignments */}
              <div className="flex justify-center gap-3 mb-4">
                <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-slate-300" />
                  <span className="text-sm font-medium text-slate-200">Sin Rutina</span>
                  <span className="text-xs text-slate-400">no asignada</span>
                </div>
                <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                  <Apple className="w-4 h-4 text-slate-300" />
                  <span className="text-sm font-medium text-slate-200">Sin Dieta</span>
                  <span className="text-xs text-slate-400">no asignada</span>
                </div>
              </div>
            </div>
          </div>

          {/* Professional Real-Time Clock Header with Meal Context */}
          {(() => {
            const mealTime = getMealTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${mealTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{mealTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {mealTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${mealTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${mealTime.textColor}`}>
                      AHORA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Enhanced No Diet Message */}
          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Apple className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Sin plan nutricional</h3>
              <p className="text-gray-600 text-base mb-6 leading-relaxed">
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
    <div className="space-y-0 p-0">
      {selectedDay.hasRoutine && exercisesForDay.length > 0 ? (
        <>
          {/* Professional Dark Header */}
          <div className="relative overflow-hidden bg-slate-800 px-6 py-6 text-white">
            <div className="text-center">
              <h2 className="text-lg font-semibold mb-2 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Cards */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-emerald-500 bg-opacity-20 border border-emerald-500 border-opacity-30 rounded-2xl p-3">
                  <div className="flex items-center justify-center gap-2">
                    <Dumbbell className="w-4 h-4 text-emerald-300" />
                    <span className="text-sm font-medium text-emerald-300">Con Rutina</span>
                  </div>
                  <div className="text-xs text-emerald-200 mt-1">disponible</div>
                </div>
                <div className={`${selectedDay.hasDiet ? 'bg-purple-500 bg-opacity-20 border-purple-500' : 'bg-gray-500 bg-opacity-20 border-gray-500'} border border-opacity-30 rounded-2xl p-3`}>
                  <div className="flex items-center justify-center gap-2">
                    <Apple className="w-4 h-4 text-purple-300" />
                    <span className="text-sm font-medium text-purple-300">
                      {selectedDay.hasDiet ? 'Con Dieta' : 'Sin Dieta'}
                    </span>
                  </div>
                  <div className="text-xs text-purple-200 mt-1">
                    {selectedDay.hasDiet ? 'disponible' : 'no asignada'}
                  </div>
                </div>
              </div>

              {/* Routine Name */}
              <div className="flex items-center justify-center mb-4">
                <div className="w-6 h-6 mr-2">
                  <Crown className="w-6 h-6 text-yellow-400" />
                </div>
                <span className="text-lg font-medium text-white">
                  {selectedDay.routineData?.rutinas?.nombre || selectedDay.routineData?.nombre || 'Rutina de Entrenamiento'}
                </span>
              </div>
            </div>
          </div>

          {/* Professional Real-Time Clock Header with Workout Context */}
          {(() => {
            const workoutTime = getWorkoutTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${workoutTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{workoutTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {workoutTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${workoutTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${workoutTime.textColor}`}>
                      ENTRENA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Routine Content */}
          <div className="bg-gray-50 px-4 py-6">
            {/* Enhanced Summary Stats with Real-Time Progress */}
            <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100 mb-6">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-gray-900 mb-2">Resumen del entrenamiento</h3>
                <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                  <Clock className="w-4 h-4" />
                  <span>Estimado: {exercisesForDay.length * 8}-{exercisesForDay.length * 12} minutos</span>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border border-purple-200">
                  <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Dumbbell className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-2xl font-bold text-purple-600 mb-1">{exercisesForDay.length}</div>
                  <div className="text-xs font-semibold text-purple-700 uppercase tracking-wide">
                    {exercisesForDay.length === 1 ? 'Ejercicio' : 'Ejercicios'}
                  </div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl border border-emerald-200">
                  <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Repeat className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-2xl font-bold text-emerald-600 mb-1">
                    {exercisesForDay.reduce((total: number, ex: any) => total + (parseInt(ex.series) || 0), 0)}
                  </div>
                  <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Series Totales</div>
                </div>
                <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl border border-orange-200">
                  <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Flame className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-2xl font-bold text-orange-600 mb-1">
                    {exercisesForDay.reduce((total: number, ex: any) => total + (parseInt(ex.repeticiones) || 0), 0)}
                  </div>
                  <div className="text-xs font-semibold text-orange-700 uppercase tracking-wide">Repeticiones</div>
                </div>
              </div>


            </div>

            {/* Motivational Section */}
            <div className="bg-gradient-to-r from-indigo-500 via-purple-600 to-pink-500 rounded-3xl p-6 mb-6 text-white shadow-xl">
              <div className="text-center">
                <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                  <Star className="w-8 h-8 text-yellow-300" />
                </div>
                <h3 className="text-xl font-bold mb-2">¡Es tu momento de brillar!</h3>
                <p className="text-indigo-100 text-sm leading-relaxed">
                  Cada repetición te acerca más a tus objetivos. Mantén la concentración y da lo mejor de ti.
                </p>
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Heart className="w-4 h-4 text-pink-300" />
                  <span className="text-sm font-medium text-pink-100">Tu entrenador confía en ti</span>
                </div>
              </div>
            </div>

            {/* Exercise List */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                  <Dumbbell className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Ejercicios del día</h3>
              </div>
              
              {exercisesForDay.map((ejercicio: any, index: number) => (
                <div key={index} className="bg-white rounded-3xl p-6 shadow-lg border border-gray-100 group hover:shadow-xl transition-all duration-300">
                  {/* Exercise Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg">
                        <span className="text-white font-bold text-lg">{index + 1}</span>
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="text-sm font-bold text-gray-900 group-hover:text-purple-600 transition-colors uppercase">
                            {ejercicio.ejercicio?.nombre || ejercicio.nombre || 'Ejercicio sin nombre'}
                          </h4>
                          {(ejercicio.ejercicio?.categoria || ejercicio.categoria) && (
                            <Badge className="bg-purple-600 text-white text-xs font-bold uppercase px-1 py-0.5 text-xs h-4">
                              {(ejercicio.ejercicio?.categoria || ejercicio.categoria).toUpperCase()}
                            </Badge>
                          )}
                        </div>
                        
                        {(ejercicio.ejercicio?.descripcion || ejercicio.descripcion) && (
                          <p className="text-gray-600 text-sm leading-relaxed mb-3">
                            {ejercicio.ejercicio?.descripcion || ejercicio.descripcion}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  

                  {/* Media Section */}
                  {(ejercicio.ejercicio?.imagenUrl || ejercicio.imagen_url || ejercicio.ejercicio?.videoUrl || ejercicio.video_url) && (
                    <div className="mb-4 bg-gray-50 rounded-2xl p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                          {(ejercicio.ejercicio?.videoUrl || ejercicio.video_url) ? (
                            <VideoIcon className="w-3 h-3 text-white" />
                          ) : (
                            <ImageIcon className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <span className="text-sm font-semibold text-gray-700">Media</span>
                      </div>
                      
                      {(ejercicio.ejercicio?.videoUrl || ejercicio.video_url) ? (
                        <div 
                          className="relative overflow-hidden rounded-2xl bg-black shadow-lg cursor-pointer hover:scale-[1.02] transition-transform duration-300"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openFullscreen('video', ejercicio.ejercicio?.videoUrl || ejercicio.video_url, ejercicio.ejercicio?.nombre || ejercicio.nombre);
                          }}
                        >
                          <video
                            ref={(el) => {
                              if (el) {
                                videoRefs.current[`${ejercicio.ejercicioId || ejercicio.id}-${index}`] = el;
                                // Ensure continuous playback
                                el.addEventListener('ended', () => {
                                  el.currentTime = 0;
                                  el.play();
                                });
                              }
                            }}
                            className="w-full h-56 object-cover pointer-events-none"
                            autoPlay
                            loop
                            playsInline
                            preload="metadata"
                            disablePictureInPicture
                            controlsList="nodownload nofullscreen noremoteplayback"
                            onContextMenu={(e) => e.preventDefault()}
                          >
                            <source src={ejercicio.ejercicio?.videoUrl || ejercicio.video_url} type="video/mp4" />
                            Tu navegador no soporta videos.
                          </video>
                          
                          <div className="absolute top-2 left-2 z-10">
                            <Badge className="bg-gradient-to-r from-blue-600 to-blue-700 text-white text-xs font-semibold px-1 py-0.5 shadow-sm backdrop-blur-sm uppercase h-4">
                              <VideoIcon className="w-2 h-2 mr-0.5" />
                              Video demostrativo
                            </Badge>
                          </div>
                          
                          {/* Fullscreen indicator */}
                          <div className="absolute top-2 right-2 z-10">
                            <div className="w-6 h-6 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center transition-all duration-300">
                              <Expand className="w-3 h-3 text-white" />
                            </div>
                          </div>
                          
                          {/* Professional video overlay gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/10 pointer-events-none group-hover:from-black/40 group-hover:to-black/20 transition-all duration-300"></div>
                        </div>
                      ) : (ejercicio.ejercicio?.imagenUrl || ejercicio.imagen_url) ? (
                        <div 
                          className="relative overflow-hidden rounded-2xl shadow-lg group cursor-pointer hover:scale-[1.02] transition-transform duration-300"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openFullscreen('image', ejercicio.ejercicio?.imagenUrl || ejercicio.imagen_url, ejercicio.ejercicio?.nombre || ejercicio.nombre);
                          }}
                        >
                          <div className="aspect-video w-full">
                            <img
                              src={ejercicio.ejercicio?.imagenUrl || ejercicio.imagen_url}
                              alt={ejercicio.ejercicio?.nombre || ejercicio.nombre}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              loading="lazy"
                            />
                          </div>
                          
                          <div className="absolute top-2 left-2 z-10">
                            <Badge className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white text-xs font-semibold px-1 py-0.5 shadow-sm backdrop-blur-sm uppercase h-4">
                              <ImageIcon className="w-2 h-2 mr-0.5" />
                              Imagen de guía del ejercicio
                            </Badge>
                          </div>
                          
                          {/* Fullscreen indicator */}
                          <div className="absolute top-2 right-2 z-10">
                            <div className="w-6 h-6 bg-black/20 hover:bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center transition-all duration-300">
                              <Expand className="w-3 h-3 text-white" />
                            </div>
                          </div>
                          
                          {/* Professional image overlay gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-black/5 pointer-events-none group-hover:from-black/30 group-hover:to-black/10 transition-all duration-300"></div>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Exercise Configuration */}
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-4 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Target className="w-5 h-5 text-purple-600" />
                      <span className="text-sm font-bold text-gray-900 uppercase tracking-wide">Entrenamiento</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white rounded-xl p-3 text-center border border-purple-100">
                        <div className="text-2xl font-bold text-purple-600 mb-1">{ejercicio.series}</div>
                        <div className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Series</div>
                      </div>
                      <div className="bg-white rounded-xl p-3 text-center border border-emerald-100">
                        <div className="text-2xl font-bold text-emerald-600 mb-1">{ejercicio.repeticiones}</div>
                        <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Repeticiones</div>
                      </div>
                      {ejercicio.peso && (
                        <div className="bg-white rounded-xl p-3 text-center border border-blue-100">
                          <div className="text-2xl font-bold text-blue-600 mb-1">{ejercicio.peso}</div>
                          <div className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Peso</div>
                        </div>
                      )}
                      {ejercicio.descanso && (
                        <div className="bg-white rounded-xl p-3 text-center border border-orange-100">
                          <div className="text-2xl font-bold text-orange-600 mb-1">{ejercicio.descanso}s</div>
                          <div className="text-xs font-semibold text-orange-700 uppercase tracking-wide">Descanso</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Exercise Instructions - First with scrollable container */}
                  {(ejercicio.ejercicio?.instrucciones || ejercicio.instrucciones) && (
                    <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                          <BookOpen className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-sm font-bold text-blue-800 uppercase tracking-wide">Instrucciones Paso a Paso</span>
                      </div>
                      <div className="max-h-32 overflow-y-auto">
                        <p className="text-blue-700 text-sm leading-relaxed whitespace-pre-line">
                          {ejercicio.ejercicio?.instrucciones || ejercicio.instrucciones}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Trainer Notes - Second, below instructions with scrollable container */}
                  {ejercicio.notas && (
                    <div className="mb-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-6 h-6 bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg flex items-center justify-center">
                          <Info className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-sm font-bold text-amber-800 uppercase tracking-wide">Notas del Entrenador</span>
                      </div>
                      <div className="max-h-24 overflow-y-auto">
                        <p className="text-amber-700 text-sm leading-relaxed whitespace-pre-line">
                          {ejercicio.notas}
                        </p>
                      </div>
                    </div>
                  )}

                </div>
              ))}


            </div>
          </div>
        </>
      ) : (
        /* No Routine - Rest Day State */
        <div className="space-y-0 p-0">
          {/* Professional Dark Header with Status Badges */}
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 px-6 py-8 text-white">
            <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
            <div className="relative text-center">
              <h2 className="text-lg font-bold mb-4 text-white">
                {format(selectedDay.date, "EEEE, d 'de' MMMM, yyyy", { locale: es })}
              </h2>
              
              {/* Status Badges for No Assignments */}
              <div className="flex justify-center gap-3 mb-4">
                <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-slate-300" />
                  <span className="text-sm font-medium text-slate-200">Sin Rutina</span>
                  <span className="text-xs text-slate-400">no asignada</span>
                </div>
                {selectedDay.hasDiet ? (
                  <div className="bg-emerald-600/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                    <Apple className="w-4 h-4 text-emerald-200" />
                    <span className="text-sm font-medium text-emerald-200">Con Dieta</span>
                    <span className="text-xs text-emerald-300">disponible</span>
                  </div>
                ) : (
                  <div className="bg-slate-700/60 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                    <Apple className="w-4 h-4 text-slate-300" />
                    <span className="text-sm font-medium text-slate-200">Sin Dieta</span>
                    <span className="text-xs text-slate-400">no asignada</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Professional Real-Time Clock Header with Meal Context */}
          {(() => {
            const mealTime = getMealTimeMessage();
            return (
              <div className={`relative overflow-hidden bg-gradient-to-r ${mealTime.color} px-6 py-4 text-white`}>
                <div className="absolute inset-0 bg-black/10"></div>
                
                {/* Animated Background Elements */}
                <div className="absolute top-2 left-4 w-1 h-1 bg-white/30 rounded-full animate-pulse"></div>
                <div className="absolute bottom-3 right-6 w-2 h-2 bg-white/20 rounded-full animate-bounce"></div>
                <div className="absolute top-4 right-12 w-1 h-1 bg-white/40 rounded-full animate-ping"></div>
                
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center transform transition-transform duration-300 hover:scale-110">
                        <Clock className="w-6 h-6 text-white animate-pulse" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-white/30 rounded-full flex items-center justify-center">
                        <span className="text-xs animate-bounce">{mealTime.emoji}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col">
                      <div className="text-lg font-bold text-white mb-1 tracking-wide">
                        {currentTime.toLocaleTimeString('es-MX', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: true 
                        })}
                      </div>
                      <div className="text-sm text-white/90 font-medium">
                        {mealTime.message}
                      </div>
                    </div>
                  </div>
                  
                  <div className={`${mealTime.bgColor} rounded-full px-3 py-1 transform transition-all duration-300 hover:scale-105`}>
                    <span className={`text-xs font-semibold ${mealTime.textColor}`}>
                      AHORA
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Enhanced Rest Day Content */}
          <div className="bg-gray-50 px-4 py-8">
            <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100 text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Dumbbell className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Día de descanso</h3>
              <p className="text-gray-600 text-base mb-6 leading-relaxed">
                No tienes entrenamiento programado para este día
              </p>
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <Heart className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-base font-bold text-blue-900">Recuperación activa</span>
                </div>
                <p className="text-sm text-blue-800 leading-relaxed">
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
      <DialogContent className="w-full max-w-md h-[100vh] sm:h-[95vh] p-0 gap-0 bg-white overflow-hidden fixed inset-0 sm:inset-auto">
        <div className="flex flex-col h-full">
          {/* Professional Header */}
          <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex-shrink-0">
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-white shadow-sm flex-shrink-0">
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
            
            <div className="flex-1 min-h-0">
              <TabsContent value="diet" className="m-0 h-full">
                <div className="h-full overflow-y-auto pb-16" style={{ 
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain',
                  maxHeight: 'calc(100vh - 180px)'
                }}>
                  {renderDietTab()}
                </div>
              </TabsContent>
              <TabsContent value="routine" className="m-0 h-full">
                <div className="h-full overflow-y-auto pb-16" style={{ 
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain',
                  maxHeight: 'calc(100vh - 180px)'
                }}>
                  {renderRoutineTab()}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
      
      {/* Fullscreen Media Modal */}
      {isFullscreen && fullscreenMedia && (
        <div 
          className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            closeFullscreen();
          }}
        >
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              closeFullscreen();
            }}
            className="absolute top-4 right-4 w-12 h-12 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all duration-300 z-10"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="relative max-w-[95vw] max-h-[95vh] flex items-center justify-center">
            {fullscreenMedia.type === 'video' ? (
              <video
                ref={fullscreenVideoRef}
                src={fullscreenMedia.url}
                className="max-w-full max-h-full object-contain"
                controls
                autoPlay
                preload="metadata"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={fullscreenMedia.url}
                alt="Fullscreen view"
                className="max-w-full max-h-full object-contain"
                onClick={(e) => e.stopPropagation()}
              />
            )}
          </div>
          
          {/* Media info overlay */}
          <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm text-white px-4 py-2 rounded-lg">
            <div className="flex items-center gap-2">
              {fullscreenMedia.type === 'video' ? (
                <VideoIcon className="w-4 h-4" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <span className="text-sm font-medium">
                {fullscreenMedia.title} - {fullscreenMedia.type === 'video' ? 'Video' : 'Imagen'}
              </span>
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}